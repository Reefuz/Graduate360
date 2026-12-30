import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError, ERROR_CODES } from "@/lib/errors";

/**
 * Server-side identity resolution (curated add-on).
 *
 * Gemini's route accepted `graduateId` and `verifiedEmail` in the request body.
 * Anyone could therefore submit a friend's verified email/repo or audit on
 * another graduate's behalf. The curated route never trusts identity from the
 * body: it validates the Supabase access token and loads the role/subject from
 * the server-controlled `profiles` table.
 */

export type AppRole = "graduate" | "university" | "employer" | "admin";

export interface Viewer {
  userId: string;
  role: AppRole;
  graduateId: string | null;
  universityId: string | null;
  employerId: string | null;
  email: string;
}

export interface AuthResolver {
  /** Returns the authenticated viewer, or null when the request has no valid session. */
  resolve(req: Request): Promise<Viewer | null>;
}

const ROLES: AppRole[] = ["graduate", "university", "employer", "admin"];

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") ?? req.headers.get("Authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token ? token : null;
}

export class SupabaseAuthResolver implements AuthResolver {
  constructor(private readonly client: SupabaseClient) {}

  async resolve(req: Request): Promise<Viewer | null> {
    const token = extractBearerToken(req);
    if (!token) return null;

    const { data, error } = await this.client.auth.getUser(token);
    if (error || !data?.user) return null;
    const user = data.user;

    const { data: profile, error: profileError } = await this.client
      .from("profiles")
      .select("role, graduate_id, university_id, employer_id, verified_email")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("[verification-auth] profile lookup failed", profileError.code, profileError.message);
      throw new AppError(ERROR_CODES.INTERNAL_ERROR, "Could not load the user profile.", 500);
    }
    if (!profile) return null;

    const role = profile.role as AppRole;
    if (!ROLES.includes(role)) return null;

    const verifiedEmail = typeof profile.verified_email === "string" ? profile.verified_email.trim() : "";
    const email = (verifiedEmail || user.email || "").trim().toLowerCase();

    return {
      userId: user.id,
      role,
      graduateId: (profile.graduate_id as string | null) ?? null,
      universityId: (profile.university_id as string | null) ?? null,
      employerId: (profile.employer_id as string | null) ?? null,
      email,
    };
  }
}
