import {
  LayoutDashboard,
  Columns3,
  Siren,
  BarChart3,
  Puzzle,
  RefreshCcw,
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
  PlaySquare,
  Compass,
  ScrollText,
  ShieldCheck,
  UserCog,
  KeyRound,
  Database,
  SlidersHorizontal,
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
    { label: "Overview", href: "/ceo", icon: LayoutDashboard, description: "Where is the risk, why, what to do, and did it work", exact: true },
    { label: "Five-part board", href: "/ceo/board", icon: Columns3, description: "The five-part dashboard board" },
    { label: "Risks and actions", href: "/ceo/risks", icon: Siren, description: "Alerts, owners, interventions and outcomes" },
    { label: "Graduate outcomes", href: "/ceo/outcomes", icon: BarChart3, description: "Degree-job alignment, pay bands, satisfaction and readiness" },
    { label: "Skills gap", href: "/ceo/skills", icon: Puzzle, description: "Employer demand versus graduate proficiency" },
    { label: "Feedback loop", href: "/ceo/loop", icon: RefreshCcw, description: "Proposed theory of change" },
  ],
  student: [
    { label: "My Skills Passport", href: "/student", icon: BookUser, description: "Your skills by level of evidence", exact: true },
    { label: "Projects and evidence", href: "/student/projects", icon: FolderKanban, description: "Add projects and request verification" },
    { label: "Shareable profile", href: "/student/profile", icon: Share2, description: "What an employer would see" },
    { label: "Showcase", href: "/student/showcase", icon: PlaySquare, description: "Project videos in a scrollable feed" },
  ],
  employer: [
    { label: "Overview", href: "/employer", icon: LayoutDashboard, description: "Requests, records and requirements", exact: true },
    { label: "Verification requests", href: "/employer/requests", icon: Inbox, description: "Review evidence and give competency feedback" },
    { label: "Candidate records", href: "/employer/candidates", icon: Users, description: "Transcript versus verified skills record" },
    { label: "Discover", href: "/employer/discover", icon: Compass, description: "Browse graduate project videos" },
    { label: "Industry requirements", href: "/employer/requirements", icon: ListChecks, description: "Competencies you need from graduates" },
    { label: "Collaboration", href: "/employer/collaboration", icon: Handshake, description: "Work with programmes" },
  ],
  university: [
    { label: "Overview", href: "/university", icon: Building, description: "Outcomes and degree-job alignment by programme", exact: true },
    { label: "Programme comparison", href: "/university/programmes", icon: GitCompare, description: "Compare programmes side by side" },
    { label: "Skills gap analysis", href: "/university/skills", icon: Puzzle, description: "Requirements, gaps and curriculum opportunities" },
    { label: "Interventions", href: "/university/interventions", icon: Wrench, description: "Training and intervention tracking" },
    { label: "Lecturer verification", href: "/university/verification", icon: BadgeCheck, description: "Verify student project evidence" },
    { label: "Feedback and collaboration", href: "/university/feedback", icon: MessageSquareText, description: "Graduate feedback and industry records" },
  ],
  lab: [
    { label: "Overview", href: "/lab", icon: FlaskConical, description: "Research progress and the two rules", exact: true },
    { label: "Evidence standards", href: "/lab/evidence", icon: ScrollText, description: "Data labels, metric definitions, validation and SDGs" },
    { label: "Interviews", href: "/lab/interviews", icon: Mic, description: "Graduate, employer and leadership interviews" },
    { label: "Insight board", href: "/lab/insights", icon: Lightbulb, description: "Pain points, quotes and assumptions" },
    { label: "Experiment tracker", href: "/lab/experiments", icon: Beaker, description: "Hypotheses, interventions and results" },
    { label: "Discovery and decisions", href: "/lab/discovery", icon: ClipboardCheck, description: "Stakeholder table and team checklist" },
  ],
  admin: [
    { label: "Overview", href: "/admin", icon: ShieldCheck, description: "Platform health, backend status and audit log", exact: true },
    { label: "User management", href: "/admin/users", icon: UserCog, description: "Accounts, roles and status" },
    { label: "Access control", href: "/admin/access", icon: KeyRound, description: "Who can see and change what" },
    { label: "Data governance", href: "/admin/data", icon: Database, description: "Data sources, provenance and quality checks" },
    { label: "Configuration", href: "/admin/settings", icon: SlidersHorizontal, description: "Reporting rules and retention" },
  ],
};

export const isActive = (item: NavItem, pathname: string) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
