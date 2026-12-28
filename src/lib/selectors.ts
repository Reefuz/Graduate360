import type { DemoData } from "@/data/seed";
import { DEMO_GRADUATE_ID } from "@/data/graduates";
import type { Employer, Graduate, Job, Opportunity } from "@/types";
import { computeReadiness, estimateReadiness, type Readiness } from "@/lib/readiness";

/** Current demo identities. */
export const CURRENT = {
  graduateId: DEMO_GRADUATE_ID,
  employerId: "e-nusantara",
  universityId: "u-utsm",
  adminId: "a-farid",
} as const;

export function isEmployerLive(e: Employer | undefined) {
  return !!e && e.status === "approved" && e.active;
}

/** A job is visible in the graduate marketplace only when all three checks pass. */
export function isJobVisible(job: Job, employers: Employer[]) {
  const emp = employers.find((e) => e.id === job.employerId);
  return job.status === "published" && job.moderation === "approved" && isEmployerLive(emp);
}

export function isOpportunityVisible(o: Opportunity, employers: Employer[]) {
  return o.status === "open" && o.visible && isEmployerLive(employers.find((e) => e.id === o.employerId));
}

export function profileCompletion(g: Graduate): { percent: number; missing: string[] } {
  const checks: [string, boolean][] = [
    ["Name", !!g.name],
    ["Profile photo", !!g.avatar],
    ["About you", !!g.bio && g.bio.length > 20],
    ["Qualification and CGPA", g.cgpa > 0],
    ["At least 6 skills", Object.keys(g.skills).length >= 6],
    ["Career interests", g.interests.length > 0],
    ["Expected salary", g.expectedSalary > 0],
    ["Location", !!g.location],
    ["Resume", !!g.resumeName],
    ["Work experience", g.experienceMonths > 0],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return { percent: Math.round((done / checks.length) * 100), missing: checks.filter(([, ok]) => !ok).map(([l]) => l) };
}

/** Full readiness for the signed-in graduate, using their tracker data. */
export function currentReadiness(d: Pick<DemoData, "graduates" | "enrolments" | "applications" | "career">): Readiness | null {
  const g = d.graduates.find((x) => x.id === DEMO_GRADUATE_ID);
  if (!g) return null;
  return computeReadiness(g, {
    profileCompletion: profileCompletion(g).percent,
    hasResume: !!g.resumeName,
    completedCourses: d.enrolments.filter((e) => e.graduateId === g.id && e.status === "completed").length,
    applications: d.applications.filter((a) => a.graduateId === g.id && a.status !== "withdrawn").length,
    activeMilestones: d.career.milestones.filter((m) => m.status !== "done").length,
  });
}

/** Readiness for any graduate. The demo graduate uses full data; others use the estimate. */
export function readinessOf(g: Graduate, d: Pick<DemoData, "graduates" | "enrolments" | "applications" | "career">): number {
  if (g.id === DEMO_GRADUATE_ID) return currentReadiness(d)?.overall ?? 0;
  return estimateReadiness(g);
}

export const universityName = (d: Pick<DemoData, "universities">, id: string) =>
  d.universities.find((u) => u.id === id)?.name ?? "Unknown university";
export const universityShort = (d: Pick<DemoData, "universities">, id: string) =>
  d.universities.find((u) => u.id === id)?.shortName ?? "?";
export const employerName = (d: Pick<DemoData, "employers">, id: string) => d.employers.find((e) => e.id === id)?.name ?? "Unknown employer";
