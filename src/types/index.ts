export type Role = "graduate" | "employer" | "university" | "admin";

/** Display order used by the Demo Access page and the switcher. */
export const ROLES: Role[] = ["graduate", "university", "employer", "admin"];

/** Proficiency scale used by every skill-related feature. */
export type Level = 0 | 1 | 2 | 3 | 4 | 5;
export const LEVEL_LABEL: Record<Level, string> = {
  0: "None",
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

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

export interface Skill {
  id: string;
  name: string;
  type: "technical" | "soft";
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

export interface Employer {
  id: string;
  name: string;
  industry: Industry;
  location: Location;
  size: string;
  registrationNo: string;
  description: string;
  website: string;
  status: "approved" | "pending" | "rejected";
  statusNote?: string;
  active: boolean;
  contactName: string;
  email: string;
  registeredAt: string;
}

export interface University {
  id: string;
  name: string;
  shortName: string;
  location: Location;
  faculties: { name: string; programmes: string[] }[];
  active: boolean;
  contactName: string;
  email: string;
  registeredAt: string;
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

export type ApplicationStatus = "submitted" | "review" | "shortlisted" | "interview" | "offered" | "rejected" | "withdrawn";
export const APPLICATION_LABEL: Record<ApplicationStatus, string> = {
  submitted: "Submitted",
  review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offered: "Offered",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};
export const EMPLOYER_STATUSES: ApplicationStatus[] = ["submitted", "review", "shortlisted", "interview", "offered", "rejected"];

export interface Application {
  id: string;
  jobId: string;
  graduateId: string;
  status: ApplicationStatus;
  coverNote?: string;
  appliedAt: string;
  history: { status: ApplicationStatus; at: string }[];
}

export interface Programme {
  id: string;
  title: string;
  provider: string;
  providerType: "university" | "employer" | "platform";
  providerId?: string;
  skills: { skillId: string; level: Level }[];
  durationWeeks: number;
  hours: number;
  costRM: number;
  mode: "Online" | "In person" | "Hybrid";
  description: string;
  visible: boolean;
  createdAt: string;
}

export interface Enrolment {
  id: string;
  programmeId: string;
  graduateId: string;
  progress: number;
  status: "in_progress" | "completed";
  enrolledAt: string;
  completedAt?: string;
}

export type OpportunityType = "internship" | "trainee" | "industrial_training" | "project" | "training";
export const OPPORTUNITY_LABEL: Record<OpportunityType, string> = {
  internship: "Internship",
  trainee: "Graduate trainee programme",
  industrial_training: "Industrial training",
  project: "Industry project",
  training: "Training opportunity",
};

export interface Opportunity {
  id: string;
  employerId: string;
  type: OpportunityType;
  title: string;
  description: string;
  location: Location;
  durationMonths: number;
  positions: number;
  deadline: string;
  allowanceRM: number;
  requirements: Requirement[];
  status: "open" | "closed";
  visible: boolean;
  createdAt: string;
}

export interface OpportunityApplication {
  id: string;
  opportunityId: string;
  graduateId: string;
  appliedAt: string;
}

export interface Partnership {
  id: string;
  universityId: string;
  employerId: string;
  type: "Internship pipeline" | "Training collaboration" | "Industry project" | "Curriculum advisory";
  status: "active" | "proposed" | "declined";
  initiatedBy: "university" | "employer";
  note: string;
  createdAt: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  role: Role;
  kind: "registration" | "vacancy" | "application" | "programme" | "partnership" | "moderation" | "skill" | "enrolment" | "account" | "career";
  text: string;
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

export interface Milestone {
  id: string;
  title: string;
  category: "Career" | "Skills" | "Financial" | "Education";
  targetDate: string;
  status: "planned" | "in_progress" | "done";
}

export interface SkillHistoryEntry {
  id: string;
  at: string;
  skillId: string;
  from: Level;
  to: Level;
  source: "self_assessment" | "course" | "profile";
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

export interface SavingsGoal {
  title: string;
  target: number;
  saved: number;
  contributions: { id: string; at: string; amount: number }[];
}

export interface Report {
  id: string;
  targetType: "job" | "opportunity";
  targetId: string;
  reason: string;
  reportedBy: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: Role | "all";
  active: boolean;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  registeredAt: string;
}

/** Personal tracker data for the signed-in demo graduate. */
export interface CareerData {
  employment: EmploymentRecord[];
  salaries: SalaryRecord[];
  milestones: Milestone[];
  skillHistory: SkillHistoryEntry[];
  budget: Budget;
  savings: SavingsGoal;
  inflation: Record<string, number>;
  targetPathId: string;
  offeredSalary: number | null;
}
