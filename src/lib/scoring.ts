import { z } from "zod";
import type { SkillRubric } from "@/lib/rubrics";

/**
 * Step 4 - Deterministic scoring (curated from Gemini's src/lib/scoring.ts).
 *
 * Gemini's draft trusted `rubric_criteria_met` and `rubric_criteria_total`
 * returned by the LLM. That defeats the "AI never invents the percentage" rule:
 * a prompt-injected or simply inconsistent model could return 4/5 while marking
 * only one criterion true.
 *
 * Curated version:
 *  - The model returns only criterion ids + booleans (+ evidence pointers).
 *  - The backend matches them against the authoritative rubric, ignores unknown
 *    or duplicate criteria, treats missing criteria as false, and counts `met`
 *    itself. Any model-supplied totals are discarded by the Zod schema.
 *  - Five binary criteria map exactly onto the 0-5 skill level.
 *  - Dual-pathway combination is a pure, DB-mirrored function.
 */

export const AuditCriterionSchema = z.object({
  criterion: z.string().trim().min(1).max(120),
  status: z.boolean(),
  evidence_snippet: z
    .string()
    .max(2_000)
    .nullish()
    .transform((value) => value ?? null),
  file_path: z
    .string()
    .max(500)
    .nullish()
    .transform((value) => value ?? null),
});

/**
 * Note: Zod strips unknown keys by default, so legacy fields such as
 * `rubric_criteria_met` / `rubric_criteria_total` are discarded here.
 */
export const AuditChecklistSchema = z.object({
  skill: z.string().trim().min(1).max(80),
  criteria_checklist: z.array(AuditCriterionSchema).min(1).max(50),
});

export type AuditChecklist = z.infer<typeof AuditChecklistSchema>;

export interface CriterionResult {
  criterion: string;
  status: boolean;
  evidenceSnippet: string | null;
  filePath: string | null;
}

export interface NormalizedChecklist {
  skill: string;
  criteriaChecklist: CriterionResult[];
  criteriaMet: number;
  criteriaTotal: number;
  ignoredCriteria: string[];
  duplicateCriteria: string[];
}

export interface DeterministicScore {
  criteriaMet: number;
  criteriaTotal: number;
  ratio: number;
  verifiedLevel: number;
  confidenceScore: number;
}

type RubricLike = Pick<SkillRubric, "skillId" | "criteria">;

const MAX_EVIDENCE_CHARS = 240;
const MAX_FILE_CHARS = 200;

/**
 * Re-map an LLM checklist onto the authoritative rubric. The LLM's own
 * met/total numbers never enter this function's result.
 */
export function normalizeChecklist(raw: AuditChecklist, rubric: RubricLike): NormalizedChecklist {
  const known = new Map(rubric.criteria.map((criterion) => [criterion.id, criterion]));
  const seen = new Map<string, { status: boolean; evidence: string | null; filePath: string | null }>();
  const ignoredCriteria: string[] = [];
  const duplicateCriteria: string[] = [];

  for (const item of raw.criteria_checklist) {
    if (!known.has(item.criterion)) {
      ignoredCriteria.push(item.criterion);
      continue;
    }
    const existing = seen.get(item.criterion);
    if (existing) {
      // Conflicting duplicates are resolved conservatively: a criterion only
      // counts as met when every duplicate agrees it is met.
      duplicateCriteria.push(item.criterion);
      existing.status = existing.status && item.status;
      if (!existing.evidence && item.evidence_snippet) existing.evidence = item.evidence_snippet;
      if (!existing.filePath && item.file_path) existing.filePath = item.file_path;
      continue;
    }
    seen.set(item.criterion, {
      status: item.status,
      evidence: item.evidence_snippet,
      filePath: item.file_path,
    });
  }

  const criteriaChecklist: CriterionResult[] = rubric.criteria.map((criterion) => {
    const evidence = seen.get(criterion.id);
    const status = evidence?.status === true;
    const evidenceSnippet =
      status && evidence?.evidence
        ? evidence.evidence.trim().slice(0, MAX_EVIDENCE_CHARS) || null
        : null;
    const filePath = status && evidence?.filePath ? evidence.filePath.trim().slice(0, MAX_FILE_CHARS) || null : null;
    return { criterion: criterion.id, status, evidenceSnippet, filePath };
  });

  const criteriaMet = criteriaChecklist.filter((item) => item.status).length;
  return {
    skill: rubric.skillId,
    criteriaChecklist,
    criteriaMet,
    criteriaTotal: criteriaChecklist.length,
    ignoredCriteria,
    duplicateCriteria,
  };
}

/**
 * Deterministic mapping from the normalised checklist to 0-5 level and 0-100
 * confidence. The AI never controls this arithmetic.
 */
export function computeDeterministicScore(
  normalized: Pick<NormalizedChecklist, "criteriaMet" | "criteriaTotal">
): DeterministicScore {
  const criteriaTotal = Math.max(1, normalized.criteriaTotal);
  const criteriaMet = Math.min(criteriaTotal, Math.max(0, normalized.criteriaMet));
  const ratio = criteriaMet / criteriaTotal;
  const verifiedLevel = Math.min(5, Math.max(0, Math.round(ratio * 5)));
  const confidenceScore = Math.round(ratio * 100);
  return { criteriaMet, criteriaTotal, ratio, verifiedLevel, confidenceScore };
}

export function scoreChecklist(raw: AuditChecklist, rubric: RubricLike) {
  const normalized = normalizeChecklist(raw, rubric);
  const score = computeDeterministicScore(normalized);
  return { normalized, score };
}

/* -------------------------------------------------------------------------- */
/* Dual-pathway combination (mirrored by generated columns in schema.sql)     */
/* -------------------------------------------------------------------------- */

export type SourceType = "third_party" | "ai_audit" | "dual_verified";

export interface PathwayEvidence {
  thirdParty?: { level: number } | null;
  aiAudit?: { level: number; confidenceScore: number } | null;
}

export interface CombinedVerification {
  verifiedLevel: number;
  confidenceScore: number;
  sourceType: SourceType | null;
  dualVerified: boolean;
}

const clampInt = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(value) ? value : min)));

/**
 * Curated dual-verification rule (Gemini's plan mentioned a boosted flag but
 * never implemented it):
 *  - neither pathway            -> level 0, confidence 0, no source
 *  - third-party only           -> its level, confidence = level * 20
 *  - AI audit only              -> its level, confidence = AI confidence
 *  - both                       -> level = max(levels); confidence = 10-point
 *                                  boost on the average of (thirdParty*20) and
 *                                  AI confidence, capped at 100.
 */
export function combineVerification(evidence: PathwayEvidence): CombinedVerification {
  const thirdParty = evidence.thirdParty
    ? { level: clampInt(evidence.thirdParty.level, 0, 5) }
    : null;
  const aiAudit = evidence.aiAudit
    ? {
        level: clampInt(evidence.aiAudit.level, 0, 5),
        confidenceScore: clampInt(evidence.aiAudit.confidenceScore, 0, 100),
      }
    : null;

  if (thirdParty && aiAudit) {
    const thirdPartyConfidence = thirdParty.level * 20;
    const confidenceScore = Math.min(
      100,
      Math.round((thirdPartyConfidence + aiAudit.confidenceScore) / 2 + 10)
    );
    return {
      verifiedLevel: Math.max(thirdParty.level, aiAudit.level),
      confidenceScore,
      sourceType: "dual_verified",
      dualVerified: true,
    };
  }
  if (thirdParty) {
    return {
      verifiedLevel: thirdParty.level,
      confidenceScore: thirdParty.level * 20,
      sourceType: "third_party",
      dualVerified: false,
    };
  }
  if (aiAudit) {
    return {
      verifiedLevel: aiAudit.level,
      confidenceScore: aiAudit.confidenceScore,
      sourceType: "ai_audit",
      dualVerified: false,
    };
  }
  return { verifiedLevel: 0, confidenceScore: 0, sourceType: null, dualVerified: false };
}
