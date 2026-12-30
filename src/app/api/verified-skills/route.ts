import { errorResponse } from "@/lib/http";
import { createVerifiedSkillsHandler } from "@/lib/http-handlers";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { SupabaseAuthResolver } from "@/lib/verification-auth";
import { SupabaseVerificationStore } from "@/lib/verification-store";

/**
 * GET /api/verified-skills
 *
 * Returns the signed-in graduate's own verified skills (both pathways and the
 * database-derived combined level). No query parameters: identity comes from
 * the bearer token, so one graduate can never enumerate another's records.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const client = getSupabaseAdmin();
    const handler = createVerifiedSkillsHandler({
      auth: new SupabaseAuthResolver(client),
      store: new SupabaseVerificationStore(client),
    });
    return await handler(req);
  } catch (error) {
    return errorResponse(error);
  }
}
