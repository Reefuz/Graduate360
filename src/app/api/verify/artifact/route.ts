import { errorResponse } from "@/lib/http";
import { createVerifyArtifactHandler } from "@/lib/http-handlers";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { SupabaseAuthResolver } from "@/lib/verification-auth";
import { SupabaseVerificationStore } from "@/lib/verification-store";

/**
 * POST /api/verify/artifact  ("Check Me")
 *
 * Server-only route: uses the Supabase service-role client for writes and the
 * Supabase Auth token in `Authorization: Bearer <access_token>` for identity.
 * Clients must never send graduateId or verifiedEmail in the body.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const client = getSupabaseAdmin();
    const handler = createVerifyArtifactHandler({
      auth: new SupabaseAuthResolver(client),
      store: new SupabaseVerificationStore(client),
      env: {
        NODE_ENV: process.env.NODE_ENV,
        GLM_API_URL: process.env.GLM_API_URL,
        GLM_API_KEY: process.env.GLM_API_KEY,
        GLM_MODEL: process.env.GLM_MODEL,
        NVIDIA_API_URL: process.env.NVIDIA_API_URL,
        NVIDIA_API_KEY: process.env.NVIDIA_API_KEY,
        NVIDIA_MODEL: process.env.NVIDIA_MODEL,
        NVIDIA_REASONING_EFFORT: process.env.NVIDIA_REASONING_EFFORT,
        AI_TIMEOUT_MS: process.env.AI_TIMEOUT_MS,
        DEMO_MODE: process.env.DEMO_MODE,
        ALLOW_DEMO_IN_PRODUCTION: process.env.ALLOW_DEMO_IN_PRODUCTION,
      },
      config: {
        ingest: { githubToken: process.env.GITHUB_TOKEN },
      },
    });
    return await handler(req);
  } catch (error) {
    return errorResponse(error);
  }
}
