import {
  LayoutDashboard,
  UserRound,
  BriefcaseBusiness,
  ClipboardList,
  Target,
  GraduationCap,
  Wallet,
  TrendingUp,
  Bell,
  FileText,
  Users,
  Sparkles,
  Inbox,
  Handshake,
  Building2,
  BarChart3,
  Contact,
  Puzzle,
  BookOpen,
  FileSpreadsheet,
  ShieldCheck,
  ListChecks,
  Megaphone,
  Globe2,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

/** Role-specific navigation. Every entry is a working page. */
export const NAV: Record<Role, NavItem[]> = {
  graduate: [
    { label: "Dashboard", href: "/graduate/dashboard", icon: LayoutDashboard, description: "Readiness, matches and progress at a glance" },
    { label: "Profile", href: "/graduate/profile", icon: UserRound, description: "Qualification, skills and documents" },
    { label: "Job matching", href: "/graduate/jobs", icon: BriefcaseBusiness, description: "Vacancies scored against your profile" },
    { label: "Applications", href: "/graduate/applications", icon: ClipboardList, description: "Track applications and saved jobs" },
    { label: "Skill gap", href: "/graduate/skills", icon: Target, description: "Compare your skills with career requirements" },
    { label: "Learning", href: "/graduate/learning", icon: GraduationCap, description: "Courses, programmes and opportunities" },
    { label: "Salary insights", href: "/graduate/salary", icon: Wallet, description: "Benchmarks and monthly budget calculator" },
    { label: "Career tracker", href: "/graduate/career", icon: TrendingUp, description: "Employment, salary, milestones and savings" },
    { label: "Notifications", href: "/graduate/notifications", icon: Bell, description: "Updates about jobs, skills and learning" },
  ],
  employer: [
    { label: "Dashboard", href: "/employer/dashboard", icon: LayoutDashboard, description: "Vacancies, applicants and talent overview" },
    { label: "Vacancies", href: "/employer/vacancies", icon: FileText, description: "Create, publish and manage job vacancies" },
    { label: "Candidate discovery", href: "/employer/candidates", icon: Users, description: "Search the graduate talent pool" },
    { label: "Candidate matching", href: "/employer/matching", icon: Sparkles, description: "Ranked graduates for each vacancy" },
    { label: "Applicants", href: "/employer/applicants", icon: Inbox, description: "Review and progress applications" },
    { label: "Opportunities", href: "/employer/opportunities", icon: GraduationCap, description: "Internships, trainee programmes and projects" },
    { label: "Universities", href: "/employer/universities", icon: Handshake, description: "Partnerships and graduate competencies" },
    { label: "Notifications", href: "/employer/notifications", icon: Bell, description: "Applicant and partnership updates" },
  ],
  university: [
    { label: "Dashboard", href: "/university/dashboard", icon: LayoutDashboard, description: "Graduate outcomes at a glance" },
    { label: "Employability analytics", href: "/university/analytics", icon: BarChart3, description: "Employment outcomes with filters" },
    { label: "Graduate directory", href: "/university/graduates", icon: Contact, description: "Search graduates and view profiles" },
    { label: "Skill gap intelligence", href: "/university/skills", icon: Puzzle, description: "Industry demand versus graduate competency" },
    { label: "Industry collaboration", href: "/university/collaboration", icon: Handshake, description: "Employers, partnerships and opportunities" },
    { label: "Training programmes", href: "/university/training", icon: BookOpen, description: "Publish and monitor programmes" },
    { label: "Reports", href: "/university/reports", icon: FileSpreadsheet, description: "Download CSV reports" },
    { label: "Notifications", href: "/university/notifications", icon: Bell, description: "Partnership and enrolment updates" },
  ],
  admin: [
    { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard, description: "Platform totals and recent activity" },
    { label: "Platform analytics", href: "/admin/analytics", icon: BarChart3, description: "Cross-platform charts" },
    { label: "Users", href: "/admin/users", icon: Users, description: "All demo accounts by role" },
    { label: "Employers", href: "/admin/employers", icon: Building2, description: "Registrations and approvals" },
    { label: "Job listings", href: "/admin/listings", icon: ListChecks, description: "Review and moderate vacancies" },
    { label: "Content", href: "/admin/content", icon: Megaphone, description: "Programmes, reports and announcements" },
    { label: "National insights", href: "/admin/insights", icon: Globe2, description: "Aggregated employability insights" },
    { label: "Notifications", href: "/admin/notifications", icon: ShieldCheck, description: "Items that need attention" },
  ],
};
