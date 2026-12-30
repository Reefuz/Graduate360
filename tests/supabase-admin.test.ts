import { afterEach, describe, expect, it } from "vitest";
import { isAppError } from "@/lib/errors";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const ENV_KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const;
const ORIGINAL_ENV = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]])) as Record<
  (typeof ENV_KEYS)[number],
  string | undefined
>;

function setEnv(values: Partial<Record<(typeof ENV_KEYS)[number], string>>) {
  for (const key of ENV_KEYS) {
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
}

afterEach(() => {
  setEnv(ORIGINAL_ENV);
});

describe("getSupabaseAdmin (lazy, fail-closed service-role client)", () => {
  it("throws a typed 503 instead of crashing at module import when configuration is missing", () => {
    setEnv({});
    for (const promise of [() => getSupabaseAdmin()]) {
      let thrown: unknown;
      try {
        promise();
      } catch (error) {
        thrown = error;
      }
      expect(isAppError(thrown)).toBe(true);
      if (isAppError(thrown)) {
        expect(thrown.code).toBe("BACKEND_NOT_CONFIGURED");
        expect(thrown.status).toBe(503);
        expect(thrown.message).toContain("NEXT_PUBLIC_SUPABASE_URL");
        expect(thrown.message).toContain("SUPABASE_SERVICE_ROLE_KEY");
      }
    }
  });

  it("requires both a URL and a service-role key", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://demo-project.supabase.co" });
    expect(() => getSupabaseAdmin()).toThrow(/Supabase is not configured/);
    setEnv({ SUPABASE_SERVICE_ROLE_KEY: "service-role-key" });
    expect(() => getSupabaseAdmin()).toThrow(/Supabase is not configured/);
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://demo-project.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "   " });
    expect(() => getSupabaseAdmin()).toThrow(/Supabase is not configured/);
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "   ", SUPABASE_SERVICE_ROLE_KEY: "service-role-key" });
    expect(() => getSupabaseAdmin()).toThrow(/Supabase is not configured/);
  });

  it("creates the client lazily, caches per URL+key and rebuilds when either changes", () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://first.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key-1",
    });
    const first = getSupabaseAdmin();
    expect(first).toBe(getSupabaseAdmin());
    expect(typeof first.from).toBe("function");
    expect(typeof first.rpc).toBe("function");
    expect(typeof first.auth.getUser).toBe("function");

    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://first.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key-2",
    });
    const rotatedKey = getSupabaseAdmin();
    expect(rotatedKey).not.toBe(first);

    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://first.supabase.co",
      SUPABASE_URL: "https://override.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key-2",
    });
    const serverUrl = getSupabaseAdmin();
    expect(serverUrl).not.toBe(rotatedKey);

    // Returning to a previous URL+key still produces a fresh client (only the
    // most recently used configuration is cached).
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://first.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key-1",
    });
    expect(getSupabaseAdmin()).not.toBe(first);
    expect(getSupabaseAdmin()).toBe(getSupabaseAdmin());
  });
});
