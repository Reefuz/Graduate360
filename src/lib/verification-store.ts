import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError, ERROR_CODES } from "@/lib/errors";
import type { SourceType } from "@/lib/scoring";

/**
 * Persistence boundary for the verification pipeline.
 *
 * The service depends on this interface rather than Supabase directly, so the
 * entire orchestration (cache, rate limit, dual verification) can be tested
 * with an in-memory implementation and exercised without live credentials.
 * SupabaseVerificationStore is the production adapter; it calls the server-only
 * RPCs in supabase/schema.sql.
 */

export interface AuditRunRecord {
  id: string;
  graduateId: string;
  skillId: string;
  artifactUrl: string;
  artifactHash: string;
  rubric: Record<string, unknown>;
  provenance: Record<string, unknown>;
  llmOutput: unknown;
  modelUsed: string;
  latencyMs: number;
  isDemo: boolean;
  createdAt: string;
}

export interface AuditRunInsert {
  graduateId: string;
  skillId: string;
  artifactUrl: string;
  artifactHash: string;
  rubric: Record<string, unknown>;
  provenance: Record<string, unknown>;
  llmOutput: Record<string, unknown>;
  modelUsed: string;
  latencyMs: number;
  isDemo: boolean;
  createdAt?: string;
}

export interface VerifiedSkillRecord {
  id: string;
  graduateId: string;
  skillId: string;
  thirdPartyLevel: number | null;
  thirdPartyIssuer: string | null;
  thirdPartyReference: string | null;
  thirdPartyVerifiedAt: string | null;
  aiAuditLevel: number | null;
  aiConfidenceScore: number | null;
  aiModelUsed: string | null;
  aiArtifactHash: string | null;
  aiAuditedAt: string | null;
  verifiedLevel: number;
  confidenceScore: number;
  sourceType: SourceType | null;
  status: "attested" | "pending" | "invalidated";
  updatedAt: string;
}

export interface RecordAiVerificationInput {
  graduateId: string;
  skillId: string;
  level: number;
  confidenceScore: number;
  artifactHash: string;
  modelUsed: string;
  auditedAt?: string;
}

export interface ThirdPartyVerificationInput {
  issuer: string;
  eventId: string;
  graduateId: string;
  skillId: string;
  level: number;
  externalRef?: string | null;
  issuedAt: string;
  payload: Record<string, unknown>;
}

export interface ThirdPartyVerificationResult {
  duplicate: boolean;
  verification: VerifiedSkillRecord | null;
}

export interface VerificationStore {
  countAuditRunsSince(graduateId: string, skillId: string, sinceIso: string): Promise<number>;
  findAuditRunByHash(artifactHash: string): Promise<AuditRunRecord | null>;
  insertAuditRun(input: AuditRunInsert): Promise<{ run: AuditRunRecord; inserted: boolean }>;
  /**
   * Removes an audit row whose stored llm_output_json can no longer be parsed
   * under the current schema, so the next audit can be persisted in its place.
   * Only ever called by the service-role backend; clients cannot reach it.
   */
  discardCorruptAuditRun(id: string): Promise<void>;
  recordAiVerification(input: RecordAiVerificationInput): Promise<VerifiedSkillRecord>;
  recordThirdPartyVerification(input: ThirdPartyVerificationInput): Promise<ThirdPartyVerificationResult>;
  getVerifiedSkill(graduateId: string, skillId: string): Promise<VerifiedSkillRecord | null>;
  listVerifiedSkillsForGraduate(graduateId: string): Promise<VerifiedSkillRecord[]>;
}

type Row = Record<string, unknown>;

function asRow(value: unknown): Row | null {
  if (Array.isArray(value)) return asRow(value[0]);
  return value && typeof value === "object" ? (value as Row) : null;
}

const str = (value: unknown): string => (typeof value === "string" ? value : value == null ? "" : String(value));
const nullableStr = (value: unknown): string | null => (typeof value === "string" ? value : null);
const nullableNum = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number.isFinite(Number(value)) ? Number(value) : null;

export function mapAuditRun(row: unknown): AuditRunRecord {
  const r = asRow(row) ?? {};
  return {
    id: str(r.id),
    graduateId: str(r.graduate_id),
    skillId: str(r.skill_id),
    artifactUrl: str(r.artifact_url),
    artifactHash: str(r.artifact_hash),
    rubric: (asRow(r.rubric_json) ?? {}) as Record<string, unknown>,
    provenance: (asRow(r.provenance_json) ?? {}) as Record<string, unknown>,
    llmOutput: r.llm_output_json ?? null,
    modelUsed: str(r.model_used),
    latencyMs: Number(r.latency_ms ?? 0),
    isDemo: Boolean(r.is_demo),
    createdAt: str(r.created_at),
  };
}

export function mapVerifiedSkill(row: unknown): VerifiedSkillRecord | null {
  const r = asRow(row);
  if (!r) return null;
  const source = nullableStr(r.source_type);
  return {
    id: str(r.id),
    graduateId: str(r.graduate_id),
    skillId: str(r.skill_id),
    thirdPartyLevel: nullableNum(r.third_party_level),
    thirdPartyIssuer: nullableStr(r.third_party_issuer),
    thirdPartyReference: nullableStr(r.third_party_reference),
    thirdPartyVerifiedAt: nullableStr(r.third_party_verified_at),
    aiAuditLevel: nullableNum(r.ai_audit_level),
    aiConfidenceScore: nullableNum(r.ai_confidence_score),
    aiModelUsed: nullableStr(r.ai_model_used),
    aiArtifactHash: nullableStr(r.ai_artifact_hash),
    aiAuditedAt: nullableStr(r.ai_audited_at),
    verifiedLevel: Number(r.verified_level ?? 0),
    confidenceScore: Number(r.confidence_score ?? 0),
    sourceType:
      source === "third_party" || source === "ai_audit" || source === "dual_verified" ? source : null,
    status: r.status === "pending" || r.status === "invalidated" ? r.status : "attested",
    updatedAt: str(r.updated_at),
  };
}

interface DbError {
  code?: string | null;
  message?: string | null;
  details?: string | null;
}

function mapDbError(error: DbError | null, context: string): AppError {
  if (error) console.error(`[verification-store] ${context} failed`, error.code, error.message);
  const code = error?.code ?? "";
  if (code === "23503") {
    return new AppError(ERROR_CODES.UNKNOWN_SUBJECT, "The graduate referenced by this verification is not registered.", 422);
  }
  if (code === "22023") {
    return new AppError(ERROR_CODES.INVALID_REQUEST, "The verification payload was rejected by the database.", 400);
  }
  return new AppError(ERROR_CODES.INTERNAL_ERROR, "A database error occurred while processing verification.", 500);
}

export class SupabaseVerificationStore implements VerificationStore {
  constructor(private readonly client: SupabaseClient) {}

  async countAuditRunsSince(graduateId: string, skillId: string, sinceIso: string): Promise<number> {
    const { count, error } = await this.client
      .from("audit_runs")
      .select("id", { count: "exact", head: true })
      .eq("graduate_id", graduateId)
      .eq("skill_id", skillId)
      .gte("created_at", sinceIso);
    if (error) throw mapDbError(error, "countAuditRunsSince");
    return count ?? 0;
  }

  async findAuditRunByHash(artifactHash: string): Promise<AuditRunRecord | null> {
    const { data, error } = await this.client
      .from("audit_runs")
      .select("*")
      .eq("artifact_hash", artifactHash)
      .maybeSingle();
    if (error) throw mapDbError(error, "findAuditRunByHash");
    return data ? mapAuditRun(data) : null;
  }

  async insertAuditRun(input: AuditRunInsert): Promise<{ run: AuditRunRecord; inserted: boolean }> {
    const { data, error } = await this.client
      .from("audit_runs")
      .insert({
        graduate_id: input.graduateId,
        skill_id: input.skillId,
        artifact_url: input.artifactUrl,
        artifact_hash: input.artifactHash,
        rubric_json: input.rubric,
        provenance_json: input.provenance,
        llm_output_json: input.llmOutput,
        model_used: input.modelUsed,
        latency_ms: input.latencyMs,
        is_demo: input.isDemo,
        created_at: input.createdAt ?? new Date().toISOString(),
      })
      .select("*")
      .single();
    if (!error && data) return { run: mapAuditRun(data), inserted: true };

    if (error?.code === "23505") {
      const existing = await this.findAuditRunByHash(input.artifactHash);
      if (existing) return { run: existing, inserted: false };
    }
    throw mapDbError(error, "insertAuditRun");
  }

  async discardCorruptAuditRun(id: string): Promise<void> {
    const { error } = await this.client.from("audit_runs").delete().eq("id", id);
    if (error) throw mapDbError(error, "discardCorruptAuditRun");
  }

  async recordAiVerification(input: RecordAiVerificationInput): Promise<VerifiedSkillRecord> {
    const { data, error } = await this.client.rpc("record_ai_verification", {
      p_graduate_id: input.graduateId,
      p_skill_id: input.skillId,
      p_level: input.level,
      p_confidence: input.confidenceScore,
      p_artifact_hash: input.artifactHash,
      p_model_used: input.modelUsed,
      p_audited_at: input.auditedAt ?? new Date().toISOString(),
    });
    if (error) throw mapDbError(error, "recordAiVerification");
    const record = mapVerifiedSkill(data);
    if (!record) {
      throw new AppError(ERROR_CODES.INTERNAL_ERROR, "The database did not return the updated verified skill.", 500);
    }
    return record;
  }

  async recordThirdPartyVerification(input: ThirdPartyVerificationInput): Promise<ThirdPartyVerificationResult> {
    const { data, error } = await this.client.rpc("record_third_party_verification", {
      p_issuer: input.issuer,
      p_event_id: input.eventId,
      p_graduate_id: input.graduateId,
      p_skill_id: input.skillId,
      p_level: input.level,
      p_external_ref: input.externalRef ?? null,
      p_issued_at: input.issuedAt,
      p_payload: input.payload,
    });
    if (error) throw mapDbError(error, "recordThirdPartyVerification");
    const body = asRow(data) ?? {};
    return {
      duplicate: Boolean(body.duplicate),
      verification: mapVerifiedSkill(body.verification),
    };
  }

  async getVerifiedSkill(graduateId: string, skillId: string): Promise<VerifiedSkillRecord | null> {
    const { data, error } = await this.client
      .from("verified_skills")
      .select("*")
      .eq("graduate_id", graduateId)
      .eq("skill_id", skillId)
      .maybeSingle();
    if (error) throw mapDbError(error, "getVerifiedSkill");
    return mapVerifiedSkill(data);
  }

  async listVerifiedSkillsForGraduate(graduateId: string): Promise<VerifiedSkillRecord[]> {
    const { data, error } = await this.client
      .from("verified_skills")
      .select("*")
      .eq("graduate_id", graduateId);
    if (error) throw mapDbError(error, "listVerifiedSkillsForGraduate");
    return (data ?? []).map((row) => mapVerifiedSkill(row)).filter((row): row is VerifiedSkillRecord => row !== null);
  }
}
