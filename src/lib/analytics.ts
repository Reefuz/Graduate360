import type { Employer, Graduate, Job, Opportunity } from "@/types";
import { EMPLOYMENT_LABEL, type EmploymentStatus } from "@/types";
import { isJobVisible, isOpportunityVisible } from "@/lib/selectors";
import { READINESS_BANDS } from "@/lib/readiness";
import { skillName, SKILL_BY_ID } from "@/data/catalogue";

/** Aggregations shared by the university and administrator environments. */

export const STATUS_ORDER: EmploymentStatus[] = ["employed", "underemployed", "seeking", "unemployed", "further_study"];

export function employmentDistribution(gs: Graduate[]) {
  return STATUS_ORDER.map((s) => ({ status: s, name: EMPLOYMENT_LABEL[s], value: gs.filter((g) => g.employmentStatus === s).length }));
}

/** Employment rate = employed or underemployed ÷ graduates in the labour market (excludes further studies). */
export function employmentRate(gs: Graduate[]) {
  const market = gs.filter((g) => g.employmentStatus !== "further_study");
  const working = market.filter((g) => g.employmentStatus === "employed" || g.employmentStatus === "underemployed");
  return market.length ? (working.length / market.length) * 100 : 0;
}

/** Share of working graduates who are underemployed (job outside their field or level). */
export function underemploymentRate(gs: Graduate[]) {
  const working = gs.filter((g) => g.employmentStatus === "employed" || g.employmentStatus === "underemployed");
  return working.length ? (working.filter((g) => g.employmentStatus === "underemployed").length / working.length) * 100 : 0;
}

export function groupOutcomes(gs: Graduate[], key: (g: Graduate) => string) {
  const groups = new Map<string, Graduate[]>();
  gs.forEach((g) => groups.set(key(g), [...(groups.get(key(g)) ?? []), g]));
  return [...groups.entries()].map(([name, list]) => ({
    name,
    total: list.length,
    ...Object.fromEntries(STATUS_ORDER.map((s) => [EMPLOYMENT_LABEL[s], list.filter((g) => g.employmentStatus === s).length])),
    rate: Math.round(employmentRate(list)),
  }));
}

export const SALARY_BUCKETS = [
  { label: "< 2.5k", min: 0, max: 2499 },
  { label: "2.5-3k", min: 2500, max: 2999 },
  { label: "3-3.5k", min: 3000, max: 3499 },
  { label: "3.5-4k", min: 3500, max: 3999 },
  { label: "4-4.5k", min: 4000, max: 4499 },
  { label: "4.5k+", min: 4500, max: Infinity },
];

export function salaryDistribution(gs: Graduate[]) {
  const paid = gs.filter((g) => g.currentSalary !== null);
  return SALARY_BUCKETS.map((b) => ({ name: b.label, value: paid.filter((g) => g.currentSalary! >= b.min && g.currentSalary! <= b.max).length }));
}

export function medianSalary(gs: Graduate[]) {
  const s = gs.map((g) => g.currentSalary).filter((v): v is number => v !== null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function readinessDistribution(scores: number[]) {
  return READINESS_BANDS.map((b) => ({ name: b.label, value: scores.filter((s) => s >= b.min && s <= b.max).length }));
}

export interface SkillDemand {
  skillId: string;
  name: string;
  type: "technical" | "soft";
  postings: number;
  avgRequired: number;
  demand: "High" | "Medium" | "Low";
  industries: Record<string, number>;
}

/** Demand from live vacancies and open opportunities. High = 5+ postings, Medium = 3 to 4, Low = 1 to 2. */
export function skillDemand(jobs: Job[], opps: Opportunity[], employers: Employer[]): SkillDemand[] {
  const postings: { industry: string; reqs: { skillId: string; level: number }[] }[] = [
    ...jobs.filter((j) => isJobVisible(j, employers)).map((j) => ({ industry: j.industry, reqs: j.requirements })),
    ...opps
      .filter((o) => isOpportunityVisible(o, employers))
      .map((o) => ({ industry: employers.find((e) => e.id === o.employerId)?.industry ?? "Other", reqs: o.requirements })),
  ];
  const map = new Map<string, { count: number; sum: number; industries: Record<string, number> }>();
  for (const p of postings) {
    for (const r of p.reqs) {
      const cur = map.get(r.skillId) ?? { count: 0, sum: 0, industries: {} };
      cur.count++;
      cur.sum += r.level;
      cur.industries[p.industry] = (cur.industries[p.industry] ?? 0) + 1;
      map.set(r.skillId, cur);
    }
  }
  return [...map.entries()]
    .map(([skillId, v]) => ({
      skillId,
      name: skillName(skillId),
      type: SKILL_BY_ID[skillId]?.type ?? "technical",
      postings: v.count,
      avgRequired: v.sum / v.count,
      demand: (v.count >= 5 ? "High" : v.count >= 3 ? "Medium" : "Low") as SkillDemand["demand"],
      industries: v.industries,
    }))
    .sort((a, b) => b.postings - a.postings || b.avgRequired - a.avgRequired);
}

export interface SkillGapStat extends SkillDemand {
  avgGraduate: number;
  gap: number;
  meetingPct: number;
  missingPct: number;
}

/** Compare graduate competency with employer expectations for each demanded skill. */
export function skillGapStats(gs: Graduate[], demand: SkillDemand[]): SkillGapStat[] {
  return demand.map((d) => {
    const levels: number[] = gs.map((g) => g.skills[d.skillId] ?? 0);
    const avgGraduate = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : 0;
    const req = Math.round(d.avgRequired);
    return {
      ...d,
      avgGraduate,
      gap: Math.max(0, d.avgRequired - avgGraduate),
      meetingPct: levels.length ? (levels.filter((l) => l >= req).length / levels.length) * 100 : 0,
      missingPct: levels.length ? (levels.filter((l) => l === 0).length / levels.length) * 100 : 0,
    };
  });
}

export function gradeYearTrend(gs: Graduate[]) {
  const years = [...new Set(gs.map((g) => g.graduationYear))].sort();
  return years.map((y) => {
    const list = gs.filter((g) => g.graduationYear === y);
    return {
      name: String(y),
      "Employment rate": Math.round(employmentRate(list)),
      "Underemployment rate": Math.round(underemploymentRate(list)),
      graduates: list.length,
    };
  });
}
