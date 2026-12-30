import { AppError, ERROR_CODES } from "@/lib/errors";
import type { SkillRubric } from "@/lib/rubrics";
import { AuditChecklistSchema, type AuditChecklist } from "@/lib/scoring";

/**
 * Step 3 - AI audit router (curated from Gemini's src/lib/ai-router.ts).
 *
 * Primary: GLM 5.3 (OpenAI-compatible chat completions, temperature 0).
 * Backup : NVIDIA Nemotron 3 Ultra via NIM (reasoning_effort medium).
 *
 * Curation changes:
 *  - Robust JSON extraction when a provider wraps JSON in code fences or text.
 *  - Clear per-model attempt diagnostics and a typed 502 AI_AUDIT_FAILED error
 *    when both providers fail (Gemini let the backup error bubble up raw).
 *  - Configurable timeout / model names; injectable fetch + clock for tests.
 *  - DEMO_MODE is shaped from the real rubric (never a hard-coded "1 of 1"
 *    backend-development checklist that gave every skill 5/5 / 100%), is
 *    labelled `demo-fixture`, and is blocked in production unless explicitly
 *    allowed.
 */

export const AI_MODELS = {
  primary: "glm-5.3",
  backup: "nvidia/nemotron-3-ultra-550b-a55b",
  demo: "demo-fixture",
} as const;

export const DEFAULT_NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

export interface AiRouterEnv {
  NODE_ENV?: string;
  GLM_API_URL?: string;
  GLM_API_KEY?: string;
  GLM_MODEL?: string;
  NVIDIA_API_URL?: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
  NVIDIA_REASONING_EFFORT?: string;
  AI_TIMEOUT_MS?: string;
  DEMO_MODE?: string;
  ALLOW_DEMO_IN_PRODUCTION?: string;
}

export interface ModelAttempt {
  provider: "glm" | "nvidia";
  model: string;
  ok: boolean;
  error?: string;
}

export interface RouterResult {
  output: AuditChecklist;
  modelUsed: string;
  provider: "glm" | "nvidia" | "demo";
  latencyMs: number;
  demo: boolean;
  fallbackUsed: boolean;
  attempts: ModelAttempt[];
}

export interface AuditRouterOptions {
  env?: AiRouterEnv;
  fetch?: typeof fetch;
  now?: () => number;
  demoMode?: boolean;
  rubric?: SkillRubric;
  timeoutMs?: number;
}

function resolveTimeout(env: AiRouterEnv, override?: number): number {
  if (override !== undefined) return Math.min(120_000, Math.max(5, Math.round(override)));
  const parsed = Number.parseInt(env.AI_TIMEOUT_MS ?? "", 10);
  if (Number.isFinite(parsed) && parsed > 0) return Math.min(120_000, Math.max(1_000, parsed));
  return 20_000;
}

/** Extract a JSON object from an LLM response (fences/prose tolerated). */
export function extractJsonObject(rawContent: string): unknown {
  let text = rawContent.trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) text = fenced[1].trim();

  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        // fall through to error below
      }
    }
    throw new Error("Model did not return valid JSON.");
  }
}

function readMessageContent(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const choices = (data as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const message = (choices[0] as { message?: { content?: unknown } })?.message;
  const content = message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const joined = content
      .map((part) => (typeof part === "string" ? part : typeof (part as { text?: unknown })?.text === "string" ? (part as { text: string }).text : ""))
      .join("");
    return joined || null;
  }
  return null;
}

interface CallOptions {
  url: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  extraBody?: Record<string, unknown>;
  fetchImpl: typeof fetch;
  timeoutMs: number;
}

async function callOpenAICompatible(options: CallOptions): Promise<AuditChecklist> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    let res: Response;
    try {
      res = await options.fetchImpl(options.url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
          temperature: 0,
          messages: [
            { role: "system", content: options.systemPrompt },
            { role: "user", content: options.userPrompt },
          ],
          response_format: { type: "json_object" },
          ...options.extraBody,
        }),
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error(`Timed out after ${options.timeoutMs}ms`);
      }
      throw new Error(error instanceof Error ? `Network error: ${error.message}` : "Network error");
    }

    if (!res.ok) {
      const bodySnippet = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}${bodySnippet ? `: ${bodySnippet.slice(0, 200)}` : ""}`);
    }

    let data: unknown;
    try {
      data = await res.json();
    } catch {
      throw new Error("Provider returned a non-JSON HTTP body.");
    }

    const rawContent = readMessageContent(data);
    if (!rawContent) throw new Error("Provider response contained no message content.");

    const parsed = extractJsonObject(rawContent);
    const validated = AuditChecklistSchema.safeParse(parsed);
    if (!validated.success) {
      const issue = validated.error.issues[0];
      throw new Error(`Invalid checklist JSON (${issue?.path.join(".") || "root"}: ${issue?.message || "schema error"})`);
    }
    return validated.data;
  } finally {
    clearTimeout(timer);
  }
}

function buildDemoChecklist(rubric: SkillRubric): AuditChecklist {
  return {
    skill: rubric.skillId,
    criteria_checklist: rubric.criteria.map((criterion, index) => ({
      criterion: criterion.id,
      status: index < Math.min(3, rubric.criteria.length),
      evidence_snippet: index < Math.min(3, rubric.criteria.length) ? "DEMO FIXTURE - not real evidence" : null,
      file_path: null,
    })),
  };
}

export async function runAuditWithFailover(
  systemPrompt: string,
  userPrompt: string,
  options: AuditRouterOptions = {}
): Promise<RouterResult> {
  const env: AiRouterEnv = options.env ?? (process.env as AiRouterEnv);
  const fetchImpl = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  const start = now();

  const demoRequested = options.demoMode ?? env.DEMO_MODE === "true";
  if (demoRequested) {
    if (env.NODE_ENV === "production" && env.ALLOW_DEMO_IN_PRODUCTION !== "true") {
      throw new AppError(
        ERROR_CODES.AI_AUDIT_FAILED,
        "DEMO_MODE is disabled in production. Unset DEMO_MODE or explicitly set ALLOW_DEMO_IN_PRODUCTION=true for a staging demo.",
        503
      );
    }
    if (!options.rubric) {
      throw new AppError(ERROR_CODES.AI_AUDIT_FAILED, "DEMO_MODE requires the rubric context.", 500);
    }
    return {
      output: AuditChecklistSchema.parse(buildDemoChecklist(options.rubric)),
      modelUsed: AI_MODELS.demo,
      provider: "demo",
      latencyMs: Math.max(0, now() - start),
      demo: true,
      fallbackUsed: false,
      attempts: [],
    };
  }

  const timeoutMs = resolveTimeout(env, options.timeoutMs);
  const attempts: ModelAttempt[] = [];

  // 1. Primary: GLM 5.3
  const primaryModel = env.GLM_MODEL?.trim() || AI_MODELS.primary;
  try {
    if (!env.GLM_API_URL || !env.GLM_API_KEY) {
      throw new Error("GLM_API_URL / GLM_API_KEY are not configured");
    }
    const output = await callOpenAICompatible({
      url: env.GLM_API_URL,
      apiKey: env.GLM_API_KEY,
      model: primaryModel,
      systemPrompt,
      userPrompt,
      fetchImpl,
      timeoutMs,
    });
    attempts.push({ provider: "glm", model: primaryModel, ok: true });
    return {
      output,
      modelUsed: primaryModel,
      provider: "glm",
      latencyMs: Math.max(0, now() - start),
      demo: false,
      fallbackUsed: false,
      attempts,
    };
  } catch (error) {
    attempts.push({
      provider: "glm",
      model: primaryModel,
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }

  // 2. Backup: NVIDIA Nemotron 3 Ultra via NIM
  const backupModel = env.NVIDIA_MODEL?.trim() || AI_MODELS.backup;
  try {
    if (!env.NVIDIA_API_KEY) {
      throw new Error("NVIDIA_API_KEY is not configured");
    }
    const output = await callOpenAICompatible({
      url: env.NVIDIA_API_URL?.trim() || DEFAULT_NVIDIA_URL,
      apiKey: env.NVIDIA_API_KEY,
      model: backupModel,
      systemPrompt,
      userPrompt,
      extraBody: { reasoning_effort: env.NVIDIA_REASONING_EFFORT?.trim() || "medium" },
      fetchImpl,
      timeoutMs,
    });
    attempts.push({ provider: "nvidia", model: backupModel, ok: true });
    return {
      output,
      modelUsed: backupModel,
      provider: "nvidia",
      latencyMs: Math.max(0, now() - start),
      demo: false,
      fallbackUsed: true,
      attempts,
    };
  } catch (error) {
    attempts.push({
      provider: "nvidia",
      model: backupModel,
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }

  throw new AppError(
    ERROR_CODES.AI_AUDIT_FAILED,
    "The AI audit is temporarily unavailable (primary and backup models both failed). Please try again shortly.",
    502,
    { attempts }
  );
}
