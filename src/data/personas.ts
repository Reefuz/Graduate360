import { LayoutDashboard, BookUser, BadgeCheck, Building, FlaskConical, type LucideIcon } from "lucide-react";
import type { Role } from "@/types";

/** Fictional demo personas. Not real people or institutions. */
export interface Persona {
  role: Role;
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
    experience: "CEO Living Lab Dashboard",
    name: "Prof. Hana Aziz",
    title: "Vice-Chancellor (demo persona)",
    organisation: "Sample University",
    email: "ceo@demo.lebihcukup.my",
    icon: LayoutDashboard,
    description: "See within seconds whether education is translating into well-matched, sustainable outcomes, and what is being done about hidden risks.",
    capabilities: ["Key measures by programme and year", "Skills gap intelligence", "Hidden risk alerts with owners", "Decision and action centre", "Quality education feedback loop"],
  },
  student: {
    role: "student",
    experience: "Graduate Skills Passport",
    name: "Aina Sofea",
    title: "Final-year BBA Marketing student (demo persona)",
    organisation: "Sample University",
    email: "aina.sofea@demo.lebihcukup.my",
    icon: BookUser,
    description: "Prove what you can do with projects, evidence and verification, instead of grades alone.",
    capabilities: ["Project evidence records", "Self-reported, evidenced and verified skills", "Verification requests", "Skills over time", "Shareable profile for employers"],
  },
  employer: {
    role: "employer",
    experience: "Employer Verification Portal",
    name: "Daniel Lim",
    title: "Head of Talent (demo persona)",
    organisation: "Nusa Digital Agency (sample)",
    email: "daniel.lim@demo.lebihcukup.my",
    icon: BadgeCheck,
    description: "Review real work, verify skills and tell universities which competencies you cannot find.",
    capabilities: ["Verification requests", "Competency feedback", "Transcript versus skills record", "Industry skill requirements", "Collaboration opportunities"],
  },
  university: {
    role: "university",
    experience: "University Programme Intelligence",
    name: "Dr. Kamal Hisham",
    title: "Head, Academic Quality Office (demo persona)",
    organisation: "Sample University",
    email: "aqo@demo.lebihcukup.my",
    icon: Building,
    description: "Understand programme outcomes and skills gaps, and track the interventions that respond to them.",
    capabilities: ["Graduate outcome analytics", "Programme comparison", "Skills gap and employer requirements", "Interventions and lecturer verification", "CSV exports"],
  },
  lab: {
    role: "lab",
    experience: "Living Lab Experiments",
    name: "Living Lab team",
    title: "Research and design team (demo persona)",
    organisation: "Lebih Cukup Living Lab",
    email: "team@demo.lebihcukup.my",
    icon: FlaskConical,
    description: "Prove the problem with stakeholders, test interventions and record what was learned within one semester.",
    capabilities: ["Graduate, employer and leadership interviews", "Insight board", "Experiment tracker", "Stakeholder discovery table", "Team decision checklist"],
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  ceo: "CEO",
  student: "Student",
  employer: "Employer",
  university: "University",
  lab: "Living Lab team",
};

export const personaInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && !w.endsWith("."))
    .slice(0, 2)
    .map((w) => w[0])
    .join("") || "LL";
