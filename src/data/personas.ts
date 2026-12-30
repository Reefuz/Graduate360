import { LayoutDashboard, BookUser, BadgeCheck, Building, FlaskConical, ShieldCheck, type LucideIcon } from "lucide-react";
import type { Environment, Role } from "@/types";

/** Fictional demo personas. Not real people or institutions. */
export interface Persona {
  role: Role;
  environment: Environment;
  experience: string;
  name: string;
  title: string;
  organisation: string;
  email: string;
  icon: LucideIcon;
  description: string;
  capabilities: string[];
}

export const PERSONAS: Record<Role, Persona> = {
  ceo: {
    role: "ceo",
    environment: "university",
    experience: "CEO Dashboard",
    name: "Prof. Hana Aziz",
    title: "Vice-Chancellor (demo persona)",
    organisation: "Sample University",
    email: "ceo@demo.graduate360.my",
    icon: LayoutDashboard,
    description: "See which programmes are producing graduates who are employed but not achieving meaningful career outcomes, why, what to do and whether it worked.",
    capabilities: ["Executive overview and programme intelligence", "Early warning with evidence", "Risk explanation", "Recommended actions with rationale", "Intervention and before-and-after monitoring"],
  },
  university: {
    role: "university",
    environment: "university",
    experience: "Programme Intelligence",
    name: "Dr. Kamal Hisham",
    title: "Head, Academic Quality Office (demo persona)",
    organisation: "Sample University",
    email: "aqo@demo.graduate360.my",
    icon: Building,
    description: "Understand programme outcomes and skills gaps, and track the interventions that respond to them.",
    capabilities: ["Graduate outcome analytics", "Programme comparison", "Skills gap and employer requirements", "Interventions and lecturer verification", "CSV exports"],
  },
  lab: {
    role: "lab",
    environment: "university",
    experience: "Living Lab",
    name: "Living Lab team",
    title: "Research and design team (demo persona)",
    organisation: "Sample University",
    email: "team@demo.graduate360.my",
    icon: FlaskConical,
    description: "Validate the problem with stakeholders, test interventions and record what was learned, with every record labelled by where it came from.",
    capabilities: ["Graduate, employer and leadership interviews", "Insight board", "Experiment tracker", "Discovery table and decision checklist", "Evidence standards and metric definitions"],
  },
  student: {
    role: "student",
    environment: "graduate",
    experience: "Graduate Skills Passport",
    name: "Aina Sofea",
    title: "Final-year BBA Marketing student (demo persona)",
    organisation: "Sample University",
    email: "aina.sofea@demo.graduate360.my",
    icon: BookUser,
    description: "Prove what you can do with projects, evidence and verification, instead of grades alone.",
    capabilities: ["Project evidence records", "Self-reported, evidenced and verified skills", "Verification requests", "Skills over time", "Shareable profile for employers"],
  },
  employer: {
    role: "employer",
    environment: "employer",
    experience: "Employer Verification",
    name: "Daniel Lim",
    title: "Head of Talent (demo persona)",
    organisation: "Nusa Digital Agency (sample)",
    email: "daniel.lim@demo.graduate360.my",
    icon: BadgeCheck,
    description: "Review real work, verify skills and tell universities which competencies you cannot find.",
    capabilities: ["Verification requests", "Competency feedback", "Transcript versus skills record", "Industry skill requirements", "Collaboration opportunities"],
  },
  admin: {
    role: "admin",
    environment: "administration",
    experience: "Administration",
    name: "Siti Rahman",
    title: "Platform administrator (demo persona)",
    organisation: "Sample University IT and Data Office",
    email: "admin@demo.graduate360.my",
    icon: ShieldCheck,
    description: "Manage accounts and access, govern data and its quality, configure reporting rules and monitor the platform.",
    capabilities: ["User management", "Access control matrix", "Data governance and quality checks", "Configuration", "Monitoring and audit log"],
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  ceo: "CEO",
  university: "Programme Intelligence",
  lab: "Living Lab",
  student: "Graduate",
  employer: "Employer",
  admin: "Administration",
};

export const ENVIRONMENTS: { id: Environment; label: string; description: string; roles: Role[] }[] = [
  { id: "university", label: "University", description: "Leadership, academic quality and the Living Lab team", roles: ["ceo", "university", "lab"] },
  { id: "graduate", label: "Graduate", description: "Students and graduates proving their skills", roles: ["student"] },
  { id: "employer", label: "Employer", description: "Industry partners verifying skills and giving feedback", roles: ["employer"] },
  { id: "administration", label: "Administration", description: "Accounts, access, data governance and monitoring", roles: ["admin"] },
];

export const personaInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && !w.endsWith("."))
    .slice(0, 2)
    .map((w) => w[0])
    .join("") || "G3";
