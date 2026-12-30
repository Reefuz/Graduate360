import { errorResponse } from "@/lib/http";
import { createReadinessHandler } from "@/lib/http-handlers";
import { SupabaseGraduateDataRepository } from "@/lib/server-graduate";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { SupabaseAuthResolver } from "@/lib/verification-auth";
import { SupabaseVerificationStore } from "@/lib/verification-store";

/**
 * GET /api/readiness?graduateId=...
 *
 * Server-side Graduate Readiness Score using the SAME formula as
 * src/lib/readiness.ts, but skills are restricted to attested verified_skills
 * and the "6+ skills" profile-completion check counts verified skills only.
 * Accessible to the graduate, their university, and admins (not employers).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const client = getSupabaseAdmin();
    const handler = createReadinessHandler({
      auth: new SupabaseAuthResolver(client),
      store: new SupabaseVerificationStore(client),
      repo: new SupabaseGraduateDataRepository(client),
    });
    return await handler(req);
  } catch (error) {
    return errorResponse(error);
  }
}
