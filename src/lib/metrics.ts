import { EMPLOYER_FEEDBACK, OUTCOMES } from "@/data/cohort";
import { PROGRAMMES, PROGRAMME_BY_ID, YEARS, skillName } from "@/data/institution";
import type { IndustryRequirement, OutcomeRecord, SalaryBand } from "@/types";
import { SALARY_BANDS } from "@/types";

/**
 * All figures produced here come from the SAMPLE outcome dataset. They describe a
 * fictional institution and must always be displayed with a SAMPLE DATA label.
 */

export type ProgrammeFilter = "all" | string;

export function records(programmeId: ProgrammeFilter, year?: number): OutcomeRecord[] {
  return OUTCOMES.filter((r) => (programmeId === "all" || r.programmeId === programmeId) && (year === undefined || r.year === year));
}

const pct = (n: number, d: number) => (d === 0 ? 0 : (n / d) * 100);
const LOW_PAY: SalaryBand[] = ["Below RM2,000", "RM2,000 to 2,999"];

export interface Kpis {
  respondents: number;
  employmentRate: number;
  matchRate: number;
  mismatchRate: number;
  readyRate: number;
  /** Employed, in a job that does not use the degree, and earning below RM3,000. */
  hiddenRiskRate: number;
  hiddenRiskCount: number;
  chooseAgainRate: number;
  satisfaction: number;
  /** Degree-aligned job and RM3,000 or more, as a share of all respondents. */
  wellMatchedRate: number;
}

export function kpis(rs: OutcomeRecord[]): Kpis {
  const employed = rs.filter((r) => r.employed);
  const matched = employed.filter((r) => r.matched);
  const hidden = employed.filter((r) => !r.matched && r.salaryBand && LOW_PAY.includes(r.salaryBand));
  return {
    respondents: rs.length,
    employmentRate: pct(employed.length, rs.length),
    matchRate: pct(matched.length, employed.length),
    mismatchRate: pct(employed.length - matched.length, employed.length),
    readyRate: pct(rs.filter((r) => r.readyForWork).length, rs.length),
    hiddenRiskRate: pct(hidden.length, employed.length),
    hiddenRiskCount: hidden.length,
    chooseAgainRate: pct(rs.filter((r) => r.wouldChooseAgain).length, rs.length),
    satisfaction: rs.length ? rs.reduce((a, r) => a + r.satisfaction, 0) / rs.length : 0,
    wellMatchedRate: pct(matched.filter((r) => r.salaryBand && !LOW_PAY.includes(r.salaryBand)).length, rs.length),
  };
}

export function previousYear(year: number) {
  const i = YEARS.indexOf(year);
  return i > 0 ? YEARS[i - 1] : null;
}

export function trend(programmeId: ProgrammeFilter) {
  return YEARS.map((y) => {
    const k = kpis(records(programmeId, y));
    return {
      year: String(y),
      "Employment rate": Math.round(k.employmentRate),
      "Degree job-match rate": Math.round(k.matchRate),
      "Matched and RM3,000+": Math.round(k.wellMatchedRate),
      "Feel ready for work": Math.round(k.readyRate),
    };
  });
}

export function byProgramme(year: number) {
  return PROGRAMMES.map((p) => {
    const rs = records(p.id, year);
    const k = kpis(rs);
    const employed = rs.filter((r) => r.employed);
    return {
      id: p.id,
      name: p.short,
      Matched: employed.filter((r) => r.matched).length,
      Mismatched: employed.filter((r) => !r.matched).length,
      "Not employed": rs.length - employed.length,
      ...k,
    };
  });
}

export function salaryBands(rs: OutcomeRecord[]) {
  return SALARY_BANDS.map((b) => ({
    band: b.replace("RM", "RM ").replace(" to ", "–"),
    Matched: rs.filter((r) => r.matched && r.salaryBand === b).length,
    Mismatched: rs.filter((r) => r.employed && !r.matched && r.salaryBand === b).length,
  }));
}

export function satisfactionDist(rs: OutcomeRecord[]) {
  return [1, 2, 3, 4, 5].map((s) => ({ score: String(s), Graduates: rs.filter((r) => r.satisfaction === s).length }));
}

/* ---------------- Skills gap ---------------- */

export interface GapRow {
  skillId: string;
  name: string;
  demandLevel: number;
  employers: number;
  proficiency: number | null;
  belowPct: number | null;
  gap: number;
}

/**
 * Employer demand comes from industry requirements (editable in the Employer portal).
 * Graduate proficiency is the SAMPLE self-reported level in the outcome survey.
 */
export function skillsGap(programmeId: ProgrammeFilter, year: number, reqs: IndustryRequirement[]): GapRow[] {
  const relevant = reqs.filter((r) => programmeId === "all" || r.programmeIds.includes(programmeId));
  const bySkill = new Map<string, IndustryRequirement[]>();
  relevant.forEach((r) => bySkill.set(r.skillId, [...(bySkill.get(r.skillId) ?? []), r]));
  const rs = records(programmeId, year);
  return [...bySkill.entries()]
    .map(([skillId, list]) => {
      const demandLevel = list.reduce((a, r) => a + r.level, 0) / list.length;
      const rated = rs.filter((r) => r.skills[skillId] !== undefined);
      const proficiency = rated.length ? rated.reduce((a, r) => a + r.skills[skillId], 0) / rated.length : null;
      const belowPct = rated.length ? pct(rated.filter((r) => r.skills[skillId] < Math.round(demandLevel)).length, rated.length) : null;
      return {
        skillId,
        name: skillName(skillId),
        demandLevel,
        employers: new Set(list.map((r) => r.employerId)).size,
        proficiency,
        belowPct,
        gap: proficiency === null ? demandLevel : Math.max(0, demandLevel - proficiency),
      };
    })
    .sort((a, b) => b.gap - a.gap);
}

/* ---------------- Hidden risk detection ---------------- */

export interface DetectedAlert {
  id: string;
  programmeId: string;
  title: string;
  whatChanged: string;
  whyMatters: string;
  suggestedAction: string;
  /** Why this action follows from the evidence. Generated by a fixed rule. */
  rationale: string;
  whoDecides: string;
  level: "High" | "Medium" | "Low";
  evidence: string[];
  detectedAt: string;
  rule: string;
}

/**
 * Rule 1: degree job-match rate fell in each of the last two reporting periods.
 * Rule 2: one in four or more employed graduates are mismatched and earn below RM3,000.
 * Alerts flag patterns that need investigation. They do not establish causes.
 */
export function detectAlerts(): DetectedAlert[] {
  const latest = YEARS[YEARS.length - 1];
  const alerts: DetectedAlert[] = [];
  for (const p of PROGRAMMES) {
    const m = YEARS.map((y) => kpis(records(p.id, y)));
    const [a, b, c] = m.slice(-3);
    if (a.matchRate > b.matchRate && b.matchRate > c.matchRate) {
      const drop = a.matchRate - c.matchRate;
      alerts.push({
        id: `alert-match-${p.id}`,
        programmeId: p.id,
        title: `${p.short}: degree-related employment is falling`,
        whatChanged: `Degree-related employment declined across two consecutive reporting periods (${Math.round(a.matchRate)}% → ${Math.round(b.matchRate)}% → ${Math.round(c.matchRate)}%).`,
        whyMatters: "Graduates may be employed in positions that do not fully use their qualifications and competencies.",
        suggestedAction: "Conduct a programme-level employer alignment and graduate skills review.",
        rationale: "Alignment is falling while employment holds, and employers report more competency gaps. A joint review with employers is the cheapest way to test whether the curriculum, the jobs graduates take, or both, explain the pattern before changing the programme.",
        whoDecides: `Faculty of ${p.faculty} leadership and Career Services`,
        level: drop >= 10 ? "High" : drop >= 5 ? "Medium" : "Low",
        evidence: [
          `Degree job-match rate ${YEARS.slice(-3).join(", ")}: ${[a, b, c].map((k) => `${Math.round(k.matchRate)}%`).join(", ")}.`,
          `Employment rate over the same periods stayed at ${[a, b, c].map((k) => `${Math.round(k.employmentRate)}%`).join(", ")}, so the headline rate does not show the change.`,
          `In ${latest}, ${Math.round(c.hiddenRiskRate)}% of employed ${p.short} graduates were mismatched and earning below RM3,000.`,
          `${Math.round(c.readyRate)}% of ${latest} respondents felt ready for work.`,
          employerGapSentence(p.id),
        ],
        detectedAt: `${latest + 1}-01-12`,
        rule: "Degree job-match rate fell in each of the last two reporting periods.",
      });
    }
    const k = m[m.length - 1];
    if (k.hiddenRiskRate >= 25 && !alerts.some((x) => x.programmeId === p.id)) {
      alerts.push({
        id: `alert-hidden-${p.id}`,
        programmeId: p.id,
        title: `${p.short}: many graduates are employed but under-utilised`,
        whatChanged: `${Math.round(k.hiddenRiskRate)}% of employed ${latest} graduates are in jobs that do not use their degree and earn below RM3,000.`,
        whyMatters: "A high employment rate can hide graduates whose degree is not translating into suitable work or adequate pay.",
        suggestedAction: "Interview a sample of affected graduates and review practical learning in the final year.",
        rationale: "The survey shows the size of the group but not the reason. Interviews can show whether graduates lack skills, lack evidence of skills, or face a weak local job market, which need different responses.",
        whoDecides: `Faculty of ${p.faculty} leadership and Career Services`,
        level: k.hiddenRiskRate >= 35 ? "High" : "Medium",
        evidence: [`Employment rate ${Math.round(k.employmentRate)}%, degree job-match rate ${Math.round(k.matchRate)}%.`],
        detectedAt: `${latest + 1}-01-12`,
        rule: "One in four or more employed graduates are mismatched and earn below RM3,000.",
      });
    }
  }
  const order = { High: 0, Medium: 1, Low: 2 };
  return alerts.sort((x, y) => order[x.level] - order[y.level] || kpis(records(y.programmeId, latest)).hiddenRiskRate - kpis(records(x.programmeId, latest)).hiddenRiskRate);
}

/* ---------------- Employer-reported competency gaps ---------------- */

export function employerGapTrend(programmeId: ProgrammeFilter) {
  return YEARS.map((year) => {
    const pts = EMPLOYER_FEEDBACK.filter((f) => f.year === year && (programmeId === "all" || f.programmeId === programmeId));
    const forms = pts.reduce((a, f) => a + f.forms, 0);
    const gapReports = pts.reduce((a, f) => a + f.gapReports, 0);
    return { year, forms, gapReports, rate: pct(gapReports, forms) };
  });
}

function employerGapSentence(programmeId: string) {
  const t = employerGapTrend(programmeId);
  const first = t[0];
  const last = t[t.length - 1];
  return `Employer feedback reporting a competency gap: ${first.gapReports} of ${first.forms} forms in ${first.year} (${Math.round(first.rate)}%), ${last.gapReports} of ${last.forms} in ${last.year} (${Math.round(last.rate)}%).`;
}

/** Combined trend for the risk explanation chart. */
export function riskTrend(programmeId: ProgrammeFilter) {
  const gaps = employerGapTrend(programmeId);
  return YEARS.map((y, i) => {
    const k = kpis(records(programmeId, y));
    return {
      year: String(y),
      "Employment rate": Math.round(k.employmentRate),
      "Degree-job alignment": Math.round(k.matchRate),
      "Employer-reported competency gap": Math.round(gaps[i].rate),
    };
  });
}

/* ---------------- Programme intelligence ---------------- */

export interface ProgrammeRiskRow {
  id: string;
  name: string;
  short: string;
  employment: number;
  alignment: number;
  /** Change in degree-job alignment over the last two reporting periods, in points. */
  alignmentChange: number;
  employerGap: number;
  employerGapChange: number;
  forms: number;
  respondents: number;
  risk: "High" | "Medium" | "Low" | "None";
}

/** One row per programme for the selected year, sorted by risk. */
export function programmeRisk(year: number): ProgrammeRiskRow[] {
  const yi = YEARS.indexOf(year);
  const base = YEARS[Math.max(0, yi - 2)];
  const order = { High: 0, Medium: 1, Low: 2, None: 3 };
  return PROGRAMMES.map((p) => {
    const now = kpis(records(p.id, year));
    const then = kpis(records(p.id, base));
    const gaps = employerGapTrend(p.id);
    const g = gaps[yi];
    const g0 = gaps[Math.max(0, yi - 2)];
    const alert = ALERTS.find((a) => a.programmeId === p.id);
    return {
      id: p.id,
      name: p.name,
      short: p.short,
      employment: now.employmentRate,
      alignment: now.matchRate,
      alignmentChange: now.matchRate - then.matchRate,
      employerGap: g.rate,
      employerGapChange: g.rate - g0.rate,
      forms: g.forms,
      respondents: now.respondents,
      risk: year === YEARS[YEARS.length - 1] && alert ? alert.level : "None",
    } satisfies ProgrammeRiskRow;
  }).sort((a, b) => order[a.risk] - order[b.risk] || a.alignment - b.alignment);
}

export const ALERTS = detectAlerts();
export const ALERT_BY_ID = Object.fromEntries(ALERTS.map((a) => [a.id, a]));
export const programmeName = (id: string) => (id === "all" ? "All programmes" : PROGRAMME_BY_ID[id]?.name ?? id);
