import { AppError, ERROR_CODES } from "@/lib/errors";
import type { AppRole, Viewer } from "@/lib/verification-auth";
import type { Graduate } from "@/types";

/**
 * Role/subject authorisation rules shared by the API handlers (add-on).
 *
 * Identity always comes from the server-side AuthResolver; these helpers only
 * decide what that authenticated Viewer may read or do.
 */

export interface RoleRequirement {
  code: string;
  message: string;
  status?: number;
}

export function requireViewer(viewer: Viewer | null): Viewer {
  if (!viewer) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED, "Sign in to use this endpoint.", 401);
  }
  return viewer;
}

export function requireRole(viewer: Viewer | null, allowed: AppRole[], requirement: RoleRequirement): Viewer {
  const resolved = requireViewer(viewer);
  if (!allowed.includes(resolved.role)) {
    throw new AppError(requirement.code, requirement.message, requirement.status ?? 403);
  }
  return resolved;
}

export interface ReadGraduateOptions {
  /** Employers may only read discoverable, active graduates (matching only). */
  allowEmployer: boolean;
}

export function canReadGraduate(viewer: Viewer, graduate: Pick<Graduate, "id" | "universityId" | "active" | "discoverable">, options: ReadGraduateOptions): boolean {
  switch (viewer.role) {
    case "graduate":
      return Boolean(viewer.graduateId) && viewer.graduateId === graduate.id;
    case "university":
      return Boolean(viewer.universityId) && viewer.universityId === graduate.universityId;
    case "employer":
      return options.allowEmployer && graduate.active && graduate.discoverable;
    case "admin":
      return true;
    default:
      return false;
  }
}

export function assertCanReadGraduate(
  viewer: Viewer,
  graduate: Pick<Graduate, "id" | "universityId" | "active" | "discoverable">,
  options: ReadGraduateOptions
): void {
  if (!canReadGraduate(viewer, graduate, options)) {
    throw new AppError(ERROR_CODES.FORBIDDEN, "You do not have access to this graduate's records.", 403);
  }
}

/** Resolve `?graduateId=` for endpoints about one graduate. */
export function resolveTargetGraduateId(viewer: Viewer, requested: string | null): string {
  const explicit = requested?.trim() || null;
  if (viewer.role === "graduate") {
    if (!viewer.graduateId) {
      throw new AppError(ERROR_CODES.GRADUATE_ROLE_REQUIRED, "Only graduate accounts have a graduate profile.", 403);
    }
    if (explicit && explicit !== viewer.graduateId) {
      throw new AppError(ERROR_CODES.FORBIDDEN, "Graduates can only access their own records.", 403);
    }
    return viewer.graduateId;
  }
  if (!explicit) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "The graduateId query parameter is required.", 400);
  }
  if (explicit.length > 80 || !/^[A-Za-z0-9._:-]+$/.test(explicit)) {
    throw new AppError(ERROR_CODES.INVALID_REQUEST, "The graduateId query parameter is invalid.", 400);
  }
  return explicit;
}
