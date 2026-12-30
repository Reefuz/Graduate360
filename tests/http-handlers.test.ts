import { describe, expect, it, vi } from "vitest";
import type { AiRouterEnv } from "@/lib/ai-router";
import {
  createMatchingHandler,
  createReadinessHandler,
  createReportsCsvHandler,
  createThirdPartyWebhookHandler,
  createVerifiedSkillsHandler,
  createVerifyArtifactHandler,
} from "@/lib/http-handlers";
import { computeReadiness } from "@/lib/readiness";
import { extractBearerToken, type Viewer } from "@/lib/verification-auth";
import {
  artifactHash,
  FakeAuthResolver,
  GRADUATE_A,
  GRADUATE_B,
  InMemoryGraduateRepository,
  InMemoryVerificationStore,
  makeCommits,
  makeCompositeFetch,
  makeGitHubFetch,
  makeGraduate,
  makeLlmFetch,
  makeVerifiedRecord,
  makeViewer,
  makeVisibleJob,
  rubricLlmResponse,
} from "./helpers/fixtures";
import { signWebhookPayload } from "@/lib/webhook";

const NOW_MS = Date.parse("2026-03-01T10:00:00.000Z");
const NOW = new Date(NOW_MS);
const REPO_URL = "https://github.com/aisyah/analytics-project";
const ARTIFACT_URL = "https://app.example.test/api/verify/artifact";
const WEBHOOK_URL = "https://app.example.test/api/verify/webhook/third-party";
const WEBHOOK_SECRET = "talent-bank-webhook-secret-0001";

function testEnv(overrides: Partial<AiRouterEnv> = {}): AiRouterEnv {
  return {
    NODE_ENV: "test",
    GLM_API_URL: "https://glm.example.test/v1/chat/completions",
    GLM_API_KEY: "glm-key",
    NVIDIA_API_KEY: "nvidia-key",
    ...overrides,
  };
}

async function json(response: Response) {
  // Deliberately loosely typed: each test asserts its own response shape.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (await response.json()) as Record<string, any>;
}

function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function get(url: string, headers: Record<string, string> = {}) {
  return new Request(url, { method: "GET", headers });
}

/* -------------------------------------------------------------------------- */

describe("extractBearerToken", () => {
  it("accepts Bearer tokens case-insensitively and rejects other schemes", () => {
    const req = (value?: string) =>
      new Request(ARTIFACT_URL, { headers: value === undefined ? {} : { authorization: value } });
    expect(extractBearerToken(req("Bearer abc.def.ghi"))).toBe("abc.def.ghi");
    expect(extractBearerToken(req("bearer   token-123  "))).toBe("token-123");
    expect(extractBearerToken(req("Basic dXNlcjpwYXNz"))).toBeNull();
    expect(extractBearerToken(req("Bearer"))).toBeNull();
    expect(extractBearerToken(req("Bearer   "))).toBeNull();
    expect(extractBearerToken(req())).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */

describe("POST /api/verify/artifact handler", () => {
  function setup(args: {
    viewer?: Viewer | null;
    store?: InMemoryVerificationStore;
    github?: typeof fetch;
    llm?: typeof fetch;
    env?: AiRouterEnv;
  } = {}) {
    const auth = new FakeAuthResolver(args.viewer === undefined ? makeViewer("graduate") : args.viewer);
    const store = args.store ?? new InMemoryVerificationStore();
    const github = args.github ?? makeGitHubFetch().fetchImpl;
    const llm = args.llm ?? makeLlmFetch({ glm: () => rubricLlmResponse("sql", [true, true, true, false, false]) }).fetchImpl;
    const handler = createVerifyArtifactHandler({
      auth,
      store,
      fetch: makeCompositeFetch({ github, llm }),
      env: args.env ?? testEnv(),
      now: () => NOW,
    });
    return { handler, auth, store };
  }

  it("returns 200 with the verified skill and security headers for an authenticated graduate", async () => {
    const { handler, store } = setup();
    const response = await handler(
      postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }, { authorization: "Bearer fake-token" })
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");

    const body = await json(response);
    expect(body).toMatchObject({
      skillId: "sql",
      skillName: "SQL",
      aiLevel: 3,
      aiConfidenceScore: 60,
      verifiedLevel: 3,
      confidenceScore: 60,
      sourceType: "ai_audit",
      dualVerified: false,
      modelUsed: "glm-5.3",
      cached: false,
      demo: false,
    });
    expect(body.checklist.criteriaTotal).toBe(5);
    expect(body.provenance.repo).toBe("aisyah/analytics-project");
    expect(store.audits[0].graduateId).toBe(GRADUATE_A);
  });

  it("returns 401 before parsing the body when there is no authenticated viewer", async () => {
    const { handler, store } = setup({ viewer: null });
    const response = await handler(postJson(ARTIFACT_URL, "{this is not json"));
    expect(response.status).toBe(401);
    const body = await json(response);
    expect(body).toEqual({ error: { code: "UNAUTHENTICATED", message: "Sign in to verify a skill." } });
    expect(store.calls.findAuditRunByHash).toBe(0);
  });

  it("returns 403 for non-graduate roles and 422 when the graduate profile has no verified email", async () => {
    for (const role of ["employer", "university", "admin"] as const) {
      const { handler } = setup({ viewer: makeViewer(role) });
      const response = await handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
      expect(response.status).toBe(403);
      expect((await json(response)).error.code).toBe("GRADUATE_ROLE_REQUIRED");
    }
    const noEmail = setup({ viewer: makeViewer("graduate", { email: "   " }) });
    const response = await noEmail.handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
    expect(response.status).toBe(422);
    expect((await json(response)).error.code).toBe("PROVENANCE_FAILED");
  });

  it("returns 400 for malformed JSON, non-object bodies and missing fields with field-level details", async () => {
    const { handler, store } = setup();
    for (const raw of ["{broken", "", "[]", "null", '"text"']) {
      const response = await handler(postJson(ARTIFACT_URL, raw));
      expect(response.status, raw).toBe(400);
      expect((await json(response)).error.code).toBe("INVALID_REQUEST");
    }

    const missing = await handler(postJson(ARTIFACT_URL, { skillId: "sql" }));
    expect(missing.status).toBe(400);
    const missingBody = await json(missing);
    expect(missingBody.error.code).toBe("INVALID_REQUEST");
    expect(missingBody.error.details.issues).toEqual([
      expect.objectContaining({ path: "githubUrl" }),
    ]);

    const blank = await handler(postJson(ARTIFACT_URL, { skillId: "  ", githubUrl: "  " }));
    expect(blank.status).toBe(400);
    expect((await json(blank)).error.details.issues).toHaveLength(2);
    expect(store.calls.findAuditRunByHash).toBe(0);
  });

  it("rejects legacy identity fields (graduateId / verifiedEmail) in the body", async () => {
    const { handler, store } = setup();
    const response = await handler(
      postJson(ARTIFACT_URL, {
        graduateId: GRADUATE_B,
        verifiedEmail: "someone@else.dev",
        skillId: "sql",
        githubUrl: REPO_URL,
      })
    );
    expect(response.status).toBe(400);
    const body = await json(response);
    expect(body.error.code).toBe("INVALID_REQUEST");
    const issues = body.error.details.issues as Array<{ path: string; message: string }>;
    expect(issues[0].path).toBe("(root)");
    expect(issues[0].message).toContain("graduateId");
    expect(issues[0].message).toContain("verifiedEmail");
    expect(store.calls.findAuditRunByHash).toBe(0);
    expect(store.audits).toHaveLength(0);
  });

  it("returns 413 when the request body exceeds the JSON size limit", async () => {
    const { handler } = setup();
    const response = await handler(
      postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL, padding: "x".repeat(20_000) })
    );
    expect(response.status).toBe(413);
    expect((await json(response)).error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("returns typed 400/422/429/502 errors for unsupported skills, bad repos, rate limits and AI outages", async () => {
    const unsupported = setup();
    const unsupportedRes = await unsupported.handler(postJson(ARTIFACT_URL, { skillId: "excel", githubUrl: REPO_URL }));
    expect(unsupportedRes.status).toBe(400);
    const unsupportedBody = await json(unsupportedRes);
    expect(unsupportedBody.error.code).toBe("UNSUPPORTED_SKILL");
    expect(unsupportedBody.error.details.supportedSkills).toContain("sql");

    const badUrl = setup();
    const badUrlRes = await badUrl.handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: "https://evil.example/repo" }));
    expect(badUrlRes.status).toBe(400);
    expect((await json(badUrlRes)).error.code).toBe("INVALID_URL");

    const fork = setup({ github: makeGitHubFetch({ fork: true }).fetchImpl });
    const forkRes = await fork.handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
    expect(forkRes.status).toBe(422);
    expect((await json(forkRes)).error.code).toBe("FORK_NOT_ALLOWED");

    const limited = setup();
    for (let index = 0; index < 3; index += 1) {
      limited.store.audits.push({
        id: `seed-${index}`,
        graduateId: GRADUATE_A,
        skillId: "sql",
        artifactUrl: REPO_URL,
        artifactHash: `seed-hash-${index}`,
        rubric: {},
        provenance: {},
        llmOutput: {},
        modelUsed: "glm-5.3",
        latencyMs: 10,
        isDemo: false,
        createdAt: NOW.toISOString(),
      });
    }
    const limitedRes = await limited.handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
    expect(limitedRes.status).toBe(429);
    const limitedBody = await json(limitedRes);
    expect(limitedBody.error.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(limitedBody.error.details).toEqual({ limit: 3, windowHours: 24, used: 3 });

    const llm = makeLlmFetch({
      glm: () => new Response("down", { status: 500 }),
      nvidia: () => new Response("down", { status: 500 }),
    });
    const down = setup({ llm: llm.fetchImpl });
    const downRes = await down.handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
    expect(downRes.status).toBe(502);
    const downBody = await json(downRes);
    expect(downBody.error.code).toBe("AI_AUDIT_FAILED");
    expect(downBody.error.details.attempts).toHaveLength(2);
  });

  it("returns 200 with cached=true for a repeated identical repo state", async () => {
    const { handler } = setup();
    const first = await handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
    const second = await handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect((await json(first)).cached).toBe(false);
    expect((await json(second)).cached).toBe(true);
  });

  it("maps unexpected exceptions to a generic 500 without leaking internal details", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const store = new InMemoryVerificationStore();
      store.findAuditRunByHash = async () => {
        throw new Error("database password=hunter2 exploded");
      };
      const { handler } = setup({ store });
      const response = await handler(postJson(ARTIFACT_URL, { skillId: "sql", githubUrl: REPO_URL }));
      expect(response.status).toBe(500);
      const body = await json(response);
      expect(body).toEqual({
        error: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." },
      });
      expect(JSON.stringify(body)).not.toContain("hunter2");
    } finally {
      errorSpy.mockRestore();
    }
  });
});

/* -------------------------------------------------------------------------- */

describe("POST /api/verify/webhook/third-party handler", () => {
  const payload = {
    eventId: "evt-100",
    issuer: "talent-bank",
    graduateId: GRADUATE_A,
    skillId: "excel",
    level: 4,
    externalRef: "TB-2026-001",
    issuedAt: "2026-02-20T00:00:00.000Z",
  };

  function signedRequest(rawBody: string, opts: { secret?: string; timestamp?: string; signature?: string | null } = {}) {
    const timestamp = opts.timestamp ?? String(Math.floor(NOW_MS / 1000));
    const signature = opts.signature === undefined ? signWebhookPayload(opts.secret ?? WEBHOOK_SECRET, timestamp, rawBody) : opts.signature;
    const headers: Record<string, string> = { "content-type": "application/json", "x-graduate360-timestamp": timestamp };
    if (signature !== null) headers["x-graduate360-signature"] = signature;
    return new Request(WEBHOOK_URL, { method: "POST", headers, body: rawBody });
  }

  function setup(maxBodyBytes?: number) {
    const store = new InMemoryVerificationStore();
    const handler = createThirdPartyWebhookHandler({
      store,
      config: { secrets: { "talent-bank": WEBHOOK_SECRET }, toleranceSeconds: 300, maxBodyBytes },
      now: () => NOW,
    });
    return { handler, store };
  }

  it("accepts a valid signed endorsement and returns 200", async () => {
    const { handler, store } = setup();
    const response = await handler(signedRequest(JSON.stringify(payload)));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await json(response);
    expect(body).toMatchObject({
      status: "applied",
      issuer: "talent-bank",
      verification: {
        graduateId: GRADUATE_A,
        skillId: "excel",
        thirdPartyLevel: 4,
        verifiedLevel: 4,
        confidenceScore: 80,
        sourceType: "third_party",
      },
    });
    expect(store.events.size).toBe(1);
  });

  it("verifies the signature over raw UTF-8 text rather than re-serialised JSON", async () => {
    const { handler } = setup();
    const rawBody = JSON.stringify({ ...payload, externalRef: "Sijil-é-😀-2026" });
    const response = await handler(signedRequest(rawBody));
    expect(response.status).toBe(200);
  });

  it("returns 401 for missing, invalid and stale signatures without touching the store", async () => {
    const { handler, store } = setup();
    const rawBody = JSON.stringify(payload);

    const noSig = await handler(signedRequest(rawBody, { signature: null }));
    expect(noSig.status).toBe(401);
    expect((await json(noSig)).error.code).toBe("INVALID_SIGNATURE");

    const wrongSecret = await handler(signedRequest(rawBody, { secret: "wrong-secret-000000000000" }));
    expect(wrongSecret.status).toBe(401);
    expect((await json(wrongSecret)).error.code).toBe("INVALID_SIGNATURE");

    const staleTs = String(Math.floor(NOW_MS / 1000) - 301);
    const stale = await handler(signedRequest(rawBody, { timestamp: staleTs }));
    expect(stale.status).toBe(401);
    expect((await json(stale)).error.code).toBe("STALE_TIMESTAMP");

    const unknownIssuerRaw = JSON.stringify({ ...payload, issuer: "unknown-issuer" });
    const unknownIssuer = await handler(signedRequest(unknownIssuerRaw));
    expect(unknownIssuer.status).toBe(401);
    expect((await json(unknownIssuer)).error.code).toBe("UNKNOWN_ISSUER");

    expect(store.events.size).toBe(0);
  });

  it("returns 400 for invalid JSON or invalid payload fields", async () => {
    const { handler } = setup();
    const malformed = "{nope";
    const malformedRes = await handler(signedRequest(malformed));
    expect(malformedRes.status).toBe(400);
    expect((await json(malformedRes)).error.code).toBe("INVALID_REQUEST");

    const badLevel = JSON.stringify({ ...payload, level: 9 });
    const badLevelRes = await handler(signedRequest(badLevel));
    expect(badLevelRes.status).toBe(400);
    expect((await json(badLevelRes)).error.code).toBe("INVALID_REQUEST");

    const badSkill = JSON.stringify({ ...payload, skillId: "not-a-skill" });
    const badSkillRes = await handler(signedRequest(badSkill));
    expect(badSkillRes.status).toBe(400);
    expect((await json(badSkillRes)).error.code).toBe("INVALID_REQUEST");
  });

  it("returns 413 when the webhook body exceeds the configured maximum", async () => {
    const { handler, store } = setup(150);
    const rawBody = JSON.stringify({ ...payload, externalRef: "x".repeat(600) });
    const response = await handler(signedRequest(rawBody));
    expect(response.status).toBe(413);
    expect((await json(response)).error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(store.events.size).toBe(0);
  });

  it("returns 200 with status=duplicate for a redelivered event", async () => {
    const { handler, store } = setup();
    const rawBody = JSON.stringify(payload);
    const first = await handler(signedRequest(rawBody));
    const second = await handler(signedRequest(rawBody));
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect((await json(first)).status).toBe("applied");
    expect((await json(second)).status).toBe("duplicate");
    expect(store.events.size).toBe(1);
  });
});

/* -------------------------------------------------------------------------- */

describe("GET /api/verified-skills handler", () => {
  function setup(viewer: Viewer | null) {
    const store = new InMemoryVerificationStore();
    store.skills.set(
      `${GRADUATE_A}::sql`,
      makeVerifiedRecord({ skillId: "sql", thirdParty: { level: 4 }, aiAudit: { level: 2, confidenceScore: 40 } })
    );
    store.skills.set(`${GRADUATE_B}::sql`, makeVerifiedRecord({ graduateId: GRADUATE_B, skillId: "sql", thirdParty: { level: 5 } }));
    const handler = createVerifiedSkillsHandler({ auth: new FakeAuthResolver(viewer), store, now: () => NOW });
    return { handler, store };
  }

  it("returns only the signed-in graduate's own verified skills", async () => {
    const { handler } = setup(makeViewer("graduate"));
    const response = await handler(get("https://app.example.test/api/verified-skills"));
    expect(response.status).toBe(200);
    const body = await json(response);
    expect(body.graduateId).toBe(GRADUATE_A);
    expect(body.generatedAt).toBe(NOW.toISOString());
    expect(body.skills).toHaveLength(1);
    expect(body.skills[0]).toMatchObject({
      graduateId: GRADUATE_A,
      skillId: "sql",
      thirdPartyLevel: 4,
      aiAuditLevel: 2,
      verifiedLevel: 4,
      confidenceScore: 70,
      sourceType: "dual_verified",
    });
  });

  it("returns 401 unauthenticated and 403 for non-graduate roles", async () => {
    const unauth = await setup(null).handler(get("https://app.example.test/api/verified-skills"));
    expect(unauth.status).toBe(401);
    expect((await json(unauth)).error.code).toBe("UNAUTHENTICATED");

    for (const role of ["employer", "university", "admin"] as const) {
      const res = await setup(makeViewer(role)).handler(get("https://app.example.test/api/verified-skills?graduateId=" + GRADUATE_A));
      expect(res.status).toBe(403);
      expect((await json(res)).error.code).toBe("GRADUATE_ROLE_REQUIRED");
    }

    const unlinked = await setup(makeViewer("graduate", { graduateId: null })).handler(get("https://app.example.test/api/verified-skills"));
    expect(unlinked.status).toBe(403);
    expect((await json(unlinked)).error.code).toBe("GRADUATE_ROLE_REQUIRED");
  });
});

/* -------------------------------------------------------------------------- */
/* Matching & readiness share one fixture                                      */
/* -------------------------------------------------------------------------- */

function graduateDataFixture() {
  const aisyah = makeGraduate();
  const daniel = makeGraduate({
    id: GRADUATE_B,
    name: "=HYPERLINK(\"http://evil.test\",\"click\")",
    universityId: "u-utsm",
    claimed: undefined,
  } as never);
  const mei = makeGraduate({
    id: "g-mei",
    name: "Mei Ling",
    universityId: "u-um",
    discoverable: false,
  });
  const plainAisyah = makeGraduate({ skills: {} });

  const store = new InMemoryVerificationStore();
  store.skills.set(`${GRADUATE_A}::sql`, makeVerifiedRecord({ skillId: "sql", thirdParty: { level: 4, issuer: "talent-bank" } }));
  store.skills.set(`${GRADUATE_A}::python`, makeVerifiedRecord({ skillId: "python", aiAudit: { level: 2, confidenceScore: 40 } }));
  // Pending records are NOT attested and must not count.
  store.skills.set(`${GRADUATE_A}::excel`, makeVerifiedRecord({ skillId: "excel", thirdParty: { level: 5 }, status: "pending" }));

  const jobs = [makeVisibleJob()];
  const counts = { [GRADUATE_A]: { completedCourses: 1, applications: 2, activeMilestones: 1 } };
  const repo = new InMemoryGraduateRepository({ graduates: [aisyah, daniel, mei], jobs, counts });
  const repoWithoutClaims = new InMemoryGraduateRepository({ graduates: [plainAisyah, daniel, mei], jobs, counts });
  return { aisyah, daniel, mei, plainAisyah, store, jobs, repo, repoWithoutClaims };
}

describe("GET /api/matching handler (zero self-ranking)", () => {
  function setup(viewer: Viewer | null, useFixture: ReturnType<typeof graduateDataFixture>) {
    const handler = createMatchingHandler({
      auth: new FakeAuthResolver(viewer),
      store: useFixture.store,
      repo: useFixture.repo,
      now: () => NOW,
    });
    return handler;
  }

  it("scores a graduate using attested verified skills only, ignoring claimed levels", async () => {
    const fixture = graduateDataFixture();
    const handler = setup(makeViewer("graduate"), fixture);
    const response = await handler(get("https://app.example.test/api/matching"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await json(response);

    expect(body.graduateId).toBe(GRADUATE_A);
    expect(body.skillsBasis).toBe("verified_only");
    expect(body.claimedSkillsUsed).toBe(false);
    expect(body.verifiedSkillCount).toBe(2);
    expect(body.generatedAt).toBe(NOW.toISOString());

    // Claimed skills would have produced 100; verified levels (sql 4, python 2,
    // excel pending) earn 12/17 weighted points = 71.
    expect(body.matches).toHaveLength(1);
    const match = body.matches[0];
    expect(match).toMatchObject({
      jobId: "j-001",
      title: "Junior Data Analyst",
      employerId: "e-nusantara",
      employerName: "Nusantara Digital Sdn Bhd",
      location: "Kuala Lumpur",
      employmentType: "Full-time",
      salaryMin: 3800,
      salaryMax: 5200,
      overall: 88,
      qualification: 100,
      skills: 71,
      experience: 100,
      interest: 100,
      overqualified: false,
    });
    expect(match.matched.map((item: { skillId: string }) => item.skillId)).toEqual(["sql"]);
    expect(match.partial.map((item: { skillId: string }) => item.skillId)).toEqual(["python"]);
    expect(match.missing.map((item: { skillId: string }) => item.skillId)).toEqual(["excel"]);
    expect(match.reasons).toContain("Meets 1 of 3 skill requirements at the required level");
    expect(match.missing[0]).toMatchObject({ skillId: "excel", required: 3, current: 0, importance: "preferred" });

    // Parity with the existing deterministic formula given the verified-only skill map.
    const parity = computeReadiness({ ...fixture.aisyah, skills: { sql: 4, python: 2 } }, {
      profileCompletion: 90,
      hasResume: true,
      completedCourses: 1,
      applications: 2,
      activeMilestones: 1,
    });
    expect(parity.overall).toBe(56);
  });

  it("returns the same result whether the profile claims many skills or none", async () => {
    const withClaims = graduateDataFixture();
    const withoutClaims = graduateDataFixture();
    // Swap Aisyah for a copy with an empty claimed-skills map.
    withoutClaims.repo.graduates = withoutClaims.repo.graduates.map((g) => (g.id === GRADUATE_A ? { ...g, skills: {} } : g));

    const bodyWithClaims = await json(await setup(makeViewer("graduate"), withClaims)(get("https://app.example.test/api/matching")));
    const bodyWithoutClaims = await json(await setup(makeViewer("graduate"), withoutClaims)(get("https://app.example.test/api/matching")));
    expect(bodyWithoutClaims.matches[0]).toEqual(bodyWithClaims.matches[0]);
    expect(bodyWithoutClaims.matches[0].skills).toBe(71);
  });

  it("allows employers to match only active, discoverable graduates", async () => {
    const fixture = graduateDataFixture();
    const employer = makeViewer("employer");

    const own = await setup(employer, fixture)(get(`https://app.example.test/api/matching?graduateId=${GRADUATE_A}`));
    expect(own.status).toBe(200);
    expect((await json(own)).matches[0].overall).toBe(88);

    const hidden = await setup(employer, fixture)(get("https://app.example.test/api/matching?graduateId=g-mei"));
    expect(hidden.status).toBe(403);
    expect((await json(hidden)).error.code).toBe("FORBIDDEN");

    const inactive = graduateDataFixture();
    inactive.repo.graduates = inactive.repo.graduates.map((g) => (g.id === GRADUATE_A ? { ...g, active: false } : g));
    const inactiveRes = await setup(employer, inactive)(get(`https://app.example.test/api/matching?graduateId=${GRADUATE_A}`));
    expect(inactiveRes.status).toBe(403);

    const noParam = await setup(employer, fixture)(get("https://app.example.test/api/matching"));
    expect(noParam.status).toBe(400);
    expect((await json(noParam)).error.code).toBe("INVALID_REQUEST");

    const badId = await setup(employer, fixture)(get("https://app.example.test/api/matching?graduateId=" + encodeURIComponent("g mei!")));
    expect(badId.status).toBe(400);
    expect((await json(badId)).error.code).toBe("INVALID_REQUEST");

    const ghost = await setup(employer, fixture)(get("https://app.example.test/api/matching?graduateId=g-ghost"));
    expect(ghost.status).toBe(404);
    expect((await json(ghost)).error.code).toBe("NOT_FOUND");
  });

  it("scopes graduates, universities and admins correctly and rejects unauthenticated calls", async () => {
    const fixture = graduateDataFixture();

    const crossGraduate = await setup(makeViewer("graduate"), fixture)(get(`https://app.example.test/api/matching?graduateId=${GRADUATE_B}`));
    expect(crossGraduate.status).toBe(403);
    expect((await json(crossGraduate)).error.code).toBe("FORBIDDEN");

    const ownExplicit = await setup(makeViewer("graduate"), fixture)(get(`https://app.example.test/api/matching?graduateId=${GRADUATE_A}`));
    expect(ownExplicit.status).toBe(200);

    const uni = makeViewer("university");
    const sameUni = await setup(uni, fixture)(get(`https://app.example.test/api/matching?graduateId=${GRADUATE_B}`));
    expect(sameUni.status).toBe(200);
    const otherUni = await setup(uni, fixture)(get("https://app.example.test/api/matching?graduateId=g-mei"));
    expect(otherUni.status).toBe(403);
    const uniNoParam = await setup(uni, fixture)(get("https://app.example.test/api/matching"));
    expect(uniNoParam.status).toBe(400);

    const admin = makeViewer("admin");
    const adminAny = await setup(admin, fixture)(get("https://app.example.test/api/matching?graduateId=g-mei"));
    expect(adminAny.status).toBe(200);
    expect((await json(adminAny)).graduateId).toBe("g-mei");
    const adminNoParam = await setup(admin, fixture)(get("https://app.example.test/api/matching"));
    expect(adminNoParam.status).toBe(400);

    const unauth = await setup(null, fixture)(get("https://app.example.test/api/matching"));
    expect(unauth.status).toBe(401);
    expect((await json(unauth)).error.code).toBe("UNAUTHENTICATED");
  });
});

describe("GET /api/readiness handler (zero self-ranking)", () => {
  function setup(viewer: Viewer | null, fixture = graduateDataFixture()) {
    const handler = createReadinessHandler({
      auth: new FakeAuthResolver(viewer),
      store: fixture.store,
      repo: fixture.repo,
      now: () => NOW,
    });
    return handler;
  }

  it("computes readiness from attested verified skills and verified-count profile completion", async () => {
    const fixture = graduateDataFixture();
    const response = await setup(makeViewer("graduate"), fixture)(get("https://app.example.test/api/readiness"));
    expect(response.status).toBe(200);
    const body = await json(response);

    expect(body).toMatchObject({
      graduateId: GRADUATE_A,
      generatedAt: NOW.toISOString(),
      overall: 56,
      academic: 84,
      skills: 14,
      experience: 50,
      preparation: 100,
      technical: 20,
      soft: 0,
      skillsBasis: "verified_only",
      claimedSkillsUsed: false,
      verifiedSkillCount: 2,
      profileCompletion: 90,
    });
    expect(body.checks).toHaveLength(5);
    expect(body.checks.every((check: { done: boolean }) => check.done)).toBe(true);
    expect(body.strengths).toEqual(expect.arrayContaining(["Academic qualification", "Career preparation"]));
    expect(body.improvements).toEqual(expect.arrayContaining(["Skills competency", "Work experience"]));
    // Only 2 verified technical skills, so the "add more technical skills" suggestion appears.
    expect(body.suggestions.some((s: { text: string }) => s.text.includes("Add 4 more technical skills"))).toBe(true);
  });

  it("gives the same score to a profile with empty claimed skills (self-ratings are ignored)", async () => {
    const fixture = graduateDataFixture();
    fixture.repo.graduates = fixture.repo.graduates.map((g) => (g.id === GRADUATE_A ? { ...g, skills: {} } : g));
    const body = await json(await setup(makeViewer("graduate"), fixture)(get("https://app.example.test/api/readiness")));
    expect(body.overall).toBe(56);
    expect(body.skills).toBe(14);
    expect(body.verifiedSkillCount).toBe(2);
  });

  it("reflects missing preparation signals through the existing formula", async () => {
    const fixture = graduateDataFixture();
    fixture.repo.counts.delete(GRADUATE_A);
    const body = await json(await setup(makeViewer("graduate"), fixture)(get("https://app.example.test/api/readiness")));
    // prep: resume + profile completion only = 40 -> overall 43.8 rounds to 44
    expect(body.preparation).toBe(40);
    expect(body.overall).toBe(44);
    expect(body.suggestions.some((s: { text: string }) => s.text.includes("Complete a course"))).toBe(true);
  });

  it("allows self, same university and admin; denies employers, other graduates and other universities", async () => {
    const fixture = graduateDataFixture();

    const selfExplicit = await setup(makeViewer("graduate"), fixture)(get(`https://app.example.test/api/readiness?graduateId=${GRADUATE_A}`));
    expect(selfExplicit.status).toBe(200);
    const otherGrad = await setup(makeViewer("graduate"), fixture)(get(`https://app.example.test/api/readiness?graduateId=${GRADUATE_B}`));
    expect(otherGrad.status).toBe(403);
    const unlinkedGrad = await setup(makeViewer("graduate", { graduateId: null }), fixture)(get("https://app.example.test/api/readiness"));
    expect(unlinkedGrad.status).toBe(403);
    expect((await json(unlinkedGrad)).error.code).toBe("GRADUATE_ROLE_REQUIRED");

    const employer = await setup(makeViewer("employer"), fixture)(get(`https://app.example.test/api/readiness?graduateId=${GRADUATE_A}`));
    expect(employer.status).toBe(403);
    expect((await json(employer)).error.code).toBe("FORBIDDEN");

    const sameUni = await setup(makeViewer("university"), fixture)(get(`https://app.example.test/api/readiness?graduateId=${GRADUATE_B}`));
    expect(sameUni.status).toBe(200);
    const otherUni = await setup(makeViewer("university"), fixture)(get("https://app.example.test/api/readiness?graduateId=g-mei"));
    expect(otherUni.status).toBe(403);
    const uniNoParam = await setup(makeViewer("university"), fixture)(get("https://app.example.test/api/readiness"));
    expect(uniNoParam.status).toBe(400);

    const admin = makeViewer("admin");
    const adminAny = await setup(admin, fixture)(get("https://app.example.test/api/readiness?graduateId=g-mei"));
    expect(adminAny.status).toBe(200);
    expect(adminAny.status === 200 && (await json(adminAny)).graduateId).toBe("g-mei");
    const adminNoParam = await setup(admin, fixture)(get("https://app.example.test/api/readiness"));
    expect(adminNoParam.status).toBe(400);

    const ghost = await setup(admin, fixture)(get("https://app.example.test/api/readiness?graduateId=g-ghost"));
    expect(ghost.status).toBe(404);
    expect((await json(ghost)).error.code).toBe("NOT_FOUND");

    const unauth = await setup(null, fixture)(get("https://app.example.test/api/readiness"));
    expect(unauth.status).toBe(401);
  });
});

/* -------------------------------------------------------------------------- */

describe("GET /api/reports/csv handler", () => {
  function setup(viewer: Viewer | null, fixture = graduateDataFixture()) {
    const handler = createReportsCsvHandler({
      auth: new FakeAuthResolver(viewer),
      store: fixture.store,
      repo: fixture.repo,
      now: () => NOW,
    });
    return handler;
  }

  it("exports only the university's own graduates with formula-injection-safe CSV and download headers", async () => {
    const fixture = graduateDataFixture();
    const response = await setup(makeViewer("university"), fixture)(get("https://app.example.test/api/reports/csv"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="graduate360-u-utsm-2026-03-01.csv"');
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-report-rows")).toBe("2");

    const csv = await response.text();
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("GraduateID,Name,Programme,Faculty,CGPA,ProfileCompletion,VerifiedSkills,TechnicalSkills,EmploymentStatus");
    expect(lines).toHaveLength(3);
    // Sorted by name: the malicious name ("=HYPERLINK...") sorts before "Aisyah Rahman".
    expect(lines[1]).toContain(`"'=HYPERLINK(""http://evil.test"",""click"")"`);
    expect(lines[2]).toContain("Aisyah Rahman");
    expect(lines[2]).toContain(",90,2,python:2; sql:4,seeking");

    // Formula triggers never start a cell.
    expect(csv).not.toMatch(/(^|,)"?=HYPERLINK/);
    // Other university's graduate is excluded.
    expect(csv).not.toContain("Mei Ling");
    expect(csv).not.toContain("g-mei");
    // Pending skills are excluded.
    expect(csv).not.toContain("excel");
  });

  it("forbids universities from exporting another university by query parameter", async () => {
    const response = await setup(makeViewer("university"))(get("https://app.example.test/api/reports/csv?universityId=u-um"));
    expect(response.status).toBe(403);
    expect((await json(response)).error.code).toBe("FORBIDDEN");
  });

  it("lets administrators export a named university and requires the parameter", async () => {
    const admin = makeViewer("admin");
    const named = await setup(admin)(get("https://app.example.test/api/reports/csv?universityId=u-um"));
    expect(named.status).toBe(200);
    expect(named.headers.get("content-disposition")).toBe('attachment; filename="graduate360-u-um-2026-03-01.csv"');
    const csv = await named.text();
    expect(csv).toContain("Mei Ling");
    expect(csv).not.toContain("Aisyah Rahman");

    const missing = await setup(admin)(get("https://app.example.test/api/reports/csv"));
    expect(missing.status).toBe(400);
    expect((await json(missing)).error.code).toBe("INVALID_REQUEST");

    const empty = await setup(admin)(get("https://app.example.test/api/reports/csv?universityId=u-empty"));
    expect(empty.status).toBe(404);
    expect((await json(empty)).error.code).toBe("NOT_FOUND");
  });

  it("denies unauthenticated, graduate and employer callers", async () => {
    const unauth = await setup(null)(get("https://app.example.test/api/reports/csv"));
    expect(unauth.status).toBe(401);
    expect((await json(unauth)).error.code).toBe("UNAUTHENTICATED");

    for (const viewer of [makeViewer("graduate"), makeViewer("employer")]) {
      const res = await setup(viewer)(get("https://app.example.test/api/reports/csv"));
      expect(res.status).toBe(403);
      expect((await json(res)).error.code).toBe("UNIVERSITY_ROLE_REQUIRED");
    }

    const unlinked = await setup(makeViewer("university", { universityId: null }))(get("https://app.example.test/api/reports/csv"));
    expect(unlinked.status).toBe(403);
    expect((await json(unlinked)).error.code).toBe("UNIVERSITY_ROLE_REQUIRED");
  });
});

/* -------------------------------------------------------------------------- */
/* Keep imports used for documentation/regression of fixture helpers           */
/* -------------------------------------------------------------------------- */

it("fixture helpers remain importable", () => {
  expect(artifactHash("g", "sql", "abc")).toHaveLength(64);
  expect(makeCommits().length).toBe(3);
});
