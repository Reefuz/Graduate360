import { CATEGORY_BY_ID, FIELD_BY_ID, RELATED_FIELDS, skillName } from "@/data/catalogue";
import type { EducationLevel, Graduate, Level, Requirement } from "@/types";
import { EDUCATION_RANK, EDUCATION_LABEL } from "@/types";

/**
 * Smart Job Matching: transparent, deterministic compatibility score.
 *
 *   overall = 0.30 × qualification + 0.40 × skills + 0.20 × experience + 0.10 × interest
 *
 * Every component is 0 to 100. The same inputs always return the same score.
 */
export const MATCH_WEIGHTS = { qualification: 0.3, skills: 0.4, experience: 0.2, interest: 0.1 } as const;

export interface MatchTarget {
  title: string;
  industry: string;
  categoryId: string;
  minEducation: EducationLevel;
  fieldIds: string[];
  minExperienceMonths: number;
  requirements: Requirement[];
}

export interface SkillCheck {
  skillId: string;
  name: string;
  required: Level;
  current: Level;
  importance: Requirement["importance"];
}

export interface MatchResult {
  overall: number;
  qualification: number;
  skills: number;
  experience: number;
  interest: number;
  fieldScore: number;
  levelScore: number;
  matched: SkillCheck[];
  partial: SkillCheck[];
  missing: SkillCheck[];
  reasons: string[];
  /** Graduate holds a qualification two or more levels above the role minimum. */
  overqualified: boolean;
}

export function fieldRelevance(graduateFieldId: string, jobFieldIds: string[]): number {
  if (jobFieldIds.length === 0) return 100;
  if (jobFieldIds.includes(graduateFieldId)) return 100;
  const related = RELATED_FIELDS[graduateFieldId] ?? [];
  if (jobFieldIds.some((f) => related.includes(f))) return 70;
  const group = FIELD_BY_ID[graduateFieldId]?.group;
  if (group && jobFieldIds.some((f) => FIELD_BY_ID[f]?.group === group)) return 70;
  return 25;
}

export function levelRelevance(graduateLevel: EducationLevel, minLevel: EducationLevel): number {
  const diff = EDUCATION_RANK[graduateLevel] - EDUCATION_RANK[minLevel];
  if (diff >= 0) return 100;
  if (diff === -1) return 50;
  return 0;
}

/** Skills score: weighted share of required proficiency the graduate already meets. */
export function skillCompatibility(skills: Record<string, Level>, requirements: Requirement[]) {
  const matched: SkillCheck[] = [];
  const partial: SkillCheck[] = [];
  const missing: SkillCheck[] = [];
  let earned = 0;
  let possible = 0;
  for (const r of requirements) {
    const w = r.importance === "required" ? 2 : 1;
    const current = (skills[r.skillId] ?? 0) as Level;
    earned += w * Math.min(current, r.level);
    possible += w * r.level;
    const check: SkillCheck = { skillId: r.skillId, name: skillName(r.skillId), required: r.level, current, importance: r.importance };
    if (current >= r.level) matched.push(check);
    else if (current > 0) partial.push(check);
    else missing.push(check);
  }
  const score = possible === 0 ? 50 : (100 * earned) / possible;
  return { score, matched, partial, missing };
}

export function scoreMatch(g: Graduate, job: MatchTarget): MatchResult {
  const fieldScore = fieldRelevance(g.fieldId, job.fieldIds);
  const levelScore = levelRelevance(g.level, job.minEducation);
  const qualification = 0.6 * fieldScore + 0.4 * levelScore;

  const sk = skillCompatibility(g.skills, job.requirements);

  const experience =
    job.minExperienceMonths <= 0 ? 100 : Math.min(100, (100 * g.experienceMonths) / job.minExperienceMonths);

  let interest: number;
  if (g.interests.length === 0) interest = 50;
  else if (g.interests.includes(job.categoryId)) interest = 100;
  else if (g.interests.some((c) => CATEGORY_BY_ID[c]?.industries.includes(job.industry as never))) interest = 60;
  else interest = 0;

  const overall =
    MATCH_WEIGHTS.qualification * qualification +
    MATCH_WEIGHTS.skills * sk.score +
    MATCH_WEIGHTS.experience * experience +
    MATCH_WEIGHTS.interest * interest;

  const reasons: string[] = [];
  const met = sk.matched.length;
  const total = job.requirements.length;
  if (total > 0) reasons.push(`Meets ${met} of ${total} skill requirements at the required level`);
  if (fieldScore === 100 && job.fieldIds.length > 0) reasons.push(`Your field (${FIELD_BY_ID[g.fieldId]?.name}) is directly relevant`);
  else if (fieldScore === 70) reasons.push(`Your field (${FIELD_BY_ID[g.fieldId]?.name}) is closely related`);
  else if (fieldScore === 25) reasons.push("Your field of study is not listed for this role");
  if (levelScore < 100) reasons.push(`Role asks for at least a ${EDUCATION_LABEL[job.minEducation].toLowerCase()}`);
  if (job.minExperienceMonths > g.experienceMonths)
    reasons.push(`Needs about ${job.minExperienceMonths - g.experienceMonths} more months of experience`);
  if (interest === 100) reasons.push(`Matches your interest in ${CATEGORY_BY_ID[job.categoryId]?.name}`);
  const gaps = [...sk.missing, ...sk.partial].filter((s) => s.importance === "required");
  if (gaps.length > 0) reasons.push(`Biggest gap: ${gaps[0].name} (need level ${gaps[0].required})`);

  return {
    overall: Math.round(overall),
    qualification: Math.round(qualification),
    skills: Math.round(sk.score),
    experience: Math.round(experience),
    interest: Math.round(interest),
    fieldScore,
    levelScore,
    matched: sk.matched,
    partial: sk.partial,
    missing: sk.missing,
    reasons,
    overqualified: EDUCATION_RANK[g.level] - EDUCATION_RANK[job.minEducation] >= 2,
  };
}

export type MatchBand = "strong" | "potential" | "low";
export const matchBand = (score: number): MatchBand => (score >= 75 ? "strong" : score >= 55 ? "potential" : "low");
export const MATCH_BAND_LABEL: Record<MatchBand, string> = { strong: "Strong match", potential: "Potential match", low: "Low match" };
