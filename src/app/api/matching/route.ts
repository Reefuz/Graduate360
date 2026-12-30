import { errorResponse } from "@/lib/http";
import { createMatchingHandler } from "@/lib/http-handlers";
import { SupabaseGraduateDataRepository } from "@/lib/server-graduate";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { SupabaseAuthResolver } from "@/lib/verification-auth";
import { SupabaseVerificationStore } from "@/lib/verification-store";

/**
 * GET /api/matching?graduateId=...
 *
 * Server-side job matching using the SAME deterministic formula as
 * src/lib/matching.ts, but the graduate's skills come ONLY from attested
 * verified_skills rows (zero self-ranking). Graduates default to themselves;
 * universities/admins must be in scope; employers may match discoverable,
 * active graduates.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const client = getSupabaseAdmin();
    const handler = createMatchingHandler({
      auth: new SupabaseAuthResolver(client),
      store: new SupabaseVerificationStore(client),
      repo: new SupabaseGraduateDataRepository(client),
    });
    return await handler(req);
  } catch (error) {
    return errorResponse(error);
  }
}
