import { describe, expect, it } from "vitest";
import {
  AI_MODELS,
  DEFAULT_NVIDIA_URL,
  extractJsonObject,
  runAuditWithFailover,
  type AiRouterEnv,
} from "@/lib/ai-router";
import { isAppError } from "@/lib/errors";
import { getRubric } from "@/lib/rubrics";
import { llmChecklistResponse, makeLlmFetch } from "./helpers/fixtures";

const rubric = getRubric("sql")!;
const SYSTEM = "system prompt";
const USER = "user prompt";

function env(overrides: Partial<AiRouterEnv> = {}): AiRouterEnv {
  return {
    NODE_ENV: "test",
    GLM_API_URL: "https://glm.example.test/v1/chat/completions",
    GLM_API_KEY: "glm-key",
    NVIDIA_API_KEY: "nvidia-key",
    ...overrides,
  };
}

function validSqlChecklist(met = 3) {
  return {
    skill: "sql",
    criteria: rubric.criteria.map((criterion, index) => ({
      criterion: criterion.id,
      status: index < met,
      evidence_snippet: index < met ? "evidence" : null,
      file_path: index < met ? "schema.sql" : null,
    })),
  };
}

describe("extractJsonObject", () => {
  it("parses raw JSON, fenced JSON, and JSON embedded in prose", () => {
    expect(extractJsonObject('{"a":1}')).toEqual({ a: 1 });
    expect(extractJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJsonObject('```\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJsonObject('Here is the audit:\n{"a":1}\nDone.')).toEqual({ a: 1 });
    expect(extractJsonObject('  { "a": { "b": [1, 2] } }  ')).toEqual({ a: { b: [1, 2] } });
  });

  it("throws on non-JSON output", () => {
    expect(() => extractJsonObject("I cannot help with that.")).toThrow("Model did not return valid JSON.");
    expect(() => extractJsonObject("{broken json")).toThrow("Model did not return valid JSON.");
    expect(() => extractJsonObject("")).toThrow("Model did not return valid JSON.");
  });
});

describe("runAuditWithFailover", () => {
  it("calls GLM 5.3 first with temperature 0 and JSON mode, and returns validated output", async () => {
    const llm = makeLlmFetch({
      glm: () => llmChecklistResponse(validSqlChecklist(4)),
      nvidia: () => {
        throw new Error("backup must not be called when primary succeeds");
      },
    });
    let tick = 0;
    const result = await runAuditWithFailover(SYSTEM, USER, {
      env: env(),
      fetch: llm.fetchImpl,
      now: () => [1000, 1350][tick++] ?? 1350,
      rubric,
    });

    expect(result.provider).toBe("glm");
    expect(result.modelUsed).toBe(AI_MODELS.primary);
    expect(result.fallbackUsed).toBe(false);
    expect(result.demo).toBe(false);
    expect(result.latencyMs).toBe(350);
    expect(result.output.criteria_checklist.filter((item) => item.status)).toHaveLength(4);
    expect(result.attempts).toEqual([{ provider: "glm", model: "glm-5.3", ok: true }]);

    expect(llm.calls).toHaveLength(1);
    expect(llm.calls[0].url).toBe("https://glm.example.test/v1/chat/completions");
    expect(llm.calls[0].headers.authorization).toBe("Bearer glm-key");
    expect(llm.calls[0].body).toMatchObject({
      model: "glm-5.3",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: USER },
      ],
    });
    expect(llm.calls[0].body.reasoning_effort).toBeUndefined();
  });

  it("falls back to Nemotron 3 Ultra when GLM returns an HTTP error", async () => {
    const llm = makeLlmFetch({
      glm: () => new Response("upstream exploded with internal details", { status: 500 }),
      nvidia: () => llmChecklistResponse({ ...validSqlChecklist(5), wrapInFence: true }),
    });
    const result = await runAuditWithFailover(SYSTEM, USER, { env: env(), fetch: llm.fetchImpl, rubric });

    expect(result.provider).toBe("nvidia");
    expect(result.modelUsed).toBe(AI_MODELS.backup);
    expect(result.fallbackUsed).toBe(true);
    expect(result.output.criteria_checklist.filter((item) => item.status)).toHaveLength(5);
    expect(result.attempts[0]).toMatchObject({ provider: "glm", ok: false });
    expect(result.attempts[0].error).toContain("HTTP 500");
    expect(result.attempts[1]).toEqual({ provider: "nvidia", model: AI_MODELS.backup, ok: true });

    expect(llm.calls).toHaveLength(2);
    expect(llm.calls[1].url).toBe(DEFAULT_NVIDIA_URL);
    expect(llm.calls[1].headers.authorization).toBe("Bearer nvidia-key");
    expect(llm.calls[1].body).toMatchObject({
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      temperature: 0,
      reasoning_effort: "medium",
      response_format: { type: "json_object" },
    });
  });

  it.each([
    ["invalid JSON", () => llmChecklistResponse({ skill: "sql", criteria: [], content: "not json at all" })],
    [
      "schema-invalid checklist",
      () => llmChecklistResponse({ skill: "sql", criteria: [{ criterion: "sql_schema_design", status: "maybe" as unknown as boolean }] }),
    ],
    ["empty message content", () => Response.json({ choices: [{ message: { content: "" } }] })],
    ["malformed HTTP envelope", () => Response.json({ choices: [] })],
  ])("falls back when GLM returns %s", async (_label, glmResponse) => {
    const llm = makeLlmFetch({
      glm: glmResponse,
      nvidia: () => llmChecklistResponse(validSqlChecklist(2)),
    });
    const result = await runAuditWithFailover(SYSTEM, USER, { env: env(), fetch: llm.fetchImpl, rubric });
    expect(result.provider).toBe("nvidia");
    expect(result.fallbackUsed).toBe(true);
    expect(result.attempts[0].ok).toBe(false);
    expect(llm.calls).toHaveLength(2);
  });

  it("skips GLM when it is not configured and uses the backup", async () => {
    const llm = makeLlmFetch({
      nvidia: () => llmChecklistResponse(validSqlChecklist(3)),
    });
    const result = await runAuditWithFailover(SYSTEM, USER, {
      env: env({ GLM_API_KEY: undefined }),
      fetch: llm.fetchImpl,
      rubric,
    });
    expect(result.provider).toBe("nvidia");
    expect(result.attempts[0].error).toContain("GLM_API_URL / GLM_API_KEY are not configured");
    expect(llm.calls).toHaveLength(1);
  });

  it("returns a typed 502 with both attempt diagnostics when primary and backup fail", async () => {
    const llm = makeLlmFetch({
      glm: () => llmChecklistResponse({ skill: "sql", criteria: [], content: "garbage" }),
      nvidia: () => new Response("nvidia unavailable", { status: 503 }),
    });
    try {
      await runAuditWithFailover(SYSTEM, USER, { env: env(), fetch: llm.fetchImpl, rubric });
      throw new Error("expected failure");
    } catch (error) {
      expect(isAppError(error)).toBe(true);
      if (isAppError(error)) {
        expect(error.code).toBe("AI_AUDIT_FAILED");
        expect(error.status).toBe(502);
        expect(error.details?.attempts).toEqual([
          expect.objectContaining({ provider: "glm", ok: false }),
          expect.objectContaining({ provider: "nvidia", ok: false }),
        ]);
      }
    }
  });

  it("handles network errors and timeouts as per-model failures", async () => {
    const llm = makeLlmFetch({
      glm: async () => {
        throw new TypeError("fetch failed");
      },
      nvidia: () => llmChecklistResponse(validSqlChecklist(1)),
    });
    const recovered = await runAuditWithFailover(SYSTEM, USER, { env: env(), fetch: llm.fetchImpl, rubric });
    expect(recovered.provider).toBe("nvidia");
    expect(recovered.attempts[0].error).toContain("Network error: fetch failed");

    const hangingFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      });
    }) as typeof fetch;

    try {
      await runAuditWithFailover(SYSTEM, USER, { env: env(), fetch: hangingFetch, rubric, timeoutMs: 10 });
      throw new Error("expected failure");
    } catch (error) {
      expect(isAppError(error) && error.code).toBe("AI_AUDIT_FAILED");
      if (isAppError(error)) {
        expect(JSON.stringify(error.details)).toContain("Timed out after 10ms");
      }
    }
  });

  it("discards any legacy score fields returned by the model", async () => {
    const llm = makeLlmFetch({
      glm: () =>
        llmChecklistResponse({
          ...validSqlChecklist(1),
          extra: { rubric_criteria_met: 5, rubric_criteria_total: 5, verifiedLevel: 5, confidenceScore: 100 },
        }),
    });
    const result = await runAuditWithFailover(SYSTEM, USER, { env: env(), fetch: llm.fetchImpl, rubric });
    expect("rubric_criteria_met" in result.output).toBe(false);
    expect("verifiedLevel" in result.output).toBe(false);
  });

  it("respects custom model names, NVIDIA URL and reasoning effort", async () => {
    const llm = makeLlmFetch({
      glm: () => new Response("nope", { status: 400 }),
      nvidia: () => llmChecklistResponse(validSqlChecklist(2)),
    });
    const result = await runAuditWithFailover(SYSTEM, USER, {
      env: env({
        GLM_MODEL: "glm-5.3-air",
        NVIDIA_API_URL: "https://nim.example.test/v1/chat/completions",
        NVIDIA_MODEL: "nvidia/nemotron-custom",
        NVIDIA_REASONING_EFFORT: "high",
      }),
      fetch: llm.fetchImpl,
      rubric,
    });
    expect(llm.calls[0].body.model).toBe("glm-5.3-air");
    expect(llm.calls[1].url).toBe("https://nim.example.test/v1/chat/completions");
    expect(llm.calls[1].body.model).toBe("nvidia/nemotron-custom");
    expect(llm.calls[1].body.reasoning_effort).toBe("high");
    expect(result.attempts[1].model).toBe("nvidia/nemotron-custom");
  });
});

describe("DEMO_MODE", () => {
  it("builds a rubric-shaped demo fixture instead of the old hard-coded 1/1 backend checklist", async () => {
    const fetchSpy = (async () => {
      throw new Error("DEMO_MODE must not call any model");
    }) as typeof fetch;
    const result = await runAuditWithFailover(SYSTEM, USER, {
      env: env({ DEMO_MODE: "true" }),
      fetch: fetchSpy,
      rubric,
      now: () => 5,
    });
    expect(result.provider).toBe("demo");
    expect(result.modelUsed).toBe("demo-fixture");
    expect(result.demo).toBe(true);
    expect(result.output.skill).toBe("sql");
    expect(result.output.criteria_checklist).toEqual(
      rubric.criteria.map((criterion, index) => ({
        criterion: criterion.id,
        status: index < 3,
        evidence_snippet: index < 3 ? "DEMO FIXTURE - not real evidence" : null,
        file_path: null,
      }))
    );
  });

  it("is blocked in production unless explicitly allowed", async () => {
    const llm = makeLlmFetch({ glm: () => llmChecklistResponse(validSqlChecklist(3)) });
    try {
      await runAuditWithFailover(SYSTEM, USER, {
        env: env({ NODE_ENV: "production", DEMO_MODE: "true" }),
        fetch: llm.fetchImpl,
        rubric,
      });
      throw new Error("expected failure");
    } catch (error) {
      expect(isAppError(error)).toBe(true);
      if (isAppError(error)) {
        expect(error.code).toBe("AI_AUDIT_FAILED");
        expect(error.status).toBe(503);
      }
    }
    expect(llm.calls).toHaveLength(0);

    const allowed = await runAuditWithFailover(SYSTEM, USER, {
      env: env({ NODE_ENV: "production", DEMO_MODE: "true", ALLOW_DEMO_IN_PRODUCTION: "true" }),
      fetch: llm.fetchImpl,
      rubric,
    });
    expect(allowed.provider).toBe("demo");
  });

  it("is off unless DEMO_MODE is exactly true", async () => {
    const llm = makeLlmFetch({ glm: () => llmChecklistResponse(validSqlChecklist(3)) });
    const result = await runAuditWithFailover(SYSTEM, USER, {
      env: env({ DEMO_MODE: "1" }),
      fetch: llm.fetchImpl,
      rubric,
    });
    expect(result.demo).toBe(false);
    expect(result.provider).toBe("glm");
  });
});
