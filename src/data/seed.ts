import type {
  AlertState,
  AuditEntry,
  DemoUser,
  PlatformSettings,
  AppNotification,
  ChecklistItem,
  CollaborationRecord,
  DiscoveryRow,
  EmployerInterview,
  Experiment,
  GraduateInterview,
  IndustryRequirement,
  Insight,
  Intervention,
  Level,
  LeadershipInterview,
  OwnIdea,
  Project,
  ShowcaseState,
  Student,
} from "@/types";
import { PROJECTS, STUDENTS } from "@/data/passport";
import { DECISION_QUESTIONS, STARTING_ASSUMPTIONS } from "@/data/framework";
import { ALERTS } from "@/lib/metrics";

export interface DemoData {
  ceoFilters: { programmeId: string; year: number };
  students: Student[];
  projects: Project[];
  requirements: IndustryRequirement[];
  alertStates: Record<string, AlertState>;
  interventions: Intervention[];
  experiments: Experiment[];
  graduateInterviews: GraduateInterview[];
  employerInterviews: EmployerInterview[];
  leadershipInterviews: LeadershipInterview[];
  insights: Insight[];
  discovery: DiscoveryRow[];
  checklist: ChecklistItem[];
  ownIdea: OwnIdea;
  collaborations: CollaborationRecord[];
  notifications: AppNotification[];
  showcase: ShowcaseState;
  users: DemoUser[];
  settings: PlatformSettings;
  auditLog: AuditEntry[];
}

const req = (id: string, skillId: string, level: Level, programmeIds: string[], employerId: string, note = ""): IndustryRequirement => ({
  id,
  skillId,
  level,
  programmeIds,
  employerId,
  note,
  addedAt: "2025-11-01",
});

/** SAMPLE employer requirements. Fictional employers, not real partners. */
const REQUIREMENTS: IndustryRequirement[] = [
  req("r1", "analytics", 4, ["mkt", "media"], "e-nusa", "Campaign reporting with clear metrics"),
  req("r2", "seo", 4, ["mkt", "media"], "e-nusa"),
  req("r3", "content", 3, ["mkt", "media"], "e-nusa"),
  req("r4", "dataviz", 3, ["mkt"], "e-nusa"),
  req("r5", "client", 3, ["mkt"], "e-nusa"),
  req("r6", "python", 4, ["cs", "ds"], "e-kirana"),
  req("r7", "sql", 4, ["cs", "ds", "acc"], "e-kirana"),
  req("r8", "dataviz", 4, ["ds", "mkt"], "e-kirana"),
  req("r9", "cloud", 3, ["cs"], "e-kirana"),
  req("r10", "communication", 4, ["ds", "cs"], "e-kirana"),
  req("r11", "simulation", 4, ["mech"], "e-padu"),
  req("r12", "pm", 3, ["mech"], "e-padu"),
  req("r13", "python", 3, ["mech"], "e-padu"),
  req("r14", "audit", 4, ["acc"], "e-amanah"),
  req("r15", "excel", 4, ["acc"], "e-amanah"),
  req("r16", "communication", 4, ["acc"], "e-amanah"),
  req("r17", "analytics", 3, ["mkt"], "e-seri"),
  req("r18", "presentation", 3, ["mkt", "media"], "e-seri"),
];

/**
 * One SAMPLE intervention is already running so the Decision and Action Centre is
 * not empty. The highest-priority alert is left new for a live walkthrough.
 */
function seedActions(): { alertStates: Record<string, AlertState>; interventions: Intervention[]; experiments: Experiment[] } {
  const alertStates: Record<string, AlertState> = Object.fromEntries(ALERTS.map((a) => [a.id, { status: "new", notes: [] } as AlertState]));
  const interventions: Intervention[] = [];
  const experiments: Experiment[] = [];
  const second = ALERTS[1];
  if (second) {
    interventions.push({
      id: "iv-sample-1",
      title: "Industry-briefed final-year project",
      department: "Career Services",
      measure: "Share of final-year students with at least one verified project",
      baseline: "0 of 42 students (SAMPLE)",
      target: "15 of 42 students by end of semester (SAMPLE)",
      startDate: "2026-02-03",
      reviewDate: "2026-05-29",
      status: "in_progress",
      alertId: second.id,
      experimentId: "ex-sample-1",
      source: "ceo",
      sample: true,
    });
    experiments.push({
      id: "ex-sample-1",
      title: "Industry-briefed final-year project",
      hypothesis: "If final-year students complete one employer-briefed project with verification, more of them will report feeling ready for work.",
      risk: second.title,
      targetGroup: "Final-year students in the affected programme",
      intervention: "Replace one assignment with a short employer brief and request verification.",
      owner: "Career Services",
      baseline: "0 of 42 students with a verified project (SAMPLE)",
      target: "15 of 42 by end of semester (SAMPLE)",
      startDate: "2026-02-03",
      endDate: "2026-05-29",
      actualOutcome: "",
      evidence: "",
      learning: "",
      status: "running",
      source: "ceo",
      createdAt: "2026-01-20",
      interventionId: "iv-sample-1",
      sample: true,
    });
    alertStates[second.id] = { status: "intervention", owner: "Career Services", interventionId: "iv-sample-1", notes: [{ at: "2026-01-20", text: "SAMPLE: intervention recorded for demonstration." }] };
  }
  return { alertStates, interventions, experiments };
}

/** SAMPLE accounts for the Administration environment. Fictional people. */
const USERS: DemoUser[] = [
  { id: "u-ceo", name: "Prof. Hana Aziz", email: "ceo@demo.graduate360.my", role: "ceo", organisation: "Sample University", status: "active", lastActive: "2026-02-10" },
  { id: "u-aqo", name: "Dr. Kamal Hisham", email: "aqo@demo.graduate360.my", role: "university", organisation: "Sample University", status: "active", lastActive: "2026-02-09" },
  { id: "u-lab", name: "Living Lab team", email: "team@demo.graduate360.my", role: "lab", organisation: "Sample University", status: "active", lastActive: "2026-02-10" },
  { id: "u-aina", name: "Aina Sofea", email: "aina.sofea@demo.graduate360.my", role: "student", organisation: "Sample University", status: "active", lastActive: "2026-02-08" },
  { id: "u-daniel", name: "Daniel Lim", email: "daniel.lim@demo.graduate360.my", role: "employer", organisation: "Nusa Digital Agency (sample)", status: "active", lastActive: "2026-02-07" },
  { id: "u-admin", name: "Siti Rahman", email: "admin@demo.graduate360.my", role: "admin", organisation: "Sample University IT and Data Office", status: "active", lastActive: "2026-02-10" },
  { id: "u-farid", name: "Farid Osman", email: "farid.osman@demo.graduate360.my", role: "university", organisation: "Faculty of Business (sample)", status: "invited", lastActive: "" },
  { id: "u-mei", name: "Tan Mei Ling", email: "mei.ling@demo.graduate360.my", role: "employer", organisation: "Kirana Analytics (sample)", status: "suspended", lastActive: "2025-11-21" },
];

export const DEFAULT_SETTINGS: PlatformSettings = {
  minCohortSize: 30,
  minEmployerForms: 10,
  interviewRetentionMonths: 12,
  requireOptInSharing: true,
  requireConsentForQuotes: true,
};
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

export function createSeed(): DemoData {
  const { alertStates, interventions, experiments } = seedActions();
  return {
    ceoFilters: { programmeId: "all", year: 2025 },
    students: STUDENTS.map((s) => ({ ...s, selfSkills: { ...s.selfSkills } })),
    projects: PROJECTS.map((p) => ({ ...p, skills: [...p.skills], tools: [...p.tools] })),
    requirements: REQUIREMENTS.map((r) => ({ ...r, programmeIds: [...r.programmeIds] })),
    alertStates,
    interventions,
    experiments,
    // Research records start empty: interviews are never fabricated.
    graduateInterviews: [],
    employerInterviews: [],
    leadershipInterviews: [],
    insights: STARTING_ASSUMPTIONS.map((a, i) => ({ id: `in-${i + 1}`, ...a, quotes: [], status: "assumption", createdAt: "2026-01-05" })),
    discovery: [
      { id: "d-client", perspective: "Client", spokeTo: "", pain: "", feature: "", proof: "" },
      { id: "d-employer", perspective: "Employer", spokeTo: "", pain: "", feature: "", proof: "" },
      { id: "d-ceo", perspective: "University CEO", spokeTo: "", pain: "", feature: "", proof: "" },
    ],
    checklist: DECISION_QUESTIONS.map((q, i) => ({ id: `q-${i + 1}`, question: q, status: "not_started", notes: "" })),
    ownIdea: { title: "", description: "", measure: "" },
    collaborations: [
      { id: "c1", employerId: "e-nusa", programmeId: "mkt", activity: "Guest brief for Digital Marketing course (SAMPLE)", date: "2025-10-08", status: "completed" },
      { id: "c2", employerId: "e-kirana", programmeId: "ds", activity: "Internship placements for 4 students (SAMPLE)", date: "2026-01-15", status: "active" },
      { id: "c3", employerId: "e-padu", programmeId: "mech", activity: "Proposed capstone project co-supervision (SAMPLE)", date: "2026-02-01", status: "proposed" },
    ],
    notifications: [
      { id: "n1", role: "ceo", title: "Hidden risk detected", body: `${ALERTS[0]?.title ?? "A programme"} (SAMPLE DATA).`, href: "/ceo/risks", read: false, createdAt: minutesAgo(30) },
      { id: "n2", role: "employer", title: "Verification request", body: "Nur Farah asked you to verify a brand video series.", href: "/employer/requests", read: false, createdAt: minutesAgo(90) },
      { id: "n3", role: "university", title: "Lecturer verification pending", body: "Arjun Raman submitted a design project for lecturer verification.", href: "/university/verification", read: false, createdAt: minutesAgo(120) },
      { id: "n4", role: "student", title: "Project ready to submit", body: "Your SEO audit has evidence attached. Submit it for verification.", href: "/student/projects", read: false, createdAt: minutesAgo(15) },
      { id: "n6", role: "admin", title: "Account suspended", body: "Tan Mei Ling (employer, SAMPLE) is suspended pending a partner agreement review.", href: "/admin/users", read: false, createdAt: minutesAgo(45) },
      { id: "n5", role: "lab", title: "Interviews not started", body: "0 of 10 graduate interviews recorded. Record consented interviews only.", href: "/lab/interviews", read: false, createdAt: minutesAgo(60) },
    ],
    showcase: { liked: [], saved: [] },
    users: USERS.map((u) => ({ ...u })),
    settings: { ...DEFAULT_SETTINGS },
    auditLog: [],
  };
}
