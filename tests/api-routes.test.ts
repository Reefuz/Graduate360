import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET as matchingGET } from "@/app/api/matching/route";
import { GET as readinessGET } from "@/app/api/readiness/route";
import { GET as reportsCsvGET } from "@/app/api/reports/csv/route";
import { GET as verifiedSkillsGET } from "@/app/api/verified-skills/route";
import { POST as verifyArtifactPOST } from "@/app/api/verify/artifact/route";
import { POST as thirdPartyWebhookPOST } from "@/app/api/verify/webhook/third-party/route";

/**
 * Smoke tests for the six production Next.js route handlers. They run with
 * Supabase configuration absent, proving that importing/loading a route never
 * throws at module scope and every endpoint fails closed with the uniform JSON
 * error shape (503 BACKEND_NOT_CONFIGURED) instead of an HTML stack trace.
 */

const ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "THIRD_PARTY_WEBHOOK_SECRETS",
] as const;
const ORIGINAL_ENV = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]])) as Record<
  (typeof ENV_KEYS)[number],
  string | undefined
>;

beforeEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = ORIGINAL_ENV[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

async function readError(response: Response) {
  return (await response.json()) as { error: { code: string; message: string; details?: unknown } };
}

describe("API route wiring (Next.js route handlers)", () => {
  it("exports GET handlers that fail closed with 503 JSON when Supabase is not configured", async () => {
    const responses = await Promise.all([
      matchingGET(new Request("https://app.example.test/api/matching?graduateId=g-aisyah")),
      readinessGET(new Request("https://app.example.test/api/readiness?graduateId=g-aisyah")),
      reportsCsvGET(new Request("https://app.example.test/api/reports/csv?universityId=u-utsm")),
      verifiedSkillsGET(new Request("https://app.example.test/api/verified-skills")),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(503);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      const body = await readError(response);
      expect(body.error.code).toBe("BACKEND_NOT_CONFIGURED");
      expect(body.error.message).toContain("Supabase is not configured");
    }
  });

  it("exports POST /api/verify/artifact and fails closed without touching the body or identity provider", async () => {
    const response = await verifyArtifactPOST(
      new Request("https://app.example.test/api/verify/artifact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not even json",
      })
    );
    expect(response.status).toBe(503);
    expect((await readError(response)).error.code).toBe("BACKEND_NOT_CONFIGURED");
  });

  it("exports POST /api/verify/webhook/third-party and fails closed when webhook secrets or Supabase are missing", async () => {
    const request = () =>
      new Request("https://app.example.test/api/verify/webhook/third-party", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-graduate360-timestamp": "1772359200",
          "x-graduate360-signature": "sha256=" + "0".repeat(64),
        },
        body: "{}",
      });

    const noSecrets = await thirdPartyWebhookPOST(request());
    expect(noSecrets.status).toBe(503);
    const noSecretsBody = await readError(noSecrets);
    expect(noSecretsBody.error.code).toBe("BACKEND_NOT_CONFIGURED");
    expect(noSecretsBody.error.message).toContain("THIRD_PARTY_WEBHOOK_SECRETS");

    process.env.THIRD_PARTY_WEBHOOK_SECRETS = "{broken-json";
    const badSecrets = await thirdPartyWebhookPOST(request());
    expect(badSecrets.status).toBe(503);
    expect((await readError(badSecrets)).error.code).toBe("BACKEND_NOT_CONFIGURED");

    process.env.THIRD_PARTY_WEBHOOK_SECRETS = JSON.stringify({ "talent-bank": "a-valid-secret-0001" });
    const noSupabase = await thirdPartyWebhookPOST(request());
    expect(noSupabase.status).toBe(503);
    const noSupabaseBody = await readError(noSupabase);
    expect(noSupabaseBody.error.code).toBe("BACKEND_NOT_CONFIGURED");
    expect(noSupabaseBody.error.message).toContain("Supabase is not configured");
  });

  it("does not return HTML error pages for malformed request URLs/methods handled by the handlers", async () => {
    const response = await matchingGET(new Request("https://app.example.test/api/matching"));
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await readError(response)).toHaveProperty("error.code", "BACKEND_NOT_CONFIGURED");
  });
});
