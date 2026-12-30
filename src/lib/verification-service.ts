import type { AiRouterEnv } from "@/lib/ai-router";
import { runAuditWithFailover } from "@/lib/ai-router";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { buildGroundedPrompt } from "@/lib/ground";
import { ingestGitHubRepo, type IngestOptions, type IngestProvenance } from "@/lib/ingest";
import { getRubric, SUPPORTED_ARTIFACT_SKILLS } from "@/lib/rubrics";
import {
  AuditChecklistSchema,
  computeDeterministicScore,
  normalizeChecklist,
  type AuditChecklist,
  type DeterministicScore,
  type NormalizedChecklist,
  type SourceType,
} from "@/lib/scoring";
import type { Viewer } from "@/lib/verification-auth";
import type { AuditRunInsert, AuditRunRecord, VerificationStore } from "@/lib/verification-store";

/**
 * Orchestration for POST /api/verify/artifact ("Check Me").
 *
 * Flow (all server-side):
 *   auth viewer -> validate skill/rubric -> ingest GitHub repo -> cache lookup
 *   -> rate-limit (only on cache miss) -> ground+sanitise -> GLM 5.3 with
 *   Nemotron fallback -> deterministic score -> immutable audit log -> verified
 *   skill upsert (dual-pathway aware) -> response.
 *
 * Curation highlights vs. Gemini's route:
 *  - graduateId + verifiedEmail come from the authenticated Viewer, never body.
 *  - cache hits are served before rate limiting and re-sync verified_skills.
 *  - concurrent identical audits collapse on audit_runs.artifact_hash; the
 *    second request uses the stored result instead of returning a second score.
 *  - cached JSON is re-validated and re-scored against the current rubric.
 *  - response exposes AI level separately from the combined (possibly dual)
 *    verified level.
 */

export interface VerificationConfig {
  maxAuditsPerWindow: number;
  auditWindowHours: number;
  ingest: Omit<IngestOptions, "fetch">;
  demoMode?: boolean;
  timeoutMs?: number;
}

export const DEFAULT_VERIFICATION_CONFIG: VerificationConfig = {
  maxAuditsPerWindow: 3,
  auditWindowHours: 24,
  ingest: { minAuthoredCommits: 2, minSpreadMinutes: 30, allowForks: false },
};

export interface VerificationServiceDeps {
  store: VerificationStore;
  fetch?: typeof fetch;
  now?: () => Date;
  env?: AiRouterEnv;
  config?: Partial<VerificationConfig>;
}

export interface VerifyArtifactParams {
  viewer: Viewer;
  skillId: string;
  githubUrl: string;
}

export interface ArtifactVerificationResult {
  skillId: string;
  skillName: string;
  /** Score from the AI audit pathway alone. */
  aiLevel: number;
  aiConfidenceScore: number;
  /** Combined verified skill stored in verified_skills (includes any third-party endorsement). */
  verifiedLevel: number;
  confidenceScore: number;
  sourceType: SourceType | null;
  dualVerified: boolean;
  thirdPartyLevel: number | null;
  modelUsed: string;
  cached: boolean;
  demo: boolean;
  auditRunId: string;
  checklist: NormalizedChecklist;
  provenance: Omit<IngestProvenance, "treeTruncated" | "fork"> & { fork: boolean };
}

export function requireGraduateViewer(viewer: Viewer | null): Viewer & { graduateId: string; email: string } {
  if (!viewer) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED, "Sign in to verify a skill.", 401);
  }
  if (viewer.role !== "graduate" || !viewer.graduateId) {
    throw new AppError(ERROR_CODES.GRADUATE_ROLE_REQUIRED, "Only graduate accounts can run a Check Me audit.", 403);
  }
  if (!viewer.email || !viewer.email.trim()) {
    throw new AppError(
      ERROR_CODES.PROVENANCE_FAILED,
      "Your account has no verified email, so repository authorship cannot be checked.",
      422
    );
  }
  return viewer as Viewer & { graduateId: string; email: string };
}

function parseStoredChecklist(raw: unknown): AuditChecklist | null {
  if (!raw) return null;
  const parsed = AuditChecklistSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export class VerificationService {
  private readonly store: VerificationStore;
  private readonly fetchImpl?: typeof fetch;
  private readonly now: () => Date;
  private readonly env?: AiRouterEnv;
  private readonly config: VerificationConfig;

  constructor(deps: VerificationServiceDeps) {
    this.store = deps.store;
    this.fetchImpl = deps.fetch;
    this.now = deps.now ?? (() => new Date());
    this.env = deps.env;
    this.config = {
      ...DEFAULT_VERIFICATION_CONFIG,
      ...deps.config,
      ingest: { ...DEFAULT_VERIFICATION_CONFIG.ingest, ...deps.config?.ingest },
    };
  }

  async verifyArtifact(params: VerifyArtifactParams): Promise<ArtifactVerificationResult> {
    const viewer = requireGraduateViewer(params.viewer);
    const skillId = params.skillId.trim();
    const rubric = getRubric(skillId);
    if (!rubric) {
      throw new AppError(
        ERROR_CODES.UNSUPPORTED_SKILL,
        `Skill "${skillId}" cannot be verified from a code repository. Use a third-party endorsement for this skill instead.`,
        400,
        { supportedSkills: SUPPORTED_ARTIFACT_SKILLS }
      );
    }

    const githubUrl = params.githubUrl.trim();
    const ingested = await ingestGitHubRepo(
      githubUrl,
      viewer.graduateId,
      skillId,
      viewer.email,
      { ...this.config.ingest, fetch: this.fetchImpl }
    );

    const now = this.now();
    const nowIso = now.toISOString();

    // 1. Cache lookup before rate limiting: identical repo state is free and
    //    still re-syncs verified_skills in case a prior write was interrupted.
    const cachedRun = await this.store.findAuditRunByHash(ingested.artifactHash);
    if (cachedRun) {
      const cachedChecklist = parseStoredChecklist(cachedRun.llmOutput);
      if (cachedChecklist) {
        const normalized = normalizeChecklist(cachedChecklist, rubric);
        const score = computeDeterministicScore(normalized);
        const merged = await this.store.recordAiVerification({
          graduateId: viewer.graduateId,
          skillId,
          level: score.verifiedLevel,
          confidenceScore: score.confidenceScore,
          artifactHash: ingested.artifactHash,
          modelUsed: cachedRun.modelUsed,
          auditedAt: nowIso,
        });
        return this.buildResult({
          rubricName: rubric.skillName,
          normalized,
          score,
          merged,
          modelUsed: cachedRun.modelUsed,
          cached: true,
          demo: cachedRun.isDemo,
          auditRunId: cachedRun.id,
          ingested,
        });
      }
      // A corrupt/legacy cached record cannot be re-scored. Remove it (service
      // role only) so the fresh audit below can be stored under the same hash.
      await this.store.discardCorruptAuditRun(cachedRun.id);
    }

    // 2. Rate limit (max audits per graduate + skill per rolling window).
    const windowStart = new Date(now.getTime() - this.config.auditWindowHours * 3_600_000).toISOString();
    const used = await this.store.countAuditRunsSince(viewer.graduateId, skillId, windowStart);
    if (used >= this.config.maxAuditsPerWindow) {
      throw new AppError(
        ERROR_CODES.RATE_LIMIT_EXCEEDED,
        `Rate limit exceeded: max ${this.config.maxAuditsPerWindow} audits per ${this.config.auditWindowHours} hours for this skill.`,
        429,
        {
          limit: this.config.maxAuditsPerWindow,
          windowHours: this.config.auditWindowHours,
          used,
        }
      );
    }

    // 3. Ground & sanitise against the authoritative rubric.
    const grounded = buildGroundedPrompt(skillId, ingested.files);

    // 4. AI audit: GLM 5.3 primary, Nemotron 3 Ultra fallback (or explicit demo fixture).
    const nowMs = now.getTime();
    const routerResult = await runAuditWithFailover(grounded.systemPrompt, grounded.userPrompt, {
      env: this.env,
      fetch: this.fetchImpl,
      now: () => nowMs,
      demoMode: this.config.demoMode,
      rubric,
      timeoutMs: this.config.timeoutMs,
    });

    let normalized = normalizeChecklist(routerResult.output, rubric);
    let score = computeDeterministicScore(normalized);
    let modelUsed = routerResult.modelUsed;
    let demo = routerResult.demo;

    // 5. Persist immutable audit log. If a concurrent request inserted the same
    //    artifact_hash first, trust the stored run so both callers see one result.
    const auditInput: AuditRunInsert = {
      graduateId: viewer.graduateId,
      skillId,
      artifactUrl: githubUrl,
      artifactHash: ingested.artifactHash,
      rubric: grounded.rubricSnapshot as unknown as Record<string, unknown>,
      provenance: {
        ...ingested.provenance,
        includedFiles: grounded.includedFiles,
        omittedFiles: grounded.omittedFiles,
        modelAttempts: routerResult.attempts,
      },
      llmOutput: routerResult.output as unknown as Record<string, unknown>,
      modelUsed: routerResult.modelUsed,
      latencyMs: routerResult.latencyMs,
      isDemo: routerResult.demo,
      createdAt: nowIso,
    };
    let inserted = await this.store.insertAuditRun(auditInput);

    let auditRunId = inserted.run.id;
    let cached = false;

    const adoptStoredRun = (stored: AuditRunRecord): boolean => {
      const storedChecklist = parseStoredChecklist(stored.llmOutput);
      if (!storedChecklist) return false;
      normalized = normalizeChecklist(storedChecklist, rubric);
      score = computeDeterministicScore(normalized);
      modelUsed = stored.modelUsed;
      demo = stored.isDemo;
      cached = true;
      auditRunId = stored.id;
      return true;
    };

    if (!inserted.inserted) {
      if (!adoptStoredRun(inserted.run)) {
        // The conflicting row is corrupt: remove it and retry persistence once
        // so this fresh, valid audit is not lost.
        await this.store.discardCorruptAuditRun(inserted.run.id);
        inserted = await this.store.insertAuditRun(auditInput);
        auditRunId = inserted.run.id;
        if (!inserted.inserted) adoptStoredRun(inserted.run);
      }
    }

    // 6. Record the AI pathway; the database derives the combined dual-pathway row.
    const merged = await this.store.recordAiVerification({
      graduateId: viewer.graduateId,
      skillId,
      level: score.verifiedLevel,
      confidenceScore: score.confidenceScore,
      artifactHash: ingested.artifactHash,
      modelUsed,
      auditedAt: nowIso,
    });

    return this.buildResult({
      rubricName: rubric.skillName,
      normalized,
      score,
      merged,
      modelUsed,
      cached,
      demo,
      auditRunId,
      ingested,
    });
  }

  private buildResult(args: {
    rubricName: string;
    normalized: NormalizedChecklist;
    score: DeterministicScore;
    merged: Awaited<ReturnType<VerificationStore["recordAiVerification"]>>;
    modelUsed: string;
    cached: boolean;
    demo: boolean;
    auditRunId: string;
    ingested: Awaited<ReturnType<typeof ingestGitHubRepo>>;
  }): ArtifactVerificationResult {
    const { merged, ingested } = args;
    return {
      skillId: args.normalized.skill,
      skillName: args.rubricName,
      aiLevel: args.score.verifiedLevel,
      aiConfidenceScore: args.score.confidenceScore,
      verifiedLevel: merged.verifiedLevel,
      confidenceScore: merged.confidenceScore,
      sourceType: merged.sourceType,
      dualVerified: merged.sourceType === "dual_verified",
      thirdPartyLevel: merged.thirdPartyLevel,
      modelUsed: args.modelUsed,
      cached: args.cached,
      demo: args.demo,
      auditRunId: args.auditRunId,
      checklist: args.normalized,
      provenance: {
        repo: ingested.provenance.repo,
        latestSha: ingested.provenance.latestSha,
        commitsChecked: ingested.provenance.commitsChecked,
        authoredCommits: ingested.provenance.authoredCommits,
        spreadMinutes: ingested.provenance.spreadMinutes,
        fork: ingested.provenance.fork,
        filesSelected: ingested.provenance.filesSelected,
      },
    };
  }
}

/** Exposed for tests that need to inspect a stored run. */
export type { AuditRunRecord };
