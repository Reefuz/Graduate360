/**
 * Demo workspaces, each with its own persona. They group into four environments:
 * University (ceo, university, lab), Graduate (student), Employer and Administration (admin).
 */
export type Role = "ceo" | "student" | "employer" | "university" | "lab" | "admin";
export const ROLES: Role[] = ["ceo", "university", "lab", "student", "employer", "admin"];

export type Environment = "university" | "graduate" | "employer" | "administration";

export type Level = 0 | 1 | 2 | 3 | 4 | 5;
export const LEVEL_LABEL: Record<Level, string> = {
  0: "None",
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

export interface Skill {
  id: string;
  name: string;
  type: "technical" | "soft";
}

export interface Programme {
  id: string;
  name: string;
  short: string;
  faculty: string;
  /** Skills this programme's graduates self-assess in the outcome survey. */
  surveySkills: string[];
}

export const SALARY_BANDS = ["Below RM2,000", "RM2,000 to 2,999", "RM3,000 to 3,999", "RM4,000 to 4,999", "RM5,000 and above"] as const;
export type SalaryBand = (typeof SALARY_BANDS)[number];

/** One SAMPLE graduate outcome survey response. Static fictional data. */
export interface OutcomeRecord {
  id: string;
  programmeId: string;
  year: number;
  employed: boolean;
  /** Current job uses the degree (self-reported). Only meaningful when employed. */
  matched: boolean;
  salaryBand: SalaryBand | null;
  readyForWork: boolean;
  /** 1 to 5 */
  satisfaction: number;
  wouldChooseAgain: boolean;
  skills: Record<string, Level>;
}

export interface SampleEmployer {
  id: string;
  name: string;
  sector: string;
}

/** A competency an employer says it needs. Editable in the Employer portal. */
export interface IndustryRequirement {
  id: string;
  skillId: string;
  level: Level;
  programmeIds: string[];
  employerId: string;
  note: string;
  addedAt: string;
}

export interface CompetencyRatings {
  technical: number;
  problemSolving: number;
  communication: number;
  teamwork: number;
  execution: number;
}
export const COMPETENCY_LABEL: Record<keyof CompetencyRatings, string> = {
  technical: "Technical competence",
  problemSolving: "Problem-solving",
  communication: "Communication",
  teamwork: "Teamwork",
  execution: "Practical execution",
};

export type ProjectStatus = "draft" | "pending" | "changes_requested" | "verified";
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  draft: "Not submitted",
  pending: "Awaiting verification",
  changes_requested: "Changes requested",
  verified: "Verified",
};

export interface Verification {
  reviewer: string;
  organisation: string;
  at: string;
  ratings: CompetencyRatings;
  comment: string;
  /** Seeded sample verifications are marked so they are never shown as real. */
  sample: boolean;
}

export interface Project {
  id: string;
  studentId: string;
  title: string;
  description: string;
  role: string;
  skills: string[];
  tools: string[];
  evidenceUrl: string;
  /** Optional short clip (YouTube, Vimeo or an .mp4 link) shown in the Showcase feed. SAMPLE DATA. */
  videoUrl?: string;
  verifierType: "lecturer" | "employer";
  /** For employer verifiers: the sample employer id. For lecturers: a name. */
  verifierEmployerId?: string;
  verifierName: string;
  dateCompleted: string;
  status: ProjectStatus;
  submittedAt?: string;
  feedback?: string;
  verification?: Verification;
}

export interface Student {
  id: string;
  name: string;
  programmeId: string;
  year: string;
  headline: string;
  selfSkills: Record<string, Level>;
  shareWithEmployers: boolean;
}

export type AlertStatus = "new" | "under_review" | "intervention" | "completed";
export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  new: "New",
  under_review: "Under review",
  intervention: "Intervention in progress",
  completed: "Intervention completed",
};

export interface Intervention {
  id: string;
  title: string;
  department: string;
  measure: string;
  baseline: string;
  target: string;
  startDate: string;
  reviewDate: string;
  status: "planned" | "in_progress" | "completed";
  actual?: string;
  outcomeNote?: string;
  alertId?: string;
  experimentId?: string;
  source: "ceo" | "university";
  /** Seeded example, shown with a SAMPLE DATA label. */
  sample?: boolean;
}

/** State of a detected alert. The detection itself is computed from data. */
export interface AlertState {
  status: AlertStatus;
  owner?: string;
  interventionId?: string;
  notes: { at: string; text: string }[];
}

export interface Experiment {
  id: string;
  title: string;
  hypothesis: string;
  risk: string;
  targetGroup: string;
  intervention: string;
  owner: string;
  baseline: string;
  target: string;
  startDate: string;
  endDate: string;
  actualOutcome: string;
  evidence: string;
  learning: string;
  status: "planned" | "running" | "completed";
  source: "lab" | "ceo" | "university";
  createdAt: string;
  interventionId?: string;
  sample?: boolean;
}

export type ConsentStatus = "given" | "pending" | "withdrawn";

export interface GraduateInterview {
  id: string;
  code: string;
  programmeId: string;
  graduationYear: string;
  employmentStatus: "employed" | "unemployed" | "further_study" | "self_employed";
  jobUsesDegree: "yes" | "partly" | "no" | "na";
  salaryBand: SalaryBand | "";
  answer: string;
  challenge: string;
  observations: string;
  consent: ConsentStatus;
  recordedAt: string;
}

export interface EmployerInterview {
  id: string;
  code: string;
  sector: string;
  hardToFind: string;
  failReasons: string;
  trustRequirements: string;
  verificationInterest: "high" | "medium" | "low" | "unsure";
  collaboration: string;
  consent: ConsentStatus;
  recordedAt: string;
}

export interface LeadershipInterview {
  id: string;
  code: string;
  roleTitle: string;
  currentMeasurement: string;
  hiddenRisks: string;
  challenges: string;
  willingness: "yes" | "maybe" | "no";
  proposedInterventions: string;
  consent: ConsentStatus;
  recordedAt: string;
}

export type Perspective = "client" | "employer" | "ceo";
export const PERSPECTIVE_LABEL: Record<Perspective, string> = { client: "Client", employer: "Employer", ceo: "University CEO" };

export interface Insight {
  id: string;
  title: string;
  painGroup: string;
  perspectives: Perspective[];
  /** Quotes only from recorded, consented interviews. */
  quotes: { interviewId: string; text: string }[];
  status: "assumption" | "validated" | "invalidated";
  createdAt: string;
}

export interface DiscoveryRow {
  id: string;
  perspective: string;
  spokeTo: string;
  pain: string;
  feature: string;
  proof: string;
}

export type ChecklistStatus = "not_started" | "in_progress" | "answered";
export interface ChecklistItem {
  id: string;
  question: string;
  status: ChecklistStatus;
  notes: string;
}

export interface OwnIdea {
  title: string;
  description: string;
  measure: string;
  experimentId?: string;
}

export interface CollaborationRecord {
  id: string;
  employerId: string;
  programmeId: string;
  activity: string;
  date: string;
  status: "proposed" | "active" | "completed";
}

/** A fictional platform account managed in the Administration environment. */
export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organisation: string;
  status: "active" | "invited" | "suspended";
  lastActive: string;
}

/** Platform configuration editable by administrators. */
export interface PlatformSettings {
  /** Rates for a cohort smaller than this are flagged as unreliable. */
  minCohortSize: number;
  /** Employer gap rates from fewer forms than this are flagged as unreliable. */
  minEmployerForms: number;
  /** Months before interview records should be reviewed for deletion. */
  interviewRetentionMonths: number;
  /** Employers only see graduates who opted in to sharing. Always on. */
  requireOptInSharing: true;
  /** Insight quotes require recorded consent. Always on. */
  requireConsentForQuotes: true;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
}

/** Per-browser reactions in the Showcase feed. Project ids. */
export interface ShowcaseState {
  liked: string[];
  saved: string[];
}

export interface AppNotification {
  id: string;
  role: Role;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
}

/* -------------------------------------------------------------------------- */
/* Graduate360 verification backend types (add-on)                           */
/* Added to support the curated verification backend (src/lib/** and          */
/* src/app/api/**). These are additive: no existing types were modified.     */
/* -------------------------------------------------------------------------- */

export type EducationLevel = "diploma" | "bachelor" | "master" | "phd";
export const EDUCATION_LABEL: Record<EducationLevel, string> = {
  diploma: "Diploma",
  bachelor: "Bachelor's degree",
  master: "Master's degree",
  phd: "PhD",
};
export const EDUCATION_RANK: Record<EducationLevel, number> = { diploma: 1, bachelor: 2, master: 3, phd: 4 };

export type EmploymentStatus = "employed" | "underemployed" | "seeking" | "unemployed" | "further_study";
export const EMPLOYMENT_LABEL: Record<EmploymentStatus, string> = {
  employed: "Employed",
  underemployed: "Underemployed",
  seeking: "Seeking employment",
  unemployed: "Unemployed",
  further_study: "Further studies",
};

export type EmploymentType = "Full-time" | "Contract" | "Part-time" | "Graduate trainee" | "Internship";
export const EMPLOYMENT_TYPES: EmploymentType[] = ["Full-time", "Contract", "Part-time", "Graduate trainee", "Internship"];

export type Location = "Kuala Lumpur" | "Selangor" | "Penang" | "Johor Bahru";
export const LOCATIONS: Location[] = ["Kuala Lumpur", "Selangor", "Penang", "Johor Bahru"];

export type Industry =
  | "Technology"
  | "Finance"
  | "Logistics"
  | "Manufacturing"
  | "Healthcare"
  | "Marketing & Media"
  | "Retail"
  | "Energy";
export const INDUSTRIES: Industry[] = [
  "Technology",
  "Finance",
  "Logistics",
  "Manufacturing",
  "Healthcare",
  "Marketing & Media",
  "Retail",
  "Energy",
];

export interface Requirement {
  skillId: string;
  level: Level;
  importance: "required" | "preferred";
}

export interface Graduate {
  id: string;
  name: string;
  universityId: string;
  faculty: string;
  programme: string;
  fieldId: string;
  level: EducationLevel;
  graduationYear: number;
  cgpa: number;
  location: Location;
  skills: Record<string, Level>;
  experienceMonths: number;
  interests: string[];
  employmentStatus: EmploymentStatus;
  currentTitle?: string;
  currentEmployer?: string;
  currentSalary: number | null;
  expectedSalary: number;
  active: boolean;
  discoverable: boolean;
  bio?: string;
  avatar?: string;
  resumeName?: string;
  email: string;
  registeredAt: string;
}

export interface StudyField {
  id: string;
  name: string;
  group: "computing" | "business" | "engineering" | "communication" | "health";
}

export interface CareerCategory {
  id: string;
  name: string;
  industries: Industry[];
}

export interface Budget {
  income: number;
  rent: number;
  food: number;
  transport: number;
  utilities: number;
  other: number;
  savingsCommitment: number;
}

export interface EmploymentRecord {
  id: string;
  title: string;
  employer: string;
  type: EmploymentType;
  start: string;
  end?: string;
  fieldRelevant: boolean;
}

export interface SalaryRecord {
  id: string;
  date: string;
  amount: number;
  note: string;
}

export interface Job {
  id: string;
  employerId: string;
  title: string;
  department: string;
  industry: Industry;
  categoryId: string;
  location: Location;
  employmentType: EmploymentType;
  salaryMin: number;
  salaryMax: number;
  minEducation: EducationLevel;
  fieldIds: string[];
  minExperienceMonths: number;
  requirements: Requirement[];
  description: string;
  status: "published" | "paused" | "draft";
  moderation: "approved" | "pending" | "rejected" | "suspended";
  moderationNote?: string;
  postedAt: string;
}
