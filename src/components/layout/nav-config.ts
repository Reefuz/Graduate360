import {
  LayoutDashboard,
  Columns3,
  Siren,
  BarChart3,
  Puzzle,
  RefreshCcw,
  Bell,
  BookUser,
  FolderKanban,
  Share2,
  Inbox,
  Users,
  ListChecks,
  Handshake,
  Building,
  GitCompare,
  Wrench,
  BadgeCheck,
  MessageSquareText,
  FlaskConical,
  Mic,
  Lightbulb,
  Beaker,
  ClipboardCheck,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  /** Match only the exact path (for section roots). */
  exact?: boolean;
}

export const NAV: Record<Role, NavItem[]> = {
  ceo: [
    { label: "Executive overview", href: "/ceo", icon: LayoutDashboard, description: "Key measures, one risk, one action, one result", exact: true },
    { label: "Dashboard board", href: "/ceo/board", icon: Columns3, description: "The five-part Living Lab dashboard" },
    { label: "Hidden risks and actions", href: "/ceo/risks", icon: Siren, description: "Alerts, owners, interventions and outcomes" },
    { label: "Graduate outcomes", href: "/ceo/outcomes", icon: BarChart3, description: "Match quality, pay bands, satisfaction and readiness" },
    { label: "Skills gap intelligence", href: "/ceo/skills", icon: Puzzle, description: "Employer demand versus graduate proficiency" },
    { label: "Feedback loop", href: "/ceo/loop", icon: RefreshCcw, description: "Proposed theory of change" },
    { label: "Notifications", href: "/ceo/notifications", icon: Bell, description: "Updates from across the Living Lab" },
  ],
  student: [
    { label: "My Skills Passport", href: "/student", icon: BookUser, description: "Your skills by level of evidence", exact: true },
    { label: "Projects and evidence", href: "/student/projects", icon: FolderKanban, description: "Add projects and request verification" },
    { label: "Shareable profile", href: "/student/profile", icon: Share2, description: "What an employer would see" },
    { label: "Notifications", href: "/student/notifications", icon: Bell, description: "Verification updates" },
  ],
  employer: [
    { label: "Employer dashboard", href: "/employer", icon: LayoutDashboard, description: "Requests, records and requirements", exact: true },
    { label: "Verification requests", href: "/employer/requests", icon: Inbox, description: "Review evidence and give competency feedback" },
    { label: "Candidate skills records", href: "/employer/candidates", icon: Users, description: "Transcript versus verified skills record" },
    { label: "Industry requirements", href: "/employer/requirements", icon: ListChecks, description: "Competencies you need from graduates" },
    { label: "Collaboration", href: "/employer/collaboration", icon: Handshake, description: "Work with programmes" },
    { label: "Notifications", href: "/employer/notifications", icon: Bell, description: "Requests and updates" },
  ],
  university: [
    { label: "Programme intelligence", href: "/university", icon: Building, description: "Outcomes and job matching by programme", exact: true },
    { label: "Programme comparison", href: "/university/programmes", icon: GitCompare, description: "Compare programmes side by side" },
    { label: "Skills gap analysis", href: "/university/skills", icon: Puzzle, description: "Requirements, gaps and curriculum opportunities" },
    { label: "Interventions", href: "/university/interventions", icon: Wrench, description: "Training and intervention tracking" },
    { label: "Lecturer verification", href: "/university/verification", icon: BadgeCheck, description: "Verify student project evidence" },
    { label: "Feedback and collaboration", href: "/university/feedback", icon: MessageSquareText, description: "Graduate feedback and industry records" },
    { label: "Notifications", href: "/university/notifications", icon: Bell, description: "Assignments and requirement changes" },
  ],
  lab: [
    { label: "Living Lab overview", href: "/lab", icon: FlaskConical, description: "Research progress and the two rules", exact: true },
    { label: "Interviews", href: "/lab/interviews", icon: Mic, description: "Graduate, employer and leadership interviews" },
    { label: "Insight board", href: "/lab/insights", icon: Lightbulb, description: "Pain points, quotes and assumptions" },
    { label: "Experiment tracker", href: "/lab/experiments", icon: Beaker, description: "Hypotheses, interventions and results" },
    { label: "Discovery and decisions", href: "/lab/discovery", icon: ClipboardCheck, description: "Stakeholder table and team checklist" },
    { label: "Notifications", href: "/lab/notifications", icon: Bell, description: "New experiments and reminders" },
  ],
};

export const isActive = (item: NavItem, pathname: string) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
