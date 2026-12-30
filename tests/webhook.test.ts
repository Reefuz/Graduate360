import { describe, expect, it } from "vitest";
import { isAppError } from "@/lib/errors";
import {
  MIN_WEBHOOK_SECRET_LENGTH,
  parseWebhookSecrets,
  processThirdPartyWebhook,
  signWebhookPayload,
  verifyWebhookSignature,
  WEBHOOK_HEADERS,
  type WebhookConfig,
} from "@/lib/webhook";
import { GRADUATE_A, GRADUATE_B, InMemoryVerificationStore, makeVerifiedRecord } from "./helpers/fixtures";

const NOW = new Date("2026-03-01T10:00:00.000Z");
const NOW_SECONDS = Math.floor(NOW.getTime() / 1000);
const SECRET = "talent-bank-webhook-secret-0001";
const OTHER_SECRET = "utm-careers-webhook-secret-0002";

const config: WebhookConfig = {
  secrets: { "talent-bank": SECRET, "utm-careers": OTHER_SECRET },
};

function basePayload(overrides: Record<string, unknown> = {}) {
  return {
    eventId: "evt-001",
    issuer: "talent-bank",
    graduateId: GRADUATE_A,
    skillId: "excel",
    level: 4,
    externalRef: "TB-2026-001",
    issuedAt: "2026-02-20T00:00:00.000Z",
    ...overrides,
  };
}

function buildRequest(opts: {
  payload?: unknown;
  rawBody?: string;
  timestamp?: string | null;
  signature?: string | null;
  signSecret?: string;
  signTimestamp?: string;
  signBody?: string;
  extraHeaders?: Record<string, string>;
} = {}): Request {
  const rawBody = opts.rawBody ?? JSON.stringify(opts.payload ?? basePayload());
  const timestamp = opts.timestamp === undefined ? String(NOW_SECONDS) : opts.timestamp;
  const signature =
    opts.signature === undefined
      ? signWebhookPayload(opts.signSecret ?? SECRET, opts.signTimestamp ?? timestamp ?? "", opts.signBody ?? rawBody)
      : opts.signature;
  const headers: Record<string, string> = { "content-type": "application/json", ...opts.extraHeaders };
  if (timestamp !== null) headers[WEBHOOK_HEADERS.timestamp] = timestamp;
  if (signature !== null) headers[WEBHOOK_HEADERS.signature] = signature;
  return new Request("https://app.example.test/api/verify/webhook/third-party", {
    method: "POST",
    headers,
    body: rawBody,
  });
}

async function expectAppError(promise: Promise<unknown>, code: string, status: number) {
  try {
    await promise;
    throw new Error(`expected AppError ${code}`);
  } catch (error) {
    expect(isAppError(error), `expected AppError ${code}, got ${String(error)}`).toBe(true);
    if (isAppError(error)) {
      expect(error.code).toBe(code);
      expect(error.status).toBe(status);
      return error;
    }
  }
}

describe("signWebhookPayload", () => {
  it("produces a deterministic sha256= signature bound to timestamp and body", () => {
    const a = signWebhookPayload(SECRET, 1000, '{"a":1}');
    const b = signWebhookPayload(SECRET, 1000, '{"a":1}');
    expect(a).toBe(b);
    expect(a).toMatch(/^sha256=[a-f0-9]{64}$/);
    expect(signWebhookPayload(SECRET, 1001, '{"a":1}')).not.toBe(a);
    expect(signWebhookPayload(SECRET, 1000, '{"a":2}')).not.toBe(a);
    expect(signWebhookPayload(OTHER_SECRET, 1000, '{"a":1}')).not.toBe(a);
  });

  it("verifies through the low-level helper and rejects malformed inputs", () => {
    const rawBody = '{"hello":"world"}';
    const timestamp = String(NOW_SECONDS);
    const signature = signWebhookPayload(SECRET, timestamp, rawBody);
    expect(() =>
      verifyWebhookSignature({ secret: SECRET, rawBody, timestampHeader: timestamp, signatureHeader: signature, nowMs: NOW.getTime(), toleranceSeconds: 300 })
    ).not.toThrow();

    for (const [timestampHeader, signatureHeader, code] of [
      [null, signature, "INVALID_SIGNATURE"],
      [timestamp, null, "INVALID_SIGNATURE"],
      ["abc", signature, "INVALID_SIGNATURE"],
      ["", signature, "INVALID_SIGNATURE"],
      [timestamp, "deadbeef", "INVALID_SIGNATURE"],
      [timestamp, signature.replace("sha256=", ""), "INVALID_SIGNATURE"],
      [timestamp, signature + "00", "INVALID_SIGNATURE"],
      [timestamp, "sha256=" + "z".repeat(64), "INVALID_SIGNATURE"],
      [String(NOW_SECONDS - 301), signature, "STALE_TIMESTAMP"],
      [String(NOW_SECONDS + 301), signature, "STALE_TIMESTAMP"],
    ] as const) {
      let thrown: unknown;
      try {
        verifyWebhookSignature({
          secret: SECRET,
          rawBody,
          timestampHeader,
          signatureHeader,
          nowMs: NOW.getTime(),
          toleranceSeconds: 300,
        });
      } catch (error) {
        thrown = error;
      }
      expect(isAppError(thrown)).toBe(true);
      if (isAppError(thrown)) {
        expect(thrown.code).toBe(code);
        expect(thrown.status).toBe(401);
      }
    }
  });
});

describe("processThirdPartyWebhook", () => {
  it("applies a correctly signed endorsement for a Graduate360 skill", async () => {
    const store = new InMemoryVerificationStore();
    const result = await processThirdPartyWebhook(JSON.stringify(basePayload()), buildRequest().headers, store, config, () => NOW);

    expect(result.status).toBe("applied");
    expect(result.issuer).toBe("talent-bank");
    expect(result.verification).toMatchObject({
      graduateId: GRADUATE_A,
      skillId: "excel",
      thirdPartyLevel: 4,
      thirdPartyIssuer: "talent-bank",
      thirdPartyReference: "TB-2026-001",
      thirdPartyVerifiedAt: "2026-02-20T00:00:00.000Z",
      aiAuditLevel: null,
      verifiedLevel: 4,
      confidenceScore: 80,
      sourceType: "third_party",
      status: "attested",
    });
    expect(store.events.size).toBe(1);
  });

  it("is idempotent on redelivery of the same (issuer, eventId)", async () => {
    const store = new InMemoryVerificationStore();
    const raw = JSON.stringify(basePayload());
    const first = await processThirdPartyWebhook(raw, buildRequest().headers, store, config, () => NOW);
    const second = await processThirdPartyWebhook(raw, buildRequest().headers, store, config, () => NOW);
    expect(first.status).toBe("applied");
    expect(second.status).toBe("duplicate");
    expect(second.verification).toEqual(first.verification);
    expect(store.events.size).toBe(1);
    expect(await store.getVerifiedSkill(GRADUATE_B, "excel")).toBeNull();
  });

  it("returns the ORIGINAL event's verification when a duplicate event id is replayed with different subject fields", async () => {
    const store = new InMemoryVerificationStore();
    const first = await processThirdPartyWebhook(JSON.stringify(basePayload()), buildRequest().headers, store, config, () => NOW);

    const altered = basePayload({ graduateId: GRADUATE_B, skillId: "sql", level: 5 });
    const request = buildRequest({ payload: altered });
    const replay = await processThirdPartyWebhook(JSON.stringify(altered), request.headers, store, config, () => NOW);

    expect(replay.status).toBe("duplicate");
    expect(replay.verification?.graduateId).toBe(GRADUATE_A);
    expect(replay.verification?.skillId).toBe("excel");
    expect(replay.verification).toEqual(first.verification);
    expect(await store.getVerifiedSkill(GRADUATE_B, "sql")).toBeNull();
  });

  it("allows a second event from the same issuer to update its own pathway only", async () => {
    const store = new InMemoryVerificationStore();
    const raw1 = JSON.stringify(basePayload({ eventId: "evt-001", level: 3 }));
    await processThirdPartyWebhook(raw1, buildRequest({ rawBody: raw1 }).headers, store, config, () => NOW);

    const raw2 = JSON.stringify(basePayload({ eventId: "evt-002", level: 5, issuedAt: "2026-02-25T00:00:00.000Z" }));
    const second = await processThirdPartyWebhook(raw2, buildRequest({ rawBody: raw2 }).headers, store, config, () => NOW);
    expect(second.status).toBe("applied");
    expect(store.events.size).toBe(2);
    expect(second.verification).toMatchObject({ thirdPartyLevel: 5, verifiedLevel: 5, confidenceScore: 100 });
  });

  it("preserves an existing AI audit to create a dual_verified skill", async () => {
    const store = new InMemoryVerificationStore();
    store.skills.set(`${GRADUATE_A}::excel`, makeVerifiedRecord({ skillId: "excel", aiAudit: { level: 2, confidenceScore: 40 } }));

    const raw = JSON.stringify(basePayload({ level: 4 }));
    const result = await processThirdPartyWebhook(raw, buildRequest({ rawBody: raw }).headers, store, config, () => NOW);
    // third-party 4*20=80, AI 40 => (80+40)/2 + 10 = 70; level = max(4, 2) = 4
    expect(result.verification).toMatchObject({
      thirdPartyLevel: 4,
      aiAuditLevel: 2,
      aiConfidenceScore: 40,
      verifiedLevel: 4,
      confidenceScore: 70,
      sourceType: "dual_verified",
    });
  });

  it("rejects a tampered body even when the original signature/timestamp headers are reused", async () => {
    const store = new InMemoryVerificationStore();
    const original = JSON.stringify(basePayload({ level: 2 }));
    const tampered = JSON.stringify(basePayload({ level: 5 }));
    const request = buildRequest({ rawBody: tampered, signBody: original });
    await expectAppError(processThirdPartyWebhook(tampered, request.headers, store, config, () => NOW), "INVALID_SIGNATURE", 401);
    expect(store.events.size).toBe(0);
  });

  it("rejects the wrong issuer secret", async () => {
    const store = new InMemoryVerificationStore();
    const request = buildRequest({ signSecret: OTHER_SECRET });
    await expectAppError(
      processThirdPartyWebhook(JSON.stringify(basePayload()), request.headers, store, config, () => NOW),
      "INVALID_SIGNATURE",
      401
    );
  });

  it("rejects unknown issuers, including prototype-key names, before checking signatures", async () => {
    const store = new InMemoryVerificationStore();
    for (const issuer of ["unknown-issuer", "__proto__", "constructor", "toString", ""]) {
      const payload = basePayload({ issuer });
      const request = buildRequest({ payload });
      await expectAppError(
        processThirdPartyWebhook(JSON.stringify(payload), request.headers, store, config, () => NOW),
        "UNKNOWN_ISSUER",
        401
      );
    }
    // A config object with a polluted prototype must not authenticate "__proto__".
    const polluted = { secrets: Object.create({ inherited: SECRET }) as Record<string, string> };
    const payload = basePayload({ issuer: "inherited" });
    const request = buildRequest({ payload });
    await expectAppError(
      processThirdPartyWebhook(JSON.stringify(payload), request.headers, store, polluted, () => NOW),
      "UNKNOWN_ISSUER",
      401
    );
  });

  it("rejects stale or future timestamps and timestamps swapped after signing", async () => {
    const store = new InMemoryVerificationStore();
    const raw = JSON.stringify(basePayload());

    const stale = buildRequest({ rawBody: raw, timestamp: String(NOW_SECONDS - 301) });
    await expectAppError(processThirdPartyWebhook(raw, stale.headers, store, config, () => NOW), "STALE_TIMESTAMP", 401);

    const future = buildRequest({ rawBody: raw, timestamp: String(NOW_SECONDS + 400) });
    await expectAppError(processThirdPartyWebhook(raw, future.headers, store, config, () => NOW), "STALE_TIMESTAMP", 401);

    const swapped = buildRequest({
      rawBody: raw,
      timestamp: String(NOW_SECONDS),
      signTimestamp: String(NOW_SECONDS - 10),
    });
    await expectAppError(processThirdPartyWebhook(raw, swapped.headers, store, config, () => NOW), "INVALID_SIGNATURE", 401);

    // Exactly at the tolerance boundary is still accepted.
    const boundary = buildRequest({ rawBody: raw, timestamp: String(NOW_SECONDS - 300), signTimestamp: String(NOW_SECONDS - 300) });
    const accepted = await processThirdPartyWebhook(raw, boundary.headers, store, config, () => NOW);
    expect(accepted.status).toBe("applied");
  });

  it("supports a custom tolerance window", async () => {
    const store = new InMemoryVerificationStore();
    const raw = JSON.stringify(basePayload());
    const request = buildRequest({ rawBody: raw, timestamp: String(NOW_SECONDS - 61), signTimestamp: String(NOW_SECONDS - 61) });
    await expectAppError(
      processThirdPartyWebhook(raw, request.headers, store, { ...config, toleranceSeconds: 60 }, () => NOW),
      "STALE_TIMESTAMP",
      401
    );
  });

  it("validates the payload strictly after signature verification", async () => {
    const store = new InMemoryVerificationStore();
    const invalids: Array<Record<string, unknown>> = [
      basePayload({ level: 0 }),
      basePayload({ level: 6 }),
      basePayload({ level: 3.5 }),
      basePayload({ eventId: "" }),
      basePayload({ eventId: "x".repeat(200) }),
      basePayload({ skillId: "not-a-skill" }),
      basePayload({ skillId: "__proto__" }),
      basePayload({ issuedAt: "yesterday" }),
      basePayload({ graduateId: "" }),
    ];
    for (const payload of invalids) {
      const raw = JSON.stringify(payload);
      const request = buildRequest({ rawBody: raw });
      await expectAppError(processThirdPartyWebhook(raw, request.headers, store, config, () => NOW), "INVALID_REQUEST", 400);
    }
    expect(store.events.size).toBe(0);
  });

  it("checks the signature before reporting invalid payload content", async () => {
    const store = new InMemoryVerificationStore();
    const raw = JSON.stringify(basePayload({ level: 9 }));
    const request = buildRequest({ rawBody: raw, signature: "sha256=" + "0".repeat(64) });
    await expectAppError(processThirdPartyWebhook(raw, request.headers, store, config, () => NOW), "INVALID_SIGNATURE", 401);
  });

  it("returns 400 for malformed JSON and 401 when a JSON document has no usable issuer", async () => {
    const store = new InMemoryVerificationStore();
    const malformed = "{not-json";
    const request = buildRequest({ rawBody: malformed });
    await expectAppError(processThirdPartyWebhook(malformed, request.headers, store, config, () => NOW), "INVALID_REQUEST", 400);

    for (const raw of ["[]", '"hello"', "null"]) {
      const req = buildRequest({ rawBody: raw });
      await expectAppError(processThirdPartyWebhook(raw, req.headers, store, config, () => NOW), "INVALID_REQUEST", 400);
    }
  });

  it("rejects oversized webhook bodies with 413 before verifying", async () => {
    const store = new InMemoryVerificationStore();
    const raw = JSON.stringify(basePayload({ externalRef: "x".repeat(500) }));
    const request = buildRequest({ rawBody: raw });
    await expectAppError(
      processThirdPartyWebhook(raw, request.headers, store, { ...config, maxBodyBytes: 100 }, () => NOW),
      "PAYLOAD_TOO_LARGE",
      413
    );
  });

  it("normalises issuedAt to an ISO timestamp and strips unknown payload fields", async () => {
    const store = new InMemoryVerificationStore();
    const payload = basePayload({ issuedAt: "2026-02-20T08:00:00+08:00", injected: "ignored" });
    const raw = JSON.stringify(payload);
    const result = await processThirdPartyWebhook(raw, buildRequest({ rawBody: raw }).headers, store, config, () => NOW);
    expect(result.verification?.thirdPartyVerifiedAt).toBe("2026-02-20T00:00:00.000Z");
    const stored = [...store.events.values()][0];
    expect(stored.input.issuedAt).toBe("2026-02-20T00:00:00.000Z");
    expect("injected" in stored.input.payload).toBe(false);
  });
});

describe("parseWebhookSecrets", () => {
  it("parses a valid issuer -> secret map into a null-prototype object", () => {
    const secrets = parseWebhookSecrets(JSON.stringify({ "talent-bank": SECRET, "utm-careers": OTHER_SECRET }));
    expect(secrets["talent-bank"]).toBe(SECRET);
    expect(secrets["utm-careers"]).toBe(OTHER_SECRET);
    expect(Object.getPrototypeOf(secrets)).toBeNull();
  });

  it.each([
    ["missing", undefined],
    ["blank", "   "],
    ["invalid JSON", "{nope"],
    ["array", JSON.stringify([SECRET])],
    ["empty map", "{}"],
    ["short secret", JSON.stringify({ issuer: "too-short" })],
    ["non-string secret", JSON.stringify({ issuer: 12345678901234567890 })],
    ["empty issuer", JSON.stringify({ "": SECRET })],
    ["prototype issuer", '{"__proto__":"' + SECRET + '"}'],
    ["issuer with spaces", JSON.stringify({ "bad issuer": SECRET })],
  ])("fails closed with 503 for %s configuration", (_label, raw) => {
    let thrown: unknown;
    try {
      parseWebhookSecrets(raw);
    } catch (error) {
      thrown = error;
    }
    expect(isAppError(thrown)).toBe(true);
    if (isAppError(thrown)) {
      expect(thrown.code).toBe("BACKEND_NOT_CONFIGURED");
      expect(thrown.status).toBe(503);
    }
  });

  it("requires a reasonable minimum secret length", () => {
    expect(MIN_WEBHOOK_SECRET_LENGTH).toBeGreaterThanOrEqual(16);
    expect(() => parseWebhookSecrets(JSON.stringify({ issuer: "x".repeat(MIN_WEBHOOK_SECRET_LENGTH) }))).not.toThrow();
  });
});
