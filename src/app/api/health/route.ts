/**
 * GET /api/health
 *
 * Reports whether the verification backend is configured. Returns booleans only;
 * no URLs, keys or other environment values are ever included in the response.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  return Response.json(
    { status: "ok", verificationBackend: url && key ? "configured" : "not_configured" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
