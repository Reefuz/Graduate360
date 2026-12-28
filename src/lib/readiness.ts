import { SKILL_BY_ID } from "@/data/catalogue";
import type { Graduate } from "@/types";

/**
 * Graduate Readiness Score: a guidance indicator, not a prediction of employment.
 *
 *   overall = 0.25 × academic + 0.35 × skills + 0.20 × experience + 0.20 × preparation
 */
export const READINESS_WEIGHTS = { academic: 0.25, skills: 0.35, experience: 0.2, preparation: 0.2 } as const;

const LEVEL_BASE = { diploma: 55, bachelor: 65, master: 75, phd: 80 } as const;

export interface ReadinessContext {
  /** Profile completion percentage (0 to 100). */
  profileCompletion: number;
  hasResume: boolean;
  completedCourses: number;
  applications: number;
  activeMilestones: number;
}

export interface PrepCheck {
  label: string;
  action: string;
  done: boolean;
  href: string;
}

export interface Suggestion {
  text: string;
  component: "academic" | "skills" | "experience" | "preparation";
  gain: number;
  href: string;
}

export interface Readiness {
  overall: number;
  academic: number;
  skills: number;
  experience: number;
  preparation: number;
  technical: number;
  soft: number;
  checks: PrepCheck[];
  strengths: string[];
  improvements: string[];
  suggestions: Suggestion[];
}

export const COMPONENT_LABEL = {
  academic: "Academic qualification",
  skills: "Skills competency",
  experience: "Work experience",
  preparation: "Career preparation",
} as const;

function mean(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function computeReadiness(g: Graduate, ctx: ReadinessContext): Readiness {
  const academic = Math.min(100, LEVEL_BASE[g.level] + (g.cgpa / 4) * 20);

  const entries = Object.entries(g.skills).filter(([, l]) => l > 0);
  const tech = entries.filter(([id]) => SKILL_BY_ID[id]?.type === "technical").map(([, l]) => l);
  const soft = entries.filter(([id]) => SKILL_BY_ID[id]?.type === "soft").map(([, l]) => l);
  const technical = (mean(tech) / 5) * 100 * Math.min(1, tech.length / 6);
  const softScore = (mean(soft) / 5) * 100 * Math.min(1, soft.length / 4);
  const skills = 0.7 * technical + 0.3 * softScore;

  const experience = Math.min(100, (100 * g.experienceMonths) / 24);

  const checks: PrepCheck[] = [
    { label: "Resume uploaded", action: "Upload your resume", done: ctx.hasResume, href: "/graduate/profile" },
    { label: "Profile at least 80% complete", action: "Complete your profile to 80%", done: ctx.profileCompletion >= 80, href: "/graduate/profile" },
    { label: "Completed a course or certificate", action: "Complete a course or certificate", done: ctx.completedCourses > 0, href: "/graduate/learning" },
    { label: "Applied to at least one role", action: "Apply to a matching role", done: ctx.applications > 0, href: "/graduate/jobs" },
    { label: "Active career milestone and interests set", action: "Set an active career milestone", done: ctx.activeMilestones > 0 && g.interests.length > 0, href: "/graduate/career" },
  ];
  const preparation = checks.filter((c) => c.done).length * 20;

  const overall =
    READINESS_WEIGHTS.academic * academic +
    READINESS_WEIGHTS.skills * skills +
    READINESS_WEIGHTS.experience * experience +
    READINESS_WEIGHTS.preparation * preparation;

  const comps = { academic, skills, experience, preparation };
  const strengths = (Object.keys(comps) as (keyof typeof comps)[]).filter((k) => comps[k] >= 75).map((k) => COMPONENT_LABEL[k]);
  const improvements = (Object.keys(comps) as (keyof typeof comps)[])
    .filter((k) => comps[k] < 70)
    .map((k) => COMPONENT_LABEL[k]);

  const suggestions: Suggestion[] = [];
  for (const c of checks) {
    if (!c.done) {
      suggestions.push({
        text: c.action,
        component: "preparation",
        gain: READINESS_WEIGHTS.preparation * 20,
        href: c.href,
      });
    }
  }
  if (tech.length < 6) {
    const add = 6 - tech.length;
    suggestions.push({
      text: `Add ${add} more technical skill${add > 1 ? "s" : ""} to your profile`,
      component: "skills",
      gain: READINESS_WEIGHTS.skills * 0.7 * ((mean(tech) / 5) * 100) * (add / 6),
      href: "/graduate/profile",
    });
  }
  const weakest = tech.length ? entries.filter(([id]) => SKILL_BY_ID[id]?.type === "technical").sort((a, b) => a[1] - b[1])[0] : null;
  if (weakest && weakest[1] < 4) {
    const gain = READINESS_WEIGHTS.skills * 0.7 * ((((4 - weakest[1]) / tech.length) / 5) * 100) * Math.min(1, tech.length / 6);
    suggestions.push({
      text: `Raise ${SKILL_BY_ID[weakest[0]].name} from level ${weakest[1]} to 4`,
      component: "skills",
      gain,
      href: "/graduate/skills",
    });
  }
  if (experience < 100) {
    suggestions.push({
      text: "Gain experience through an internship or trainee programme",
      component: "experience",
      gain: READINESS_WEIGHTS.experience * Math.min(100 - experience, 25),
      href: "/graduate/learning",
    });
  }
  suggestions.sort((a, b) => b.gain - a.gain);

  return {
    overall: Math.round(overall),
    academic: Math.round(academic),
    skills: Math.round(skills),
    experience: Math.round(experience),
    preparation,
    technical: Math.round(technical),
    soft: Math.round(softScore),
    checks,
    strengths,
    improvements,
    suggestions: suggestions.slice(0, 4),
  };
}

/**
 * Readiness for graduates other than the signed-in demo user, where we only
 * hold summary data. Preparation is estimated from profile signals.
 */
export function estimateReadiness(g: Graduate): number {
  const ctx: ReadinessContext = {
    profileCompletion: 85,
    hasResume: true,
    completedCourses: g.cgpa > 3.2 ? 1 : 0,
    applications: g.employmentStatus === "employed" ? 0 : 1,
    activeMilestones: g.interests.length > 0 ? 1 : 0,
  };
  return computeReadiness(g, ctx).overall;
}

export const READINESS_BANDS = [
  { label: "Below 50", min: 0, max: 49 },
  { label: "50 to 64", min: 50, max: 64 },
  { label: "65 to 79", min: 65, max: 79 },
  { label: "80 and above", min: 80, max: 100 },
];
