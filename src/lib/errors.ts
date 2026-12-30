/**
 * Shared error type for the curated backend.
 *
 * Gemini's draft returned HTTP 400 for every failure (validation, provenance,
 * provider outage, database error). AppError carries an explicit code + status
 * so route handlers can return consistent `{ error: { code, message, details? } }`
 * responses without leaking internals.
 */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export const ERROR_CODES = {
  INVALID_REQUEST: "INVALID_REQUEST",
  INVALID_URL: "INVALID_URL",
  UNSUPPORTED_SKILL: "UNSUPPORTED_SKILL",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  GRADUATE_ROLE_REQUIRED: "GRADUATE_ROLE_REQUIRED",
  UNIVERSITY_ROLE_REQUIRED: "UNIVERSITY_ROLE_REQUIRED",
  PROVENANCE_FAILED: "PROVENANCE_FAILED",
  FORK_NOT_ALLOWED: "FORK_NOT_ALLOWED",
  REPO_NOT_AVAILABLE: "REPO_NOT_AVAILABLE",
  NO_READABLE_FILES: "NO_READABLE_FILES",
  GITHUB_UNAVAILABLE: "GITHUB_UNAVAILABLE",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  AI_AUDIT_FAILED: "AI_AUDIT_FAILED",
  BACKEND_NOT_CONFIGURED: "BACKEND_NOT_CONFIGURED",
  INVALID_SIGNATURE: "INVALID_SIGNATURE",
  STALE_TIMESTAMP: "STALE_TIMESTAMP",
  UNKNOWN_ISSUER: "UNKNOWN_ISSUER",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  UNKNOWN_SUBJECT: "UNKNOWN_SUBJECT",
  NOT_FOUND: "NOT_FOUND",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
