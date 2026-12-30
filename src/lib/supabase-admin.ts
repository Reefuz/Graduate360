import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError, ERROR_CODES } from "@/lib/errors";

/**
 * Server-only Supabase service-role client (curated from Gemini's draft).
 *
 * Why this changed:
 *  - Gemini's version created the client at module import time. If
 *    NEXT_PUBLIC_SUPABASE_URL is missing (CI, `next build`, unit tests), the
 *    import throws before any route can handle it.
 *  - The client is now created lazily on first use and fails with an explicit
 *    503 BACKEND_NOT_CONFIGURED AppError instead.
 *  - This module must only ever be imported by server-side code. The service
 *    role key bypasses Row-Level Security, so it must never reach the browser.
 */
let cached: { url: string; key: string; client: SupabaseClient } | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!url || !key) {
    throw new AppError(
      ERROR_CODES.BACKEND_NOT_CONFIGURED,
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.",
      503
    );
  }

  if (!cached || cached.url !== url || cached.key !== key) {
    cached = {
      url,
      key,
      client: createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
    };
  }

  return cached.client;
}
