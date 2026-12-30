import { describe, expect, it } from "vitest";
import { getRubric, RUBRIC_CRITERIA_PER_SKILL, SKILL_RUBRICS } from "@/lib/rubrics";
import {
  AuditChecklistSchema,
  combineVerification,
  computeDeterministicScore,
  normalizeChecklist,
  scoreChecklist,
} from "@/lib/scoring";

const sqlRubric = getRubric("sql")!;

function parseRaw(raw: Record<string, unknown>) {
  return AuditChecklistSchema.parse(raw);
}

describe("rubric catalogue", () => {
  it("defines exactly five unique criteria for every supported skill", () => {
    for (const rubric of Object.values(SKILL_RUBRICS)) {
      expect(rubric.criteria).toHaveLength(RUBRIC_CRITERIA_PER_SKILL);
      const ids = rubric.criteria.map((criterion) => criterion.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9_]+$/);
    }
  });

  it("keys rubrics by their own skillId and returns null for unknown skills", () => {
    for (const [key, rubric] of Object.entries(SKILL_RUBRICS)) expect(rubric.skillId).toBe(key);
    expect(getRubric("excel")).toBeNull();
    expect(getRubric("__proto__")).toBeNull();
    expect(getRubric("toString")).toBeNull();
  });
});

describe("normalizeChecklist (backend-owned scoring)", () => {
  const raw = parseRaw({
    skill: "sql",
    // Fake totals supplied by a model must never be used for scoring.
    rubric_criteria_met: 5,
    rubric_criteria_total: 5,
    criteria_checklist: [
      // True match with evidence
      {
        criterion: "sql_schema_design",
        status: true,
        evidence_snippet: "  CREATE TABLE graduates (id uuid primary key);  ",
        file_path: "db/schema.sql",
      },
      // Second true match
      { criterion: "sql_joins_aggregation", status: true, evidence_snippet: "SELECT ... JOIN ...", file_path: "queries/report.sql" },
      // False match: evidence must be stripped
      { criterion: "sql_parameterised_access", status: false, evidence_snippet: "'should not survive'", file_path: "app.ts" },
      // Unknown criterion id: ignored
      { criterion: "made_up_criterion", status: true, evidence_snippet: "nonsense", file_path: "x.sql" },
    ],
  });

  it("strips model-supplied totals during schema parsing", () => {
    expect("rubric_criteria_met" in raw).toBe(false);
    expect("rubric_criteria_total" in raw).toBe(false);
    expect(raw.skill).toBe("sql");
  });

  it("counts only authoritative rubric criteria and treats missing ones as false", () => {
    const normalized = normalizeChecklist(raw, sqlRubric);
    expect(normalized.skill).toBe("sql");
    expect(normalized.criteriaTotal).toBe(5);
    expect(normalized.criteriaMet).toBe(2);
    expect(normalized.ignoredCriteria).toEqual(["made_up_criterion"]);
    expect(normalized.duplicateCriteria).toEqual([]);
    expect(normalized.criteriaChecklist.map((item) => item.criterion)).toEqual(sqlRubric.criteria.map((c) => c.id));
    expect(normalized.criteriaChecklist.map((item) => item.status)).toEqual([true, true, false, false, false]);
  });

  it("trims evidence, truncates long snippets, and drops evidence for failed criteria", () => {
    const longSnippet = "x".repeat(500);
    const parsed = parseRaw({
      skill: "sql",
      criteria_checklist: [
        { criterion: "sql_schema_design", status: true, evidence_snippet: longSnippet, file_path: `a`.repeat(400) },
        { criterion: "sql_joins_aggregation", status: false, evidence_snippet: "secret", file_path: "secret.sql" },
      ],
    });
    const normalized = normalizeChecklist(parsed, sqlRubric);
    const first = normalized.criteriaChecklist[0];
    expect(first.evidenceSnippet).toHaveLength(240);
    expect(first.filePath).toHaveLength(200);
    const second = normalized.criteriaChecklist[1];
    expect(second.evidenceSnippet).toBeNull();
    expect(second.filePath).toBeNull();
  });

  it("resolves duplicate criteria conservatively (any false duplicate fails the criterion)", () => {
    const parsed = parseRaw({
      skill: "sql",
      criteria_checklist: [
        { criterion: "sql_schema_design", status: true, evidence_snippet: "CREATE TABLE", file_path: "schema.sql" },
        { criterion: "sql_schema_design", status: false },
        { criterion: "sql_joins_aggregation", status: true },
        { criterion: "sql_joins_aggregation", status: true },
      ],
    });
    const normalized = normalizeChecklist(parsed, sqlRubric);
    expect(normalized.criteriaChecklist[0].status).toBe(false);
    expect(normalized.criteriaChecklist[0].evidenceSnippet).toBeNull();
    expect(normalized.criteriaChecklist[1].status).toBe(true);
    expect(normalized.duplicateCriteria.sort()).toEqual(["sql_joins_aggregation", "sql_schema_design"]);
    expect(normalized.criteriaMet).toBe(1);
  });

  it("ignores a model's inflated totals and recomputes level and confidence from booleans", () => {
    const parsed = parseRaw({
      skill: "sql",
      rubric_criteria_met: 5,
      rubric_criteria_total: 5,
      verifiedLevel: 5,
      confidenceScore: 100,
      criteria_checklist: [{ criterion: "sql_schema_design", status: true }],
    });
    const { normalized, score } = scoreChecklist(parsed, sqlRubric);
    expect(normalized.criteriaMet).toBe(1);
    expect(score).toMatchObject({ criteriaMet: 1, criteriaTotal: 5, verifiedLevel: 1, confidenceScore: 20 });
  });

  it("does not accept empty or malformed checklists from the model", () => {
    expect(
      AuditChecklistSchema.safeParse({ skill: "sql", criteria_checklist: [] }).success
    ).toBe(false);
    expect(
      AuditChecklistSchema.safeParse({ skill: "sql", criteria_checklist: [{ criterion: "x", status: "yes" }] }).success
    ).toBe(false);
    expect(AuditChecklistSchema.safeParse({ skill: "", criteria_checklist: [{ criterion: "x", status: true }] }).success).toBe(false);
  });
});

describe("deterministic score mapping", () => {
  it.each([
    [0, 5, 0, 0],
    [1, 5, 1, 20],
    [2, 5, 2, 40],
    [3, 5, 3, 60],
    [4, 5, 4, 80],
    [5, 5, 5, 100],
  ])("maps %i of %i criteria to level %i and confidence %i", (met, total, level, confidence) => {
    const score = computeDeterministicScore({ criteriaMet: met, criteriaTotal: total });
    expect(score.verifiedLevel).toBe(level);
    expect(score.confidenceScore).toBe(confidence);
    expect(score.ratio).toBeCloseTo(met / total);
  });

  it("clamps out-of-range counts and never divides by zero", () => {
    expect(computeDeterministicScore({ criteriaMet: 99, criteriaTotal: 5 })).toMatchObject({
      criteriaMet: 5,
      verifiedLevel: 5,
      confidenceScore: 100,
    });
    expect(computeDeterministicScore({ criteriaMet: -3, criteriaTotal: 5 })).toMatchObject({
      criteriaMet: 0,
      verifiedLevel: 0,
      confidenceScore: 0,
    });
    expect(computeDeterministicScore({ criteriaMet: 0, criteriaTotal: 0 })).toMatchObject({
      criteriaMet: 0,
      criteriaTotal: 1,
      verifiedLevel: 0,
      confidenceScore: 0,
    });
  });

  it("handles rubrics whose size is not five", () => {
    const score = computeDeterministicScore({ criteriaMet: 2, criteriaTotal: 3 });
    expect(score.verifiedLevel).toBe(3);
    expect(score.confidenceScore).toBe(67);
  });
});

describe("combineVerification (dual-pathway rule mirrored in SQL)", () => {
  it("returns an empty combination when neither pathway exists", () => {
    expect(combineVerification({})).toEqual({
      verifiedLevel: 0,
      confidenceScore: 0,
      sourceType: null,
      dualVerified: false,
    });
  });

  it("uses third-party level and level*20 confidence when only endorsed", () => {
    expect(combineVerification({ thirdParty: { level: 3 } })).toEqual({
      verifiedLevel: 3,
      confidenceScore: 60,
      sourceType: "third_party",
      dualVerified: false,
    });
  });

  it("uses the AI audit score when only AI-audited", () => {
    expect(combineVerification({ aiAudit: { level: 4, confidenceScore: 80 } })).toEqual({
      verifiedLevel: 4,
      confidenceScore: 80,
      sourceType: "ai_audit",
      dualVerified: false,
    });
  });

  it("combines both pathways with max level and a 10-point confidence boost", () => {
    expect(combineVerification({ thirdParty: { level: 3 }, aiAudit: { level: 4, confidenceScore: 80 } })).toEqual({
      verifiedLevel: 4,
      confidenceScore: 80,
      sourceType: "dual_verified",
      dualVerified: true,
    });
    // (40 + 91) / 2 + 10 = 75.5 -> rounds half-up to 76
    expect(combineVerification({ thirdParty: { level: 2 }, aiAudit: { level: 4, confidenceScore: 91 } })).toMatchObject({
      verifiedLevel: 4,
      confidenceScore: 76,
      sourceType: "dual_verified",
    });
  });

  it("keeps the higher of the two levels even when the AI score is lower", () => {
    expect(combineVerification({ thirdParty: { level: 5 }, aiAudit: { level: 1, confidenceScore: 20 } })).toMatchObject({
      verifiedLevel: 5,
      confidenceScore: 70,
      sourceType: "dual_verified",
    });
  });

  it("caps confidence at 100 and clamps invalid numeric inputs", () => {
    expect(combineVerification({ thirdParty: { level: 5 }, aiAudit: { level: 5, confidenceScore: 100 } }).confidenceScore).toBe(100);
    expect(combineVerification({ thirdParty: { level: 99 }, aiAudit: { level: -4, confidenceScore: 250 } })).toMatchObject({
      verifiedLevel: 5,
      confidenceScore: 100,
    });
    expect(combineVerification({ aiAudit: { level: Number.NaN, confidenceScore: Number.NaN } })).toMatchObject({
      verifiedLevel: 0,
      confidenceScore: 0,
    });
  });
});
