import { NextResponse } from "next/server";
import { AppError, ERROR_CODES, isAppError } from "@/lib/errors";

/**
 * Shared HTTP helpers for the curated API routes.
 *
 * Every error leaves the server in one shape:
 *   { "error": { "code": "...", "message": "...", "details"?: {...} } }
 * Unexpected (non-AppError) exceptions are logged server-side and returned as a
 * generic 500 INTERNAL_ERROR so database/provider internals never leak.
 */

export const JSON_LIMITS = {
  verifyArtifact: 16 * 1024,
  webhook: 64 * 1024,
} as const;

export function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

export function errorResponse(error: unknown): NextResponse {
  if (isAppError(error)) {
    return jsonResponse(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      error.status
    );
  }

  console.error("[api] unhandled error", error);
  return jsonResponse(
    {
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: "An unexpected server error occurred.",
      },
    },
    500
  );
}

export async function readBodyText(req: Request, maxBytes: number): Promise<string> {
  const declared = Number.parseInt(req.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new AppError(ERROR_CODES.PAYLOAD_TOO_LARGE, `Request body exceeds ${maxBytes} bytes.`, 413);
  }

  let text: string;
  try {
    text = await req.text();
  } catch {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "Could not read the request body.", 400);
  }

  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    throw new AppError(ERROR_CODES.PAYLOAD_TOO_LARGE, `Request body exceeds ${maxBytes} bytes.`, 413);
  }
  return text;
}

export async function readJsonBody(req: Request, maxBytes: number): Promise<unknown> {
  const text = await readBodyText(req, maxBytes);
  if (!text.trim()) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "Request body must be a JSON object.", 400);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "Request body must be valid JSON.", 400);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "Request body must be a JSON object.", 400);
  }
  return parsed;
}
