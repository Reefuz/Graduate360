import type { CareerCategory, Level, Requirement, Skill, StudyField } from "@/types";

/** Skills catalogue shared by every module. */
export const SKILLS: Skill[] = [
  { id: "sql", name: "SQL", type: "technical" },
  { id: "python", name: "Python", type: "technical" },
  { id: "excel", name: "Excel", type: "technical" },
  { id: "powerbi", name: "Power BI", type: "technical" },
  { id: "dataviz", name: "Data Visualisation", type: "technical" },
  { id: "stats", name: "Statistics", type: "technical" },
  { id: "ml", name: "Machine Learning", type: "technical" },
  { id: "javascript", name: "JavaScript", type: "technical" },
  { id: "react", name: "React", type: "technical" },
  { id: "java", name: "Java", type: "technical" },
  { id: "cloud", name: "Cloud (AWS)", type: "technical" },
  { id: "git", name: "Git", type: "technical" },
  { id: "seo", name: "SEO", type: "technical" },
  { id: "social", name: "Social Media Marketing", type: "technical" },
  { id: "ga", name: "Google Analytics", type: "technical" },
  { id: "content", name: "Content Creation", type: "technical" },
  { id: "finmodel", name: "Financial Modelling", type: "technical" },
  { id: "accounting", name: "Accounting", type: "technical" },
  { id: "scm", name: "Supply Chain Management", type: "technical" },
  { id: "autocad", name: "AutoCAD", type: "technical" },
  { id: "plc", name: "PLC Programming", type: "technical" },
  { id: "lean", name: "Lean Six Sigma", type: "technical" },
  { id: "pm", name: "Project Management", type: "technical" },
  { id: "communication", name: "Communication", type: "soft" },
  { id: "teamwork", name: "Teamwork", type: "soft" },
  { id: "problem", name: "Problem Solving", type: "soft" },
  { id: "presentation", name: "Presentation", type: "soft" },
  { id: "leadership", name: "Leadership", type: "soft" },
  { id: "time", name: "Time Management", type: "soft" },
  { id: "adaptability", name: "Adaptability", type: "soft" },
];

export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const skillName = (id: string) => SKILL_BY_ID[id]?.name ?? id;

export const FIELDS: StudyField[] = [
  { id: "data-science", name: "Data Science", group: "computing" },
  { id: "software-eng", name: "Software Engineering", group: "computing" },
  { id: "it", name: "Information Technology", group: "computing" },
  { id: "business-analytics", name: "Business Analytics", group: "business" },
  { id: "marketing", name: "Marketing", group: "business" },
  { id: "finance", name: "Finance & Accounting", group: "business" },
  { id: "logistics", name: "Logistics & Supply Chain", group: "business" },
  { id: "electrical", name: "Electrical & Electronic Engineering", group: "engineering" },
  { id: "mechanical", name: "Mechanical Engineering", group: "engineering" },
  { id: "media", name: "Media & Communication", group: "communication" },
  { id: "biomedical", name: "Biomedical Science", group: "health" },
];
export const FIELD_BY_ID: Record<string, StudyField> = Object.fromEntries(FIELDS.map((f) => [f.id, f]));

/**
 * Closely related fields across groups. Business Analytics sits between
 * business and computing, so data roles treat it as related.
 */
export const RELATED_FIELDS: Record<string, string[]> = {
  "business-analytics": ["data-science", "it", "finance", "marketing"],
  "data-science": ["business-analytics", "it", "software-eng"],
  it: ["software-eng", "data-science", "business-analytics"],
  "software-eng": ["it", "data-science"],
  marketing: ["media", "business-analytics"],
  media: ["marketing"],
  finance: ["business-analytics"],
  logistics: ["business-analytics", "mechanical"],
  electrical: ["mechanical"],
  mechanical: ["electrical", "logistics"],
  biomedical: ["data-science"],
};

export const CATEGORIES: CareerCategory[] = [
  { id: "data", name: "Data & Analytics", industries: ["Technology", "Finance", "Healthcare", "Retail"] },
  { id: "software", name: "Software Engineering", industries: ["Technology", "Finance"] },
  { id: "marketing", name: "Digital Marketing", industries: ["Marketing & Media", "Retail"] },
  { id: "finance", name: "Finance", industries: ["Finance"] },
  { id: "supply", name: "Supply Chain & Operations", industries: ["Logistics", "Retail", "Manufacturing"] },
  { id: "engineering", name: "Engineering", industries: ["Manufacturing", "Energy"] },
  { id: "media", name: "Media & Content", industries: ["Marketing & Media"] },
  { id: "customer", name: "Customer Success", industries: ["Technology", "Retail"] },
];
export const CATEGORY_BY_ID: Record<string, CareerCategory> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export interface CareerPath {
  id: string;
  title: string;
  categoryId: string;
  description: string;
  requirements: Requirement[];
}

const req = (skillId: string, level: Level, importance: Requirement["importance"] = "required"): Requirement => ({
  skillId,
  level,
  importance,
});

/** Target roles used by the skill gap module. */
export const CAREER_PATHS: CareerPath[] = [
  {
    id: "data-analyst",
    title: "Data Analyst",
    categoryId: "data",
    description: "Turns business data into reports, dashboards and decisions.",
    requirements: [req("sql", 4), req("python", 3), req("excel", 4), req("powerbi", 4), req("dataviz", 4), req("communication", 4)],
  },
  {
    id: "bi-analyst",
    title: "Business Intelligence Analyst",
    categoryId: "data",
    description: "Builds the reporting layer and KPIs used by management.",
    requirements: [req("sql", 4), req("powerbi", 4), req("excel", 4), req("dataviz", 4), req("stats", 3), req("presentation", 3)],
  },
  {
    id: "digital-marketing",
    title: "Digital Marketing Executive",
    categoryId: "marketing",
    description: "Plans and measures campaigns across search and social channels.",
    requirements: [req("seo", 4), req("social", 3), req("ga", 4), req("content", 3), req("dataviz", 3), req("communication", 4)],
  },
  {
    id: "software-engineer",
    title: "Graduate Software Engineer",
    categoryId: "software",
    description: "Builds and maintains web applications in a product team.",
    requirements: [req("javascript", 4), req("react", 3), req("git", 3), req("sql", 3), req("problem", 4), req("teamwork", 3)],
  },
  {
    id: "financial-analyst",
    title: "Financial Analyst",
    categoryId: "finance",
    description: "Builds forecasts and analyses financial performance.",
    requirements: [req("finmodel", 4), req("excel", 5), req("accounting", 3), req("powerbi", 3), req("presentation", 3)],
  },
  {
    id: "supply-chain-analyst",
    title: "Supply Chain Analyst",
    categoryId: "supply",
    description: "Optimises inventory, routes and supplier performance.",
    requirements: [req("scm", 4), req("excel", 4), req("sql", 3), req("lean", 3), req("problem", 4)],
  },
];
export const PATH_BY_ID: Record<string, CareerPath> = Object.fromEntries(CAREER_PATHS.map((p) => [p.id, p]));

/** Illustrative salary benchmarks. Fictional prototype figures, not market data. */
export const SALARY_BY_INDUSTRY = [
  { industry: "Technology", min: 3200, median: 4300, max: 6000 },
  { industry: "Finance", min: 3300, median: 4400, max: 6200 },
  { industry: "Energy", min: 3400, median: 4500, max: 6400 },
  { industry: "Manufacturing", min: 2900, median: 3700, max: 5000 },
  { industry: "Healthcare", min: 2800, median: 3500, max: 4800 },
  { industry: "Logistics", min: 2700, median: 3400, max: 4600 },
  { industry: "Marketing & Media", min: 2600, median: 3300, max: 4500 },
  { industry: "Retail", min: 2300, median: 2900, max: 3900 },
];

export const SALARY_BY_TITLE = [
  { title: "Data Analyst", min: 3300, median: 4200, max: 5600 },
  { title: "BI Analyst", min: 3500, median: 4400, max: 5900 },
  { title: "Software Engineer", min: 3800, median: 4800, max: 6500 },
  { title: "Financial Analyst", min: 3400, median: 4300, max: 5800 },
  { title: "Process Engineer", min: 3300, median: 4000, max: 5400 },
  { title: "Supply Chain Analyst", min: 3000, median: 3700, max: 4900 },
  { title: "Digital Marketing Exec", min: 2700, median: 3400, max: 4600 },
  { title: "Retail Operations Exec", min: 2300, median: 2800, max: 3600 },
];

export const SALARY_BY_QUALIFICATION = [
  { level: "Diploma", min: 2000, median: 2600, max: 3400 },
  { level: "Bachelor's", min: 2900, median: 3700, max: 5000 },
  { level: "Master's", min: 3800, median: 4800, max: 6500 },
  { level: "PhD", min: 4800, median: 6000, max: 8000 },
];

/** Illustrative annual inflation assumptions (%), editable by the graduate. Not official CPI. */
export const DEFAULT_INFLATION: Record<string, number> = {
  "2024": 1.8,
  "2025": 2.0,
  "2026": 2.2,
  "2027": 2.3,
};
