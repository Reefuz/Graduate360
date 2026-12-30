import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { isAppError } from "@/lib/errors";
import { mapGraduateRow } from "@/lib/server-graduate";
import {
  mapAuditRun,
  mapVerifiedSkill,
  SupabaseVerificationStore,
  type AuditRunInsert,
} from "@/lib/verification-store";

describe("row mappers (snake_case Postgres -> camelCase domain)", () => {
  it("maps verified_skills rows including Postgres numeric strings and array envelopes", () => {
    const row = {
      id: "vs-1",
      graduate_id: "g-aisyah",
      skill_id: "sql",
      third_party_level: 4,
      third_party_issuer: "talent-bank",
      third_party_reference: "TB-1",
      third_party_verified_at: "2026-02-20T00:00:00+00:00",
      ai_audit_level: "2",
      ai_confidence_score: "40",
      ai_model_used: "glm-5.3",
      ai_artifact_hash: "hash",
      ai_audited_at: "2026-02-21T00:00:00+00:00",
      verified_level: "4",
      confidence_score: "70",
      source_type: "dual_verified",
      status: "attested",
      updated_at: "2026-02-21T00:00:00+00:00",
    };
    expect(mapVerifiedSkill(row)).toEqual({
      id: "vs-1",
      graduateId: "g-aisyah",
      skillId: "sql",
      thirdPartyLevel: 4,
      thirdPartyIssuer: "talent-bank",
      thirdPartyReference: "TB-1",
      thirdPartyVerifiedAt: "2026-02-20T00:00:00+00:00",
      aiAuditLevel: 2,
      aiConfidenceScore: 40,
      aiModelUsed: "glm-5.3",
      aiArtifactHash: "hash",
      aiAuditedAt: "2026-02-21T00:00:00+00:00",
      verifiedLevel: 4,
      confidenceScore: 70,
      sourceType: "dual_verified",
      status: "attested",
      updatedAt: "2026-02-21T00:00:00+00:00",
    });
    expect(mapVerifiedSkill([row])?.id).toBe("vs-1");
  });

  it("normalises unknown source/status values and empty results", () => {
    expect(mapVerifiedSkill(null)).toBeNull();
    expect(mapVerifiedSkill({})).toMatchObject({
      id: "",
      verifiedLevel: 0,
      confidenceScore: 0,
      sourceType: null,
      status: "attested",
    });
    expect(mapVerifiedSkill({ source_type: "self_claimed", status: "bogus" })).toMatchObject({
      sourceType: null,
      status: "attested",
    });
    expect(mapVerifiedSkill({ status: "pending" })?.status).toBe("pending");
    expect(mapVerifiedSkill({ status: "invalidated" })?.status).toBe("invalidated");
    expect(mapVerifiedSkill({ third_party_level: null, ai_confidence_score: null })?.thirdPartyLevel).toBeNull();
  });

  it("maps audit_runs rows", () => {
    expect(
      mapAuditRun({
        id: "audit-1",
        graduate_id: "g-aisyah",
        skill_id: "sql",
        artifact_url: "https://github.com/a/b",
        artifact_hash: "hash",
        rubric_json: { skillId: "sql" },
        provenance_json: { commits: 3 },
        llm_output_json: { skill: "sql", criteria_checklist: [] },
        model_used: "glm-5.3",
        latency_ms: 420,
        is_demo: false,
        created_at: "2026-03-01T10:00:00.000Z",
      })
    ).toEqual({
      id: "audit-1",
      graduateId: "g-aisyah",
      skillId: "sql",
      artifactUrl: "https://github.com/a/b",
      artifactHash: "hash",
      rubric: { skillId: "sql" },
      provenance: { commits: 3 },
      llmOutput: { skill: "sql", criteria_checklist: [] },
      modelUsed: "glm-5.3",
      latencyMs: 420,
      isDemo: false,
      createdAt: "2026-03-01T10:00:00.000Z",
    });
    expect(mapAuditRun(null)).toMatchObject({ id: "", rubric: {}, provenance: {}, llmOutput: null, latencyMs: 0 });
  });

  it("maps graduate rows and clamps self-reported skills (which are never used for ranking)", () => {
    const graduate = mapGraduateRow({
      id: "g-aisyah",
      name: "Aisyah Rahman",
      university_id: "u-utsm",
      faculty: "Faculty of Computing",
      programme: "BSc Business Analytics",
      field_id: "data",
      level: "bachelor",
      graduation_year: 2025,
      cgpa: "3.72",
      location: "Kuala Lumpur",
      claimed_skills: { sql: 9, excel: -2, python: "3.6", bogus: "NaN" },
      experience_months: 6,
      interests: ["data", "analytics"],
      employment_status: "seeking",
      expected_salary: 4800,
      active: true,
      discoverable: false,
      bio: "Analytics graduate",
      avatar: "https://example.test/a.png",
      resume_name: "aisyah-cv.pdf",
      email: "aisyah@student.example.edu",
      registered_at: "2026-01-01T00:00:00.000Z",
    });
    expect(graduate).toMatchObject({
      id: "g-aisyah",
      name: "Aisyah Rahman",
      universityId: "u-utsm",
      level: "bachelor",
      graduationYear: 2025,
      cgpa: 3.72,
      skills: { sql: 5, excel: 0, python: 4, bogus: 0 },
      experienceMonths: 6,
      interests: ["data", "analytics"],
      employmentStatus: "seeking",
      expectedSalary: 4800,
      active: true,
      discoverable: false,
      bio: "Analytics graduate",
      resumeName: "aisyah-cv.pdf",
      currentTitle: undefined,
      currentSalary: null,
    });

    expect(mapGraduateRow({ id: "g-min" })).toMatchObject({
      id: "g-min",
      name: "",
      skills: {},
      interests: [],
      active: true,
      discoverable: true,
      employmentStatus: "seeking",
    });
  });
});

/* -------------------------------------------------------------------------- */
/* SupabaseVerificationStore adapter with a minimal PostgREST-like stub       */
/* -------------------------------------------------------------------------- */

type RpcCall = { fn: string; args: Record<string, unknown> };

function makeStoreStub(options: {
  rpcResult?: (
    fn: string,
    args: Record<string, unknown>
  ) => { data: unknown; error: { code?: string; message?: string } | null };
  existingAudit?: Record<string, unknown> | null;
  insertError?: { code: string; message: string } | null;
  insertedRow?: Record<string, unknown>;
}) {
  const rpcCalls: RpcCall[] = [];
  const fromCalls: Array<{ table: string; op: string }> = [];
  const insertedPayloads: Array<Record<string, unknown>> = [];

  function makeQueryBuilder() {
    let payload: Record<string, unknown> = {};
    let isInsert = false;
    const builder = {
      select() {
        return builder;
      },
      insert(value: Record<string, unknown>) {
        payload = value;
        isInsert = true;
        insertedPayloads.push(value);
        return builder;
      },
      eq() {
        return builder;
      },
      gte() {
        return builder;
      },
      async single() {
        if (options.insertError) return { data: null, error: options.insertError };
        return { data: options.insertedRow ?? { ...payload, id: "audit-new" }, error: null };
      },
      async maybeSingle() {
        return { data: options.existingAudit ?? null, error: null };
      },
      // Make the builder awaitable like PostgREST's filter builder.
      then(resolve: (value: unknown) => void, reject?: (error: unknown) => void) {
        const result = isInsert ? builder.single() : Promise.resolve({ data: [], error: null });
        return result.then(resolve, reject);
      },
    };
    return builder;
  }

  const client = {
    from(table: string) {
      fromCalls.push({ table, op: "from" });
      return makeQueryBuilder();
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      rpcCalls.push({ fn, args });
      return options.rpcResult ? options.rpcResult(fn, args) : { data: null, error: null };
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    rpcCalls,
    fromCalls,
    insertedPayloads,
  };
}

const auditInsert: AuditRunInsert = {
  graduateId: "g-aisyah",
  skillId: "sql",
  artifactUrl: "https://github.com/aisyah/analytics-project",
  artifactHash: "a".repeat(64),
  rubric: { skillId: "sql" },
  provenance: { authoredCommits: 3 },
  llmOutput: { skill: "sql", criteria_checklist: [] },
  modelUsed: "glm-5.3",
  latencyMs: 500,
  isDemo: false,
  createdAt: "2026-03-01T10:00:00.000Z",
};

const verifiedRow = {
  id: "vs-1",
  graduate_id: "g-aisyah",
  skill_id: "sql",
  third_party_level: 4,
  third_party_issuer: "talent-bank",
  third_party_reference: "TB-1",
  third_party_verified_at: "2026-02-20T00:00:00.000Z",
  ai_audit_level: 2,
  ai_confidence_score: 40,
  ai_model_used: "glm-5.3",
  ai_artifact_hash: "a".repeat(64),
  ai_audited_at: "2026-03-01T10:00:00.000Z",
  verified_level: 4,
  confidence_score: 70,
  source_type: "dual_verified",
  status: "attested",
  updated_at: "2026-03-01T10:00:00.000Z",
};

describe("SupabaseVerificationStore", () => {
  it("calls record_ai_verification with named RPC args and maps the returned row", async () => {
    const stub = makeStoreStub({ rpcResult: () => ({ data: verifiedRow, error: null }) });
    const store = new SupabaseVerificationStore(stub.client);
    const record = await store.recordAiVerification({
      graduateId: "g-aisyah",
      skillId: "sql",
      level: 2,
      confidenceScore: 40,
      artifactHash: "a".repeat(64),
      modelUsed: "glm-5.3",
      auditedAt: "2026-03-01T10:00:00.000Z",
    });
    expect(stub.rpcCalls).toEqual([
      {
        fn: "record_ai_verification",
        args: {
          p_graduate_id: "g-aisyah",
          p_skill_id: "sql",
          p_level: 2,
          p_confidence: 40,
          p_artifact_hash: "a".repeat(64),
          p_model_used: "glm-5.3",
          p_audited_at: "2026-03-01T10:00:00.000Z",
        },
      },
    ]);
    expect(record).toMatchObject({
      graduateId: "g-aisyah",
      aiAuditLevel: 2,
      thirdPartyLevel: 4,
      verifiedLevel: 4,
      confidenceScore: 70,
      sourceType: "dual_verified",
    });
  });

  it("calls record_third_party_verification and returns both applied and duplicate envelopes", async () => {
    let mode: "applied" | "duplicate" = "applied";
    const stub = makeStoreStub({
      rpcResult: () => ({
        data:
          mode === "applied"
            ? { duplicate: false, verification: verifiedRow }
            : { duplicate: true, verification: verifiedRow },
        error: null,
      }),
    });
    const store = new SupabaseVerificationStore(stub.client);
    const input = {
      issuer: "talent-bank",
      eventId: "evt-1",
      graduateId: "g-aisyah",
      skillId: "sql",
      level: 4,
      externalRef: "TB-1",
      issuedAt: "2026-02-20T00:00:00.000Z",
      payload: { source: "webhook" },
    };
    const applied = await store.recordThirdPartyVerification(input);
    expect(applied.duplicate).toBe(false);
    expect(applied.verification?.sourceType).toBe("dual_verified");
    expect(stub.rpcCalls[0]).toEqual({
      fn: "record_third_party_verification",
      args: {
        p_issuer: "talent-bank",
        p_event_id: "evt-1",
        p_graduate_id: "g-aisyah",
        p_skill_id: "sql",
        p_level: 4,
        p_external_ref: "TB-1",
        p_issued_at: "2026-02-20T00:00:00.000Z",
        p_payload: { source: "webhook" },
      },
    });

    mode = "duplicate";
    const duplicate = await store.recordThirdPartyVerification({ ...input, externalRef: undefined });
    expect(duplicate.duplicate).toBe(true);
    expect(duplicate.verification?.graduateId).toBe("g-aisyah");
    expect(stub.rpcCalls[1].args.p_external_ref).toBeNull();

    // Missing verification body degrades to null rather than throwing.
    const emptyStub = makeStoreStub({ rpcResult: () => ({ data: { duplicate: true, verification: null }, error: null }) });
    const empty = await new SupabaseVerificationStore(emptyStub.client).recordThirdPartyVerification(input);
    expect(empty).toEqual({ duplicate: true, verification: null });
  });

  it("maps database RPC errors: FK violation -> 422 UNKNOWN_SUBJECT, 22023 -> 400, others -> 500", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const cases: Array<{ code?: string; expectCode: string; expectStatus: number }> = [
        { code: "23503", expectCode: "UNKNOWN_SUBJECT", expectStatus: 422 },
        { code: "22023", expectCode: "INVALID_REQUEST", expectStatus: 400 },
        { code: "42501", expectCode: "INTERNAL_ERROR", expectStatus: 500 },
        { code: undefined, expectCode: "INTERNAL_ERROR", expectStatus: 500 },
      ];
      for (const item of cases) {
        const stub = makeStoreStub({
          rpcResult: () => ({ data: null, error: { code: item.code, message: "database said no" } }),
        });
        const store = new SupabaseVerificationStore(stub.client);
        try {
          await store.recordAiVerification({
            graduateId: "g-ghost",
            skillId: "sql",
            level: 3,
            confidenceScore: 60,
            artifactHash: "a".repeat(64),
            modelUsed: "glm-5.3",
          });
          throw new Error("expected failure");
        } catch (error) {
          expect(isAppError(error)).toBe(true);
          if (isAppError(error)) {
            expect(error.code).toBe(item.expectCode);
            expect(error.status).toBe(item.expectStatus);
            expect(error.message).not.toContain("database said no");
          }
        }
      }
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("inserts an audit run with snake_case columns and returns inserted=true", async () => {
    const stub = makeStoreStub({
      insertedRow: {
        id: "audit-new",
        graduate_id: "g-aisyah",
        skill_id: "sql",
        artifact_url: auditInsert.artifactUrl,
        artifact_hash: auditInsert.artifactHash,
        rubric_json: auditInsert.rubric,
        provenance_json: auditInsert.provenance,
        llm_output_json: auditInsert.llmOutput,
        model_used: "glm-5.3",
        latency_ms: 500,
        is_demo: false,
        created_at: auditInsert.createdAt,
      },
    });
    const store = new SupabaseVerificationStore(stub.client);
    const result = await store.insertAuditRun(auditInsert);
    expect(result.inserted).toBe(true);
    expect(result.run.id).toBe("audit-new");
    expect(result.run.latencyMs).toBe(500);
    expect(stub.insertedPayloads[0]).toEqual({
      graduate_id: "g-aisyah",
      skill_id: "sql",
      artifact_url: auditInsert.artifactUrl,
      artifact_hash: auditInsert.artifactHash,
      rubric_json: auditInsert.rubric,
      provenance_json: auditInsert.provenance,
      llm_output_json: auditInsert.llmOutput,
      model_used: "glm-5.3",
      latency_ms: 500,
      is_demo: false,
      created_at: "2026-03-01T10:00:00.000Z",
    });
  });

  it("turns a 23505 unique violation into the existing stored audit run (inserted=false)", async () => {
    const stub = makeStoreStub({
      insertError: { code: "23505", message: "duplicate key value violates unique constraint" },
      existingAudit: {
        id: "audit-existing",
        graduate_id: "g-aisyah",
        skill_id: "sql",
        artifact_url: auditInsert.artifactUrl,
        artifact_hash: auditInsert.artifactHash,
        rubric_json: {},
        provenance_json: {},
        llm_output_json: {},
        model_used: "glm-5.3",
        latency_ms: 10,
        is_demo: false,
        created_at: "2026-03-01T09:00:00.000Z",
      },
    });
    const store = new SupabaseVerificationStore(stub.client);
    const result = await store.insertAuditRun(auditInsert);
    expect(result.inserted).toBe(false);
    expect(result.run.id).toBe("audit-existing");
  });

  it("rethrows mapped errors when the insert fails for a non-duplicate reason or the conflicting row vanished", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const failed = makeStoreStub({ insertError: { code: "42501", message: "permission denied" } });
      await expect(new SupabaseVerificationStore(failed.client).insertAuditRun(auditInsert)).rejects.toMatchObject({
        code: "INTERNAL_ERROR",
        status: 500,
      });

      const vanished = makeStoreStub({
        insertError: { code: "23505", message: "duplicate" },
        existingAudit: null,
      });
      await expect(new SupabaseVerificationStore(vanished.client).insertAuditRun(auditInsert)).rejects.toMatchObject({
        code: "INTERNAL_ERROR",
        status: 500,
      });
    } finally {
      errorSpy.mockRestore();
    }
  });
});
