import type { Level, Project, Student } from "@/types";

/**
 * Three levels of confidence for a skill, never merged:
 *   self      – the student says so
 *   evidence  – appears in a project with an evidence link
 *   verified  – appears in a project an authorised lecturer or employer has verified
 */
export type SkillEvidence = "self" | "evidence" | "verified";
export const EVIDENCE_LABEL: Record<SkillEvidence, string> = {
  self: "Self-reported",
  evidence: "Supported by evidence",
  verified: "Verified",
};

export interface SkillRecord {
  skillId: string;
  selfLevel: Level;
  status: SkillEvidence;
  projects: Project[];
  verifiedBy: string[];
}

export function skillRecords(student: Student, projects: Project[]): SkillRecord[] {
  const mine = projects.filter((p) => p.studentId === student.id);
  const ids = new Set([...Object.keys(student.selfSkills), ...mine.flatMap((p) => p.skills)]);
  return [...ids]
    .map((skillId) => {
      const using = mine.filter((p) => p.skills.includes(skillId));
      const verified = using.filter((p) => p.status === "verified" && p.verification);
      const withEvidence = using.filter((p) => p.evidenceUrl.trim().length > 0);
      return {
        skillId,
        selfLevel: (student.selfSkills[skillId] ?? 0) as Level,
        status: (verified.length ? "verified" : withEvidence.length ? "evidence" : "self") as SkillEvidence,
        projects: using,
        verifiedBy: verified.map((p) => p.verification!.reviewer),
      };
    })
    .sort((a, b) => ({ verified: 0, evidence: 1, self: 2 })[a.status] - ({ verified: 0, evidence: 1, self: 2 })[b.status] || b.selfLevel - a.selfLevel);
}

/** Share of all claimed skills across students that are verified (prototype indicator). */
export function verifiedCoverage(students: Student[], projects: Project[], programmeId: string = "all") {
  const scope = students.filter((s) => programmeId === "all" || s.programmeId === programmeId);
  const all = scope.flatMap((s) => skillRecords(s, projects));
  const verified = all.filter((r) => r.status === "verified").length;
  const evidence = all.filter((r) => r.status === "evidence").length;
  return {
    total: all.length,
    verified,
    evidence,
    self: all.length - verified - evidence,
    verifiedPct: all.length ? (verified / all.length) * 100 : 0,
    students: scope.length,
  };
}

export function isValidUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
