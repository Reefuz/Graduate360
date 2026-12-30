import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { z } from "zod";
import type { AiRouterEnv } from "@/lib/ai-router";
import { assertCanReadGraduate, requireRole, requireViewer, resolveTargetGraduateId } from "@/lib/authz";
import { AppError, ERROR_CODES } from "@/lib/errors";
import {
  errorResponse,
  JSON_LIMITS,
  jsonResponse,
  readBodyText,
  readJsonBody,
} from "@/lib/http";
import { buildUniversityCsvReport } from "@/lib/reports";
import {
  computeServerMatches,
  computeServerReadiness,
  type GraduateDataRepository,
} from "@/lib/server-graduate";
import type { AuthResolver, Viewer } from "@/lib/verification-auth";
import { requireGraduateViewer, VerificationService, type VerificationConfig } from "@/lib/verification-service";
import type { VerificationStore } from "@/lib/verification-store";
import { processThirdPartyWebhook, type WebhookConfig } from "@/lib/webhook";

/**
 * Framework-agnostic API handlers (add-on).
 *
 * Each handler takes injectable dependencies so routes stay thin and the full
 * HTTP contract (status codes, auth, validation, headers) is unit-testable
 * without Next.js or network access. The files under src/app/api/** wire these
 * handlers to Supabase and environment variables.
 */

function validationError(error: ZodError): AppError {
  return new AppError(ERROR_CODES.INVALID_REQUEST, "Request validation failed.", 400, {
    issues: error.issues.slice(0, 10).map((issue) => ({
      path: issue.path.join(".") || "(root)",
      message: issue.message,
    })),
  });
}

/* -------------------------------------------------------------------------- */
/* POST /api/verify/artifact                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Identity is NOT accepted from the body. `.strict()` rejects legacy fields
 * such as `graduateId` / `verifiedEmail` so callers cannot believe they can
 * audit on someone else's behalf.
 */
export const VerifyArtifactBodySchema = z.strictObject({
  skillId: z.string().trim().min(1, "skillId is required").max(60),
  githubUrl: z.string().trim().min(1, "githubUrl is required").max(500),
});

export interface VerifyArtifactDeps {
  auth: AuthResolver;
  store: VerificationStore;
  fetch?: typeof fetch;
  now?: () => Date;
  env?: AiRouterEnv;
  config?: Partial<VerificationConfig>;
}

export function createVerifyArtifactHandler(deps: VerifyArtifactDeps) {
  const service = new VerificationService({
    store: deps.store,
    fetch: deps.fetch,
    now: deps.now,
    env: deps.env,
    config: deps.config,
  });

  return async function POST(req: Request): Promise<NextResponse> {
    try {
      const viewer = requireGraduateViewer(await deps.auth.resolve(req));
      const body = await readJsonBody(req, JSON_LIMITS.verifyArtifact);
      const parsed = VerifyArtifactBodySchema.safeParse(body);
      if (!parsed.success) throw validationError(parsed.error);

      const result = await service.verifyArtifact({
        viewer,
        skillId: parsed.data.skillId,
        githubUrl: parsed.data.githubUrl,
      });
      return jsonResponse(result, 200);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/* -------------------------------------------------------------------------- */
/* POST /api/verify/webhook/third-party                                       */
/* -------------------------------------------------------------------------- */

export interface ThirdPartyWebhookDeps {
  store: VerificationStore;
  config: WebhookConfig;
  now?: () => Date;
}

export function createThirdPartyWebhookHandler(deps: ThirdPartyWebhookDeps) {
  return async function POST(req: Request): Promise<NextResponse> {
    try {
      const maxBodyBytes = deps.config.maxBodyBytes ?? JSON_LIMITS.webhook;
      // Signature covers the exact raw bytes, so read text (not parsed JSON).
      const rawBody = await readBodyText(req, maxBodyBytes);
      const result = await processThirdPartyWebhook(
        rawBody,
        req.headers,
        deps.store,
        { ...deps.config, maxBodyBytes },
        deps.now
      );
      return jsonResponse(result, 200);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/* -------------------------------------------------------------------------- */
/* GET /api/verified-skills                                                   */
/* -------------------------------------------------------------------------- */

export interface VerifiedSkillsDeps {
  auth: AuthResolver;
  store: VerificationStore;
  now?: () => Date;
}

export function createVerifiedSkillsHandler(deps: VerifiedSkillsDeps) {
  return async function GET(req: Request): Promise<NextResponse> {
    try {
      const viewer = requireGraduateViewer(await deps.auth.resolve(req));
      const skills = await deps.store.listVerifiedSkillsForGraduate(viewer.graduateId);
      return jsonResponse({
        graduateId: viewer.graduateId,
        generatedAt: (deps.now?.() ?? new Date()).toISOString(),
        skills,
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/* -------------------------------------------------------------------------- */
/* GET /api/matching?graduateId=...                                           */
/* -------------------------------------------------------------------------- */

export interface MatchingDeps {
  auth: AuthResolver;
  store: VerificationStore;
  repo: GraduateDataRepository;
  now?: () => Date;
}

export function createMatchingHandler(deps: MatchingDeps) {
  return async function GET(req: Request): Promise<NextResponse> {
    try {
      const viewer = requireViewer(await deps.auth.resolve(req));
      const url = new URL(req.url);
      const targetId = resolveTargetGraduateId(viewer, url.searchParams.get("graduateId"));

      const graduate = await deps.repo.getGraduate(targetId);
      if (!graduate) {
        throw new AppError(ERROR_CODES.NOT_FOUND, "Graduate profile not found.", 404);
      }
      assertCanReadGraduate(viewer, graduate, { allowEmployer: true });

      const [verifiedSkills, jobs] = await Promise.all([
        deps.store.listVerifiedSkillsForGraduate(targetId),
        deps.repo.listVisibleJobs(),
      ]);
      const result = computeServerMatches(
        graduate,
        verifiedSkills,
        jobs,
        (deps.now?.() ?? new Date()).toISOString()
      );
      return jsonResponse(result, 200);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/* -------------------------------------------------------------------------- */
/* GET /api/readiness?graduateId=...                                          */
/* -------------------------------------------------------------------------- */

export interface ReadinessDeps {
  auth: AuthResolver;
  store: VerificationStore;
  repo: GraduateDataRepository;
  now?: () => Date;
}

export function createReadinessHandler(deps: ReadinessDeps) {
  return async function GET(req: Request): Promise<NextResponse> {
    try {
      const viewer = requireViewer(await deps.auth.resolve(req));
      const url = new URL(req.url);
      const targetId = resolveTargetGraduateId(viewer, url.searchParams.get("graduateId"));

      const graduate = await deps.repo.getGraduate(targetId);
      if (!graduate) {
        throw new AppError(ERROR_CODES.NOT_FOUND, "Graduate profile not found.", 404);
      }
      // Employers do not get readiness/personal development data through this API.
      assertCanReadGraduate(viewer, graduate, { allowEmployer: false });

      const [verifiedSkills, counts] = await Promise.all([
        deps.store.listVerifiedSkillsForGraduate(targetId),
        deps.repo.getReadinessCounts(targetId),
      ]);
      const readiness = computeServerReadiness(graduate, verifiedSkills, counts);
      return jsonResponse(
        {
          graduateId: targetId,
          generatedAt: (deps.now?.() ?? new Date()).toISOString(),
          ...readiness,
        },
        200
      );
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/* -------------------------------------------------------------------------- */
/* GET /api/reports/csv                                                       */
/* -------------------------------------------------------------------------- */

export interface ReportsCsvDeps {
  auth: AuthResolver;
  store: VerificationStore;
  repo: GraduateDataRepository;
  now?: () => Date;
}

export function createReportsCsvHandler(deps: ReportsCsvDeps) {
  return async function GET(req: Request): Promise<NextResponse> {
    try {
      const viewer: Viewer = requireRole(await deps.auth.resolve(req), ["university", "admin"], {
        code: ERROR_CODES.UNIVERSITY_ROLE_REQUIRED,
        message: "Only university accounts (or an administrator) can download this report.",
      });
      const url = new URL(req.url);
      const requestedUniversity = url.searchParams.get("universityId")?.trim() || null;

      let universityId: string;
      if (viewer.role === "university") {
        if (!viewer.universityId) {
          throw new AppError(ERROR_CODES.UNIVERSITY_ROLE_REQUIRED, "This account is not linked to a university.", 403);
        }
        if (requestedUniversity && requestedUniversity !== viewer.universityId) {
          throw new AppError(ERROR_CODES.FORBIDDEN, "Universities can only export their own graduates.", 403);
        }
        universityId = viewer.universityId;
      } else {
        if (!requestedUniversity) {
          throw new AppError(ERROR_CODES.INVALID_REQUEST, "Administrators must supply the universityId query parameter.", 400);
        }
        universityId = requestedUniversity;
      }

      const graduates = await deps.repo.listGraduatesByUniversity(universityId);
      const verifiedByGraduate = new Map<string, Awaited<ReturnType<VerificationStore["listVerifiedSkillsForGraduate"]>>>();
      await Promise.all(
        graduates.map(async (graduate) => {
          verifiedByGraduate.set(graduate.id, await deps.store.listVerifiedSkillsForGraduate(graduate.id));
        })
      );

      const report = buildUniversityCsvReport({
        universityId,
        graduates,
        verifiedByGraduate,
        generatedAt: deps.now?.() ?? new Date(),
      });

      return new NextResponse(report.csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${report.filename}"`,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Report-Rows": String(report.rowCount),
        },
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
