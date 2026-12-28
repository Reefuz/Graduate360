import {
  LayoutDashboard,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Short description shown in the top bar. */
  description?: string;
}

/**
 * Role-specific navigation. Only routes that exist and work are listed here.
 * Extend as each module page is built.
 */
export const NAV: Record<Role, NavItem[]> = {
  graduate: [
    { label: "Dashboard", href: "/graduate/dashboard", icon: LayoutDashboard, description: "Your readiness, matches and progress" },
  ],
  employer: [
    { label: "Dashboard", href: "/employer/dashboard", icon: LayoutDashboard, description: "Vacancies, applicants and talent" },
  ],
  university: [
    { label: "Dashboard", href: "/university/dashboard", icon: LayoutDashboard, description: "Graduate outcomes and industry links" },
  ],
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, description: "Platform overview" },
  ],
};
