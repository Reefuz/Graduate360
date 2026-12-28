import type { Role } from "@/types";

/** Fictional demo identities. No real people, companies or institutions. */
export interface Persona {
  role: Role;
  name: string;
  title: string;
  organisation: string;
  email: string;
  initials: string;
  tagline: string;
  highlights: string[];
}

export const PERSONAS: Record<Role, Persona> = {
  graduate: {
    role: "graduate",
    name: "Aisyah Rahman",
    title: "BSc (Hons) Business Analytics, 2025",
    organisation: "Universiti Teknologi Seri Mutiara",
    email: "aisyah.rahman@demo.graduate360.my",
    initials: "AR",
    tagline: "Find roles that fit your degree, close skill gaps and plan your finances.",
    highlights: ["Readiness Score", "Smart job matching", "Skill gap coach", "Salary and savings planner"],
  },
  employer: {
    role: "employer",
    name: "Daniel Lim",
    title: "Head of Talent",
    organisation: "Nusantara Digital Sdn Bhd",
    email: "daniel.lim@demo.graduate360.my",
    initials: "DL",
    tagline: "Post roles, see ranked candidates and shape the talent pipeline.",
    highlights: ["Post and manage vacancies", "Ranked applicants", "Talent recommendations", "Internship programmes"],
  },
  university: {
    role: "university",
    name: "Dr. Nurul Huda",
    title: "Director, Career Centre",
    organisation: "Universiti Teknologi Seri Mutiara",
    email: "nurul.huda@demo.graduate360.my",
    initials: "NH",
    tagline: "Track graduate outcomes, spot skill gaps and partner with industry.",
    highlights: ["Employment analytics", "Skill gap insights", "Industry demand", "Employer partnerships"],
  },
  admin: {
    role: "admin",
    name: "Farid Ismail",
    title: "Platform Administrator",
    organisation: "Graduate360 Operations",
    email: "farid.ismail@demo.graduate360.my",
    initials: "FI",
    tagline: "Oversee users, organisations, listings and platform health.",
    highlights: ["Platform analytics", "User management", "Employer approvals", "Listing moderation"],
  },
};

export const ROLE_LABEL: Record<Role, string> = {
  graduate: "Graduate",
  employer: "Employer",
  university: "University",
  admin: "Administrator",
};
