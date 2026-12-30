import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { isAppError } from "@/lib/errors";
import { extractBearerToken, SupabaseAuthResolver, type AppRole } from "@/lib/verification-auth";

function makeClient(options: {
  user?: { id: string; email?: string | null } | null;
  getUserError?: { message: string } | null;
  profile?: {
    role: string;
    graduate_id: string | null;
    university_id: string | null;
    employer_id: string | null;
    verified_email: string | null;
  } | null;
  profileError?: { code?: string; message: string } | null;
}) {
  const calls: Array<{ table?: string; select?: string; eq?: [string, unknown]; token?: string }> = [];
  const record: { table?: string; select?: string; eq?: [string, unknown]; token?: string } = {};
  const builder = {
    select(columns: string) {
      record.select = columns;
      return builder;
    },
    eq(column: string, value: unknown) {
      record.eq = [column, value];
      return builder;
    },
    async maybeSingle() {
      calls.push({ ...record });
      return { data: options.profile ?? null, error: options.profileError ?? null };
    },
  };
  const client = {
    auth: {
      async getUser(token: string) {
        record.token = token;
        calls.push({ ...record });
        if (options.getUserError) return { data: { user: null }, error: options.getUserError };
        return { data: { user: options.user ?? null }, error: null };
      },
    },
    from(table: string) {
      record.table = table;
      return builder;
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

function requestWithAuth(value?: string) {
  return new Request("https://app.example.test/api/verified-skills", {
    headers: value === undefined ? {} : { authorization: value },
  });
}

const PROFILE = {
  role: "graduate",
  graduate_id: "g-aisyah",
  university_id: null,
  employer_id: null,
  verified_email: "Aisyah@Student.Example.EDU ",
};

describe("extractBearerToken", () => {
  it("extracts only Bearer credentials", () => {
    expect(extractBearerToken(requestWithAuth("Bearer abc.def.ghi"))).toBe("abc.def.ghi");
    expect(extractBearerToken(requestWithAuth("bearer   token-123  "))).toBe("token-123");
    expect(extractBearerToken(requestWithAuth("BEARER x"))).toBe("x");
    expect(extractBearerToken(requestWithAuth("Basic dXNlcjpwYXNz"))).toBeNull();
    expect(extractBearerToken(requestWithAuth("Bearer"))).toBeNull();
    expect(extractBearerToken(requestWithAuth("Bearer    "))).toBeNull();
    expect(extractBearerToken(requestWithAuth())).toBeNull();
  });
});

describe("SupabaseAuthResolver", () => {
  it("returns null without calling Supabase when there is no Bearer token", async () => {
    const { client, calls } = makeClient({ user: { id: "user-1" }, profile: PROFILE });
    const resolver = new SupabaseAuthResolver(client);
    expect(await resolver.resolve(requestWithAuth())).toBeNull();
    expect(await resolver.resolve(requestWithAuth("Basic abc"))).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it("resolves identity from the access token + server-side profiles row, never from request body/query", async () => {
    const { client, calls } = makeClient({ user: { id: "user-1", email: "auth@example.test" }, profile: PROFILE });
    const resolver = new SupabaseAuthResolver(client);
    const viewer = await resolver.resolve(requestWithAuth("Bearer access-token-123"));
    expect(viewer).toEqual({
      userId: "user-1",
      role: "graduate",
      graduateId: "g-aisyah",
      universityId: null,
      employerId: null,
      email: "aisyah@student.example.edu",
    });
    expect(calls[0]).toMatchObject({ token: "access-token-123" });
    expect(calls[1]).toMatchObject({
      table: "profiles",
      select: "role, graduate_id, university_id, employer_id, verified_email",
      eq: ["id", "user-1"],
    });
  });

  it.each<AppRole>(["graduate", "university", "employer", "admin"])("accepts the %s role", async (role) => {
    const profile = {
      role,
      graduate_id: role === "graduate" ? "g-1" : null,
      university_id: role === "university" ? "u-1" : null,
      employer_id: role === "employer" ? "e-1" : null,
      verified_email: "user@example.test",
    };
    const { client } = makeClient({ user: { id: "user-1" }, profile });
    const viewer = await new SupabaseAuthResolver(client).resolve(requestWithAuth("Bearer token"));
    expect(viewer?.role).toBe(role);
  });

  it("falls back to the auth user's email and normalises it", async () => {
    const { client } = makeClient({
      user: { id: "user-1", email: "  Fallback@Example.TEST " },
      profile: { ...PROFILE, verified_email: "" },
    });
    const viewer = await new SupabaseAuthResolver(client).resolve(requestWithAuth("Bearer token"));
    expect(viewer?.email).toBe("fallback@example.test");

    const { client: blankBoth } = makeClient({
      user: { id: "user-1", email: null },
      profile: { ...PROFILE, verified_email: null },
    });
    const blankViewer = await new SupabaseAuthResolver(blankBoth).resolve(requestWithAuth("Bearer token"));
    expect(blankViewer?.email).toBe("");
  });

  it("returns null for invalid/expired tokens, missing profiles and unknown roles", async () => {
    const invalid = makeClient({ getUserError: { message: "invalid JWT" } });
    expect(await new SupabaseAuthResolver(invalid.client).resolve(requestWithAuth("Bearer bad"))).toBeNull();

    const noUser = makeClient({ user: null });
    expect(await new SupabaseAuthResolver(noUser.client).resolve(requestWithAuth("Bearer token"))).toBeNull();

    const noProfile = makeClient({ user: { id: "user-1" }, profile: null });
    expect(await new SupabaseAuthResolver(noProfile.client).resolve(requestWithAuth("Bearer token"))).toBeNull();

    const badRole = makeClient({ user: { id: "user-1" }, profile: { ...PROFILE, role: "superadmin" } });
    expect(await new SupabaseAuthResolver(badRole.client).resolve(requestWithAuth("Bearer token"))).toBeNull();
  });

  it("maps a profile database error to a typed 500 without leaking database details", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { client } = makeClient({
        user: { id: "user-1" },
        profileError: { code: "57014", message: "canceling statement due to statement timeout" },
      });
      try {
        await new SupabaseAuthResolver(client).resolve(requestWithAuth("Bearer token"));
        throw new Error("expected failure");
      } catch (error) {
        expect(isAppError(error)).toBe(true);
        if (isAppError(error)) {
          expect(error.code).toBe("INTERNAL_ERROR");
          expect(error.status).toBe(500);
          expect(error.message).toBe("Could not load the user profile.");
          expect(error.message).not.toContain("timeout");
        }
      }
    } finally {
      errorSpy.mockRestore();
    }
  });
});
