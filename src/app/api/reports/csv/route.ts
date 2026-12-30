import { errorResponse } from "@/lib/http";
import { createReportsCsvHandler } from "@/lib/http-handlers";
import { SupabaseGraduateDataRepository } from "@/lib/server-graduate";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { SupabaseAuthResolver } from "@/lib/verification-auth";
import { SupabaseVerificationStore } from "@/lib/verification-store";

/**
 * GET /api/reports/csv[?universityId=...]
 *
 * University-scoped CSV report generated server-side with spreadsheet
 * formula-injection protection. University accounts export only their own
 * graduates; administrators must name the university explicitly.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const client = getSupabaseAdmin();
    const handler = createReportsCsvHandler({
      auth: new SupabaseAuthResolver(client),
      store: new SupabaseVerificationStore(client),
      repo: new SupabaseGraduateDataRepository(client),
    });
    return await handler(req);
  } catch (error) {
    return errorResponse(error);
  }
}
