import type { Programme, SampleEmployer, Skill } from "@/types";

/**
 * SAMPLE DATA. A fictional institution called "Sample University". Programmes,
 * employers and skills are illustrative and do not represent any real
 * university, company or partnership.
 */
export const INSTITUTION_NAME = "Sample University";

export const SKILLS: Skill[] = [
  { id: "python", name: "Python", type: "technical" },
  { id: "sql", name: "SQL", type: "technical" },
  { id: "dataviz", name: "Data Visualisation", type: "technical" },
  { id: "ml", name: "Machine Learning", type: "technical" },
  { id: "webdev", name: "Web Development", type: "technical" },
  { id: "cloud", name: "Cloud Fundamentals", type: "technical" },
  { id: "analytics", name: "Digital Analytics", type: "technical" },
  { id: "seo", name: "SEO and Search Marketing", type: "technical" },
  { id: "content", name: "Content Strategy", type: "technical" },
  { id: "excel", name: "Spreadsheet Modelling", type: "technical" },
  { id: "accounting", name: "Financial Reporting", type: "technical" },
  { id: "audit", name: "Audit and Compliance", type: "technical" },
  { id: "cad", name: "CAD Design", type: "technical" },
  { id: "simulation", name: "Engineering Simulation", type: "technical" },
  { id: "pm", name: "Project Management", type: "technical" },
  { id: "video", name: "Video Production", type: "technical" },
  { id: "communication", name: "Communication", type: "soft" },
  { id: "problem", name: "Problem-solving", type: "soft" },
  { id: "teamwork", name: "Teamwork", type: "soft" },
  { id: "presentation", name: "Presentation", type: "soft" },
  { id: "client", name: "Client Management", type: "soft" },
];

export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const skillName = (id: string) => SKILL_BY_ID[id]?.name ?? id;

export const PROGRAMMES: Programme[] = [
  { id: "cs", name: "BSc Computer Science", short: "Comp. Sci.", faculty: "Computing", surveySkills: ["python", "webdev", "sql", "cloud", "problem", "teamwork", "communication"] },
  { id: "ds", name: "BSc Data Science", short: "Data Science", faculty: "Computing", surveySkills: ["python", "sql", "dataviz", "ml", "problem", "communication", "presentation"] },
  { id: "mkt", name: "BBA Marketing", short: "Marketing", faculty: "Business", surveySkills: ["analytics", "seo", "content", "dataviz", "communication", "client", "presentation"] },
  { id: "acc", name: "Bachelor of Accounting", short: "Accounting", faculty: "Business", surveySkills: ["accounting", "audit", "excel", "sql", "communication", "problem"] },
  { id: "mech", name: "BEng Mechanical Engineering", short: "Mech. Eng.", faculty: "Engineering", surveySkills: ["cad", "simulation", "pm", "python", "problem", "teamwork"] },
  { id: "media", name: "BA Media and Communication", short: "Media", faculty: "Communication", surveySkills: ["video", "content", "seo", "analytics", "communication", "presentation", "teamwork"] },
];
export const PROGRAMME_BY_ID: Record<string, Programme> = Object.fromEntries(PROGRAMMES.map((p) => [p.id, p]));
export const FACULTIES = [...new Set(PROGRAMMES.map((p) => p.faculty))];

/** Reporting periods (graduating cohort surveyed about one year later). */
export const YEARS = [2022, 2023, 2024, 2025];

/** Fictional sample employers. Not actual partners of any institution. */
export const EMPLOYERS: SampleEmployer[] = [
  { id: "e-nusa", name: "Nusa Digital Agency (sample)", sector: "Marketing and media" },
  { id: "e-kirana", name: "Kirana Analytics (sample)", sector: "Technology and data" },
  { id: "e-padu", name: "Padu Engineering Works (sample)", sector: "Manufacturing and engineering" },
  { id: "e-amanah", name: "Amanah Audit Partners (sample)", sector: "Professional services" },
  { id: "e-seri", name: "Seri Retail Group (sample)", sector: "Retail" },
];
export const EMPLOYER_BY_ID: Record<string, SampleEmployer> = Object.fromEntries(EMPLOYERS.map((e) => [e.id, e]));

/** Departments that can own an action. */
export const DEPARTMENTS = [
  "Faculty of Business leadership",
  "Faculty of Computing leadership",
  "Faculty of Engineering leadership",
  "Faculty of Communication leadership",
  "Career Services",
  "Academic Quality Office",
  "Industry Relations Office",
  "Student Affairs",
];
