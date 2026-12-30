import { errorResponse } from "@/lib/http";
import { createThirdPartyWebhookHandler } from "@/lib/http-handlers";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { SupabaseVerificationStore } from "@/lib/verification-store";
import { parseWebhookSecrets } from "@/lib/webhook";

/**
 * POST /api/verify/webhook/third-party
 *
 * Signed third-party skill endorsements (universities, employers, assessment
 * platforms). Headers:
 *   x-graduate360-timestamp : unix seconds
 *   x-graduate360-signature : "sha256=" + HMAC-SHA256(secret, `${timestamp}.${rawBody}`)
 *
 * Secrets come from THIRD_PARTY_WEBHOOK_SECRETS as a JSON map of issuer -> secret.
 * The endpoint fails closed (503) when no secrets are configured.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const secrets = parseWebhookSecrets(process.env.THIRD_PARTY_WEBHOOK_SECRETS);
    const client = getSupabaseAdmin();
    const handler = createThirdPartyWebhookHandler({
      store: new SupabaseVerificationStore(client),
      config: { secrets },
    });
    return await handler(req);
  } catch (error) {
    return errorResponse(error);
  }
}
