import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { scoreMatch, type MatchResult } from "@/lib/matching";
import { computeReadiness, type Readiness } from "@/lib/readiness";
import type {
  EducationLevel,
  EmploymentStatus,
  EmploymentType,
  Graduate,
  Industry,
  Job,
  Level,
  Location,
  Requirement,
} from "@/types";
import type { VerifiedSkillRecord } from "@/lib/verification-store";

/**
 * Server-side Graduate360 data access + pure computation (new add-on).
 *
 * Gemini's plan promised:
 *   GET /api/matching  -> moves src/lib/matching.ts server-side
 *   GET /api/readiness -> moves src/lib/readiness.ts server-side
 *   GET /api/reports/csv -> university report with formula-injection escaping
 * but never wrote them. These helpers implement those endpoints.
 *
 * Zero self-ranking rule: the graduate's `skills` object passed to the
 * readiness and matching formulas is built ONLY from attested verified_skills.
 * Self-reported `claimed_skills` stay in the database for display but never
 * influence employer matches, readiness or university reports.
 */

export interface ReadinessCounts {
  completedCourses: number;
  applications: number;
  activeMilestones: number;
}

export type VisibleJob = Job & { employerName: string };

export interface GraduateDataRepository {
  getGraduate(graduateId: string): Promise<Graduate | null>;
  getReadinessCounts(graduateId: string): Promise<ReadinessCounts>;
  listVisibleJobs(): Promise<VisibleJob[]>;
  listGraduatesByUniversity(universityId: string): Promise<Graduate[]>;
}

export interface ServerReadiness extends Readiness {
  skillsBasis: "verified_only";
  claimedSkillsUsed: false;
  verifiedSkillCount: number;
  profileCompletion: number;
}

export interface ServerMatchItem extends MatchResult {
  jobId: string;
  title: string;
  employerId: string;
  employerName: string;
  location: string;
  employmentType: string;
  salaryMin: number;
  salaryMax: number;
}

export interface ServerMatchingResult {
  graduateId: string;
  skillsBasis: "verified_only";
  claimedSkillsUsed: false;
  verifiedSkillCount: number;
  generatedAt: string;
  matches: ServerMatchItem[];
}

/** Verified skills -> the 0-5 map used by the existing formulas. */
export function verifiedSkillLevelMap(records: VerifiedSkillRecord[]): Record<string, Level> {
  const map: Record<string, Level> = {};
  for (const record of records) {
    if (record.status !== "attested") continue;
    const level = Math.min(5, Math.max(0, Math.round(record.verifiedLevel))) as Level;
    map[record.skillId] = level;
  }
  return map;
}

/** Copy of the graduate that the formulas are allowed to see. */
export function graduateWithVerifiedSkillsOnly(
  graduate: Graduate,
  verifiedSkills: VerifiedSkillRecord[]
): Graduate {
  return { ...graduate, skills: verifiedSkillLevelMap(verifiedSkills) };
}

/**
 * Same checks as selectors.profileCompletion, except the "At least 6 skills"
 * check counts VERIFIED skills rather than self-reported ones, so students
 * cannot inflate readiness through the claimed_skills column.
 */
export function verifiedProfileCompletion(graduate: Graduate, verifiedSkillCount: number): number {
  const checks: boolean[] = [
    Boolean(graduate.name),
    Boolean(graduate.avatar),
    Boolean(graduate.bio && graduate.bio.length > 20),
    graduate.cgpa > 0,
    verifiedSkillCount >= 6,
    graduate.interests.length > 0,
    graduate.expectedSalary > 0,
    Boolean(graduate.location),
    Boolean(graduate.resumeName),
    graduate.experienceMonths > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function computeServerReadiness(
  graduate: Graduate,
  verifiedSkills: VerifiedSkillRecord[],
  counts: ReadinessCounts
): ServerReadiness {
  const effective = graduateWithVerifiedSkillsOnly(graduate, verifiedSkills);
  const verified = verifiedSkillLevelMap(verifiedSkills);
  const verifiedSkillCount = Object.keys(verified).length;
  const completion = verifiedProfileCompletion(graduate, verifiedSkillCount);
  const readiness = computeReadiness(effective, {
    profileCompletion: completion,
    hasResume: Boolean(graduate.resumeName),
    completedCourses: counts.completedCourses,
    applications: counts.applications,
    activeMilestones: counts.activeMilestones,
  });
  return {
    ...readiness,
    skillsBasis: "verified_only",
    claimedSkillsUsed: false,
    verifiedSkillCount,
    profileCompletion: completion,
  };
}

export function computeServerMatches(
  graduate: Graduate,
  verifiedSkills: VerifiedSkillRecord[],
  jobs: VisibleJob[],
  generatedAt: string
): ServerMatchingResult {
  const effective = graduateWithVerifiedSkillsOnly(graduate, verifiedSkills);
  const matches: ServerMatchItem[] = jobs
    .map((job) => ({
      jobId: job.id,
      title: job.title,
      employerId: job.employerId,
      employerName: job.employerName,
      location: job.location,
      employmentType: job.employmentType,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      ...scoreMatch(effective, job),
    }))
    .sort((a, b) => b.overall - a.overall || a.title.localeCompare(b.title));

  return {
    graduateId: graduate.id,
    skillsBasis: "verified_only",
    claimedSkillsUsed: false,
    verifiedSkillCount: Object.keys(verifiedSkillLevelMap(verifiedSkills)).length,
    generatedAt,
    matches,
  };
}

/* -------------------------------------------------------------------------- */
/* Supabase adapter                                                           */
/* -------------------------------------------------------------------------- */

type Row = Record<string, unknown>;
const num = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const nullableNum = (value: unknown): number | null =>
  value === null || value === undefined ? null : num(value, 0);
const text = (value: unknown, fallback = ""): string => (typeof value === "string" ? value : fallback);

function parseRequirements(value: unknown): Requirement[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Row => Boolean(item) && typeof item === "object")
    .map((item): Requirement => ({
      skillId: text(item.skillId),
      level: num(item.level) as Level,
      importance: item.importance === "preferred" ? "preferred" : "required",
    }))
    .filter((item) => Boolean(item.skillId));
}

function parseClaimedSkills(value: unknown): Record<string, Level> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, Level> = {};
  for (const [key, raw] of Object.entries(value as Row)) {
    result[key] = Math.min(5, Math.max(0, Math.round(num(raw)))) as Level;
  }
  return result;
}

export function mapGraduateRow(row: Row): Graduate {
  return {
    id: text(row.id),
    name: text(row.name),
    universityId: text(row.university_id),
    faculty: text(row.faculty),
    programme: text(row.programme),
    fieldId: text(row.field_id),
    level: (text(row.level, "bachelor") as EducationLevel),
    graduationYear: num(row.graduation_year),
    cgpa: num(row.cgpa),
    location: (text(row.location, "Kuala Lumpur") as Location),
    skills: parseClaimedSkills(row.claimed_skills),
    experienceMonths: num(row.experience_months),
    interests: Array.isArray(row.interests) ? row.interests.map((item) => String(item)) : [],
    employmentStatus: (text(row.employment_status, "seeking") as EmploymentStatus),
    currentTitle: typeof row.current_title === "string" ? row.current_title : undefined,
    currentEmployer: typeof row.current_employer === "string" ? row.current_employer : undefined,
    currentSalary: nullableNum(row.current_salary),
    expectedSalary: num(row.expected_salary),
    active: row.active !== false,
    discoverable: row.discoverable !== false,
    bio: typeof row.bio === "string" ? row.bio : undefined,
    avatar: typeof row.avatar === "string" ? row.avatar : undefined,
    resumeName: typeof row.resume_name === "string" ? row.resume_name : undefined,
    email: text(row.email),
    registeredAt: text(row.registered_at),
  };
}

function mapJobRow(row: Row): VisibleJob {
  const employerJoin = row.employers as { name?: unknown } | Array<{ name?: unknown }> | undefined;
  const employer = Array.isArray(employerJoin) ? employerJoin[0] : employerJoin;
  return {
    id: text(row.id),
    employerId: text(row.employer_id),
    title: text(row.title),
    department: text(row.department),
    industry: (text(row.industry, "Technology") as Industry),
    categoryId: text(row.category_id),
    location: (text(row.location, "Kuala Lumpur") as Location),
    employmentType: (text(row.employment_type, "Full-time") as EmploymentType),
    salaryMin: num(row.salary_min),
    salaryMax: num(row.salary_max),
    minEducation: (text(row.min_education, "bachelor") as EducationLevel),
    fieldIds: Array.isArray(row.field_ids) ? row.field_ids.map((item) => String(item)) : [],
    minExperienceMonths: num(row.min_experience_months),
    requirements: parseRequirements(row.requirements),
    description: text(row.description),
    status: "published",
    moderation: "approved",
    postedAt: text(row.posted_at),
    employerName: text(employer?.name, "Employer"),
  };
}

function dbError(context: string, error: { code?: string | null; message?: string | null } | null): AppError {
  if (error) console.error(`[server-graduate] ${context} failed`, error.code, error.message);
  return new AppError(ERROR_CODES.INTERNAL_ERROR, "A database error occurred while loading Graduate360 data.", 500);
}

export class SupabaseGraduateDataRepository implements GraduateDataRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getGraduate(graduateId: string): Promise<Graduate | null> {
    const { data, error } = await this.client
      .from("graduates")
      .select("*")
      .eq("id", graduateId)
      .maybeSingle();
    if (error) throw dbError("getGraduate", error);
    return data ? mapGraduateRow(data as Row) : null;
  }

  async getReadinessCounts(graduateId: string): Promise<ReadinessCounts> {
    const [courses, applications, milestones] = await Promise.all([
      this.client
        .from("enrolments")
        .select("id", { count: "exact", head: true })
        .eq("graduate_id", graduateId)
        .eq("status", "completed"),
      this.client
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("graduate_id", graduateId)
        .neq("status", "withdrawn"),
      this.client
        .from("career_milestones")
        .select("id", { count: "exact", head: true })
        .eq("graduate_id", graduateId)
        .neq("status", "done"),
    ]);
    const firstError = courses.error ?? applications.error ?? milestones.error;
    if (firstError) throw dbError("getReadinessCounts", firstError);
    return {
      completedCourses: courses.count ?? 0,
      applications: applications.count ?? 0,
      activeMilestones: milestones.count ?? 0,
    };
  }

  async listVisibleJobs(): Promise<VisibleJob[]> {
    const { data, error } = await this.client
      .from("jobs")
      .select("*, employers!inner(name, status, active)")
      .eq("moderation", "approved")
      .eq("status", "published")
      .eq("employers.status", "approved")
      .eq("employers.active", true)
      .order("posted_at", { ascending: false });
    if (error) throw dbError("listVisibleJobs", error);
    return (data ?? []).map((row) => mapJobRow(row as Row));
  }

  async listGraduatesByUniversity(universityId: string): Promise<Graduate[]> {
    const { data, error } = await this.client
      .from("graduates")
      .select("*")
      .eq("university_id", universityId)
      .order("name", { ascending: true });
    if (error) throw dbError("listGraduatesByUniversity", error);
    return (data ?? []).map((row) => mapGraduateRow(row as Row));
  }
}
