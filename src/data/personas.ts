import type { Role } from "@/types";

/** Fictional demo identities. No real people, companies or institutions. */
export interface Persona {
  role: Role;
  name: string;
  title: string;
  organisation: string;
  email: string;
  description: string;
  capabilities: string[];
}

export const PERSONAS: Record<Role, Persona> = {
  graduate: {
    role: "graduate",
    name: "Aisyah Rahman",
    title: "BSc Business Analytics, class of 2025",
    organisation: "Universiti Teknologi Seri Mutiara",
    email: "aisyah.rahman@demo.graduate360.my",
    description: "A recent graduate working outside her field who wants an analyst role.",
    capabilities: ["Graduate Readiness Score", "Job matching with reasons", "Skill gap and learning", "Salary and budget planner", "Career and savings tracker"],
  },
  university: {
    role: "university",
    name: "Dr. Nurul Huda",
    title: "Director, Career Centre",
    organisation: "Universiti Teknologi Seri Mutiara",
    email: "nurul.huda@demo.graduate360.my",
    description: "Monitors graduate outcomes and works with industry partners.",
    capabilities: ["Employability analytics", "Graduate directory", "Skill gap intelligence", "Industry partnerships", "CSV reports"],
  },
  employer: {
    role: "employer",
    name: "Daniel Lim",
    title: "Head of Talent",
    organisation: "Nusantara Digital Sdn Bhd",
    email: "daniel.lim@demo.graduate360.my",
    description: "Hires graduate analysts and engineers and runs the internship scheme.",
    capabilities: ["Vacancy management", "Candidate discovery", "Explained candidate matching", "Applicant pipeline", "University collaboration"],
  },
  admin: {
    role: "admin",
    name: "Farid Ismail",
    title: "Platform Administrator",
    organisation: "Graduate360 Operations",
    email: "farid.ismail@demo.graduate360.my",
    description: "Oversees accounts, listings and the health of the whole ecosystem.",
    capabilities: ["Platform overview", "User and employer management", "Listing moderation", "Content management", "National insights"],
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  graduate: "Graduate",
  employer: "Employer",
  university: "University",
  admin: "Administrator",
};

export const personaInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && !w.endsWith("."))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
