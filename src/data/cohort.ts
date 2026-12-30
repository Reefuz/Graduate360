import type { Level, OutcomeRecord, SalaryBand } from "@/types";
import { PROGRAMMES, YEARS } from "@/data/institution";

/**
 * SAMPLE DATA. Fictional graduate outcome survey responses for "Sample University".
 *
 * Counts are set per programme and year so the headline rates are stable and
 * tell a clear demo story (for example, Marketing degree-job match falls across
 * consecutive periods while its employment rate stays high). A fixed-seed
 * generator varies only salary, satisfaction and skill self-ratings.
 * None of this describes a real institution.
 */

interface Profile {
  employment: number[];
  match: number[];
  ready: number[];
  salaryMatched: number;
  salaryMismatched: number;
  skills: Record<string, number>;
}

const PROFILES: Record<string, Profile> = {
  cs: { employment: [92, 93, 91, 92], match: [80, 82, 81, 83], ready: [30, 32, 31, 34], salaryMatched: 4200, salaryMismatched: 2400, skills: { python: 3.6, webdev: 3.4, sql: 3.1, cloud: 2.2, problem: 3.4, teamwork: 3.5, communication: 3.0 } },
  ds: { employment: [90, 91, 92, 90], match: [82, 78, 79, 80], ready: [28, 29, 31, 30], salaryMatched: 4100, salaryMismatched: 2500, skills: { python: 3.7, sql: 3.3, dataviz: 3.0, ml: 2.6, problem: 3.4, communication: 2.9, presentation: 2.7 } },
  mkt: { employment: [91, 92, 93, 94], match: [66, 63, 56, 49], ready: [24, 22, 20, 17], salaryMatched: 3300, salaryMismatched: 1900, skills: { analytics: 2.1, seo: 2.3, content: 3.4, dataviz: 2.0, communication: 3.6, client: 2.7, presentation: 3.3 } },
  acc: { employment: [93, 94, 93, 94], match: [84, 85, 86, 85], ready: [27, 28, 30, 31], salaryMatched: 3600, salaryMismatched: 2300, skills: { accounting: 3.8, audit: 3.2, excel: 3.4, sql: 1.8, communication: 3.1, problem: 3.2 } },
  mech: { employment: [88, 89, 88, 90], match: [72, 74, 69, 64], ready: [22, 24, 23, 21], salaryMatched: 3900, salaryMismatched: 2300, skills: { cad: 3.5, simulation: 2.6, pm: 2.2, python: 1.9, problem: 3.5, teamwork: 3.4 } },
  media: { employment: [86, 87, 88, 89], match: [58, 57, 55, 49], ready: [20, 21, 19, 18], salaryMatched: 3000, salaryMismatched: 1800, skills: { video: 3.5, content: 3.4, seo: 2.0, analytics: 1.8, communication: 3.6, presentation: 3.4, teamwork: 3.5 } },
};

const RESPONDENTS = 50;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function band(amount: number): SalaryBand {
  if (amount < 2000) return "Below RM2,000";
  if (amount < 3000) return "RM2,000 to 2,999";
  if (amount < 4000) return "RM3,000 to 3,999";
  if (amount < 5000) return "RM4,000 to 4,999";
  return "RM5,000 and above";
}

function generate(): OutcomeRecord[] {
  const out: OutcomeRecord[] = [];
  PROGRAMMES.forEach((p, pi) => {
    const prof = PROFILES[p.id];
    YEARS.forEach((year, yi) => {
      const rand = mulberry32(1000 + pi * 37 + yi * 101);
      const employedN = Math.round((RESPONDENTS * prof.employment[yi]) / 100);
      const matchedN = Math.round((employedN * prof.match[yi]) / 100);
      const readyN = Math.round((RESPONDENTS * prof.ready[yi]) / 100);
      // Readiness is more common among matched graduates.
      const readyMatched = Math.min(matchedN, Math.round(readyN * 0.75));
      const readyOther = readyN - readyMatched;
      for (let i = 0; i < RESPONDENTS; i++) {
        const employed = i < employedN;
        const matched = i < matchedN;
        const readyForWork = matched ? i < readyMatched : i >= matchedN && i < matchedN + readyOther;
        const salary = employed
          ? (matched ? prof.salaryMatched : prof.salaryMismatched) * (0.72 + rand() * 0.6) + yi * 60
          : null;
        const satisfaction = Math.max(1, Math.min(5, Math.round((matched ? 3.9 : employed ? 2.8 : 2.4) + (rand() - 0.5) * 1.8)));
        const chooseRoll = rand();
        const wouldChooseAgain = matched ? chooseRoll < 0.8 : employed ? chooseRoll < 0.45 : chooseRoll < 0.35;
        const skills: Record<string, Level> = {};
        for (const [id, base] of Object.entries(prof.skills)) {
          const v = Math.round(base + (matched ? 0.4 : -0.2) + (rand() - 0.5) * 1.6);
          skills[id] = Math.max(1, Math.min(5, v)) as Level;
        }
        out.push({
          id: `o-${p.id}-${year}-${i}`,
          programmeId: p.id,
          year,
          employed,
          matched: employed && matched,
          salaryBand: salary === null ? null : band(salary),
          readyForWork,
          satisfaction,
          wouldChooseAgain,
          skills,
        });
      }
    });
  });
  return out;
}

export const OUTCOMES: OutcomeRecord[] = generate();
export const RESPONDENTS_PER_COHORT = RESPONDENTS;

/**
 * SAMPLE DATA. Fictional employer feedback records per programme and graduating
 * cohort: how many structured feedback forms were received, and how many reported
 * at least one required competency below the expected level. Marketing is the
 * simulated early-warning scenario: gap reports rise while employment stays high.
 */
const FEEDBACK: Record<string, { forms: number[]; gaps: number[] }> = {
  cs: { forms: [16, 18, 17, 19], gaps: [4, 4, 4, 4] },
  ds: { forms: [12, 13, 14, 14], gaps: [3, 3, 4, 3] },
  mkt: { forms: [18, 20, 22, 24], gaps: [4, 6, 8, 11] },
  acc: { forms: [15, 15, 16, 17], gaps: [3, 3, 3, 3] },
  mech: { forms: [11, 12, 12, 13], gaps: [3, 3, 4, 4] },
  media: { forms: [9, 10, 10, 11], gaps: [3, 3, 3, 4] },
};

export interface EmployerFeedbackPoint {
  programmeId: string;
  year: number;
  forms: number;
  gapReports: number;
}

export const EMPLOYER_FEEDBACK: EmployerFeedbackPoint[] = PROGRAMMES.flatMap((p) =>
  YEARS.map((year, yi) => ({ programmeId: p.id, year, forms: FEEDBACK[p.id].forms[yi], gapReports: FEEDBACK[p.id].gaps[yi] })),
);
