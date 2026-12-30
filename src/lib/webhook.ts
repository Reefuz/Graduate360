import crypto from "node:crypto";
import { z } from "zod";
import { SKILL_BY_ID } from "@/data/catalogue";
import { AppError, ERROR_CODES } from "@/lib/errors";
import type { VerifiedSkillRecord, VerificationStore } from "@/lib/verification-store";

/**
 * Third-party verification webhook (new add-on).
 *
 * Gemini's plan listed POST /api/verify/webhook/third-party but never wrote it.
 * This module verifies signed skill attestations from authorised issuers
 * (universities, employers, assessment platforms) and records them through the
 * store's atomic RPC, which keeps the AI pathway intact (dual verification).
 *
 * Security controls:
 *  - per-issuer HMAC-SHA256 secret (never one shared global secret);
 *  - signature covers `${timestamp}.${rawBody}` (Stripe-style);
 *  - timestamp must be within tolerance (default 300s) -> blocks replay;
 *  - (issuer, eventId) primary key -> idempotent redelivery, no double writes;
 *  - timing-safe signature comparison;
 *  - body size cap + strict Zod validation + Graduate360 skill-id allowlist.
 */

export const WEBHOOK_HEADERS = {
  timestamp: "x-graduate360-timestamp",
  signature: "x-graduate360-signature",
} as const;

export const WEBHOOK_DEFAULTS = {
  toleranceSeconds: 300,
  maxBodyBytes: 64 * 1024,
} as const;

export const ThirdPartyWebhookPayloadSchema = z.object({
  eventId: z.string().trim().min(1).max(128),
  issuer: z.string().trim().min(1).max(80),
  graduateId: z.string().trim().min(1).max(80),
  skillId: z.string().trim().min(1).max(60),
  level: z.number().int().min(1).max(5),
  externalRef: z.string().trim().max(200).nullish().transform((value) => value ?? null),
  issuedAt: z.string().trim().min(1).max(60),
});

export type ThirdPartyWebhookPayload = z.infer<typeof ThirdPartyWebhookPayloadSchema>;

export interface WebhookConfig {
  /** issuer id -> shared HMAC secret */
  secrets: Record<string, string>;
  toleranceSeconds?: number;
  maxBodyBytes?: number;
}

export interface WebhookResult {
  status: "applied" | "duplicate";
  issuer: string;
  verification: VerifiedSkillRecord | null;
}

export const MIN_WEBHOOK_SECRET_LENGTH = 16;

/**
 * Parse `THIRD_PARTY_WEBHOOK_SECRETS` (JSON object mapping issuer id to shared
 * HMAC secret). Throws 503 BACKEND_NOT_CONFIGURED when absent or malformed so
 * the webhook fails closed rather than accepting unsigned deliveries.
 */
export function parseWebhookSecrets(raw: string | undefined): Record<string, string> {
  if (!raw || !raw.trim()) {
    throw new AppError(
      ERROR_CODES.BACKEND_NOT_CONFIGURED,
      "Third-party webhook is not configured. Set THIRD_PARTY_WEBHOOK_SECRETS.",
      503
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError(
      ERROR_CODES.BACKEND_NOT_CONFIGURED,
      "THIRD_PARTY_WEBHOOK_SECRETS must be a JSON object mapping issuer ids to secrets.",
      503
    );
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AppError(
      ERROR_CODES.BACKEND_NOT_CONFIGURED,
      "THIRD_PARTY_WEBHOOK_SECRETS must be a JSON object mapping issuer ids to secrets.",
      503
    );
  }
  // Null prototype so issuer ids like "__proto__" can never pollute the map.
  const secrets: Record<string, string> = Object.create(null);
  for (const [issuer, secret] of Object.entries(parsed as Record<string, unknown>)) {
    const cleanIssuer = issuer.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(cleanIssuer)) {
      throw new AppError(
        ERROR_CODES.BACKEND_NOT_CONFIGURED,
        `Webhook issuer id "${cleanIssuer || "(blank)"}" is invalid (use letters, digits, dot, dash or underscore).`,
        503
      );
    }
    if (typeof secret !== "string" || secret.length < MIN_WEBHOOK_SECRET_LENGTH) {
      throw new AppError(
        ERROR_CODES.BACKEND_NOT_CONFIGURED,
        `Webhook secret for issuer "${cleanIssuer}" must be a string of at least ${MIN_WEBHOOK_SECRET_LENGTH} characters.`,
        503
      );
    }
    secrets[cleanIssuer] = secret;
  }
  if (Object.keys(secrets).length === 0) {
    throw new AppError(ERROR_CODES.BACKEND_NOT_CONFIGURED, "No third-party webhook issuers are configured.", 503);
  }
  return secrets;
}

export function signWebhookPayload(secret: string, timestamp: string | number, rawBody: string): string {
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `sha256=${digest}`;
}

function timingSafeEqualHex(expectedHex: string, providedHex: string): boolean {
  if (!/^[a-f0-9]+$/i.test(expectedHex) || !/^[a-f0-9]+$/i.test(providedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const provided = Buffer.from(providedHex, "hex");
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}

function parseSignatureHeader(header: string | null): string | null {
  if (!header) return null;
  const match = header.trim().match(/^sha256=([a-f0-9]{64})$/i);
  return match?.[1] ?? null;
}

export function verifyWebhookSignature(args: {
  secret: string;
  rawBody: string;
  timestampHeader: string | null;
  signatureHeader: string | null;
  nowMs: number;
  toleranceSeconds: number;
}): void {
  const timestamp = args.timestampHeader?.trim() ?? "";
  if (!/^\d{1,12}$/.test(timestamp)) {
    throw new AppError(ERROR_CODES.INVALID_SIGNATURE, "Missing or malformed webhook timestamp.", 401);
  }
  const timestampSeconds = Number(timestamp);
  const nowSeconds = Math.floor(args.nowMs / 1000);
  if (Math.abs(nowSeconds - timestampSeconds) > args.toleranceSeconds) {
    throw new AppError(
      ERROR_CODES.STALE_TIMESTAMP,
      `Webhook timestamp is outside the ${args.toleranceSeconds}s tolerance window.`,
      401
    );
  }

  const providedHex = parseSignatureHeader(args.signatureHeader);
  if (!providedHex) {
    throw new AppError(ERROR_CODES.INVALID_SIGNATURE, "Missing or malformed webhook signature.", 401);
  }
  const expected = crypto
    .createHmac("sha256", args.secret)
    .update(`${timestamp}.${args.rawBody}`)
    .digest("hex");
  if (!timingSafeEqualHex(expected, providedHex)) {
    throw new AppError(ERROR_CODES.INVALID_SIGNATURE, "Webhook signature verification failed.", 401);
  }
}

export async function processThirdPartyWebhook(
  rawBody: string,
  headers: Headers,
  store: VerificationStore,
  config: WebhookConfig,
  now: () => Date = () => new Date()
): Promise<WebhookResult> {
  const maxBodyBytes = config.maxBodyBytes ?? WEBHOOK_DEFAULTS.maxBodyBytes;
  if (Buffer.byteLength(rawBody, "utf8") > maxBodyBytes) {
    throw new AppError(ERROR_CODES.PAYLOAD_TOO_LARGE, `Webhook body exceeds ${maxBodyBytes} bytes.`, 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "Webhook body must be valid JSON.", 400);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "Webhook body must be a JSON object.", 400);
  }

  // Identify the issuer first so we can pick the right secret before trusting
  // anything else in the body. An unknown issuer gets the same 401 shape.
  const rawIssuer = (parsed as Record<string, unknown>).issuer;
  const issuer = typeof rawIssuer === "string" ? rawIssuer.trim() : "";
  // Own-property check prevents "__proto__"/"constructor" prototype lookups.
  const secret = issuer && Object.hasOwn(config.secrets, issuer) ? config.secrets[issuer] : undefined;
  if (typeof secret !== "string" || secret.length === 0) {
    throw new AppError(ERROR_CODES.UNKNOWN_ISSUER, "Unknown third-party issuer.", 401);
  }

  verifyWebhookSignature({
    secret,
    rawBody,
    timestampHeader: headers.get(WEBHOOK_HEADERS.timestamp),
    signatureHeader: headers.get(WEBHOOK_HEADERS.signature),
    nowMs: now().getTime(),
    toleranceSeconds: config.toleranceSeconds ?? WEBHOOK_DEFAULTS.toleranceSeconds,
  });

  const validated = ThirdPartyWebhookPayloadSchema.safeParse(parsed);
  if (!validated.success) {
    const issue = validated.error.issues[0];
    throw new AppError(
      ERROR_CODES.INVALID_REQUEST,
      `Invalid webhook payload (${issue?.path.join(".") || "root"}: ${issue?.message || "schema error"}).`,
      400
    );
  }
  const payload = validated.data;

  if (!Object.hasOwn(SKILL_BY_ID, payload.skillId)) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, `Unknown Graduate360 skill id "${payload.skillId}".`, 400);
  }
  const issuedAtDate = new Date(payload.issuedAt);
  if (Number.isNaN(issuedAtDate.getTime())) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "issuedAt must be a valid ISO-8601 timestamp.", 400);
  }

  const result = await store.recordThirdPartyVerification({
    issuer: payload.issuer,
    eventId: payload.eventId,
    graduateId: payload.graduateId,
    skillId: payload.skillId,
    level: payload.level,
    externalRef: payload.externalRef,
    issuedAt: issuedAtDate.toISOString(),
    payload: payload as unknown as Record<string, unknown>,
  });

  return {
    status: result.duplicate ? "duplicate" : "applied",
    issuer: payload.issuer,
    verification: result.verification,
  };
}
