export type Role = "graduate" | "employer" | "university" | "admin";

export const ROLES: Role[] = ["graduate", "employer", "university", "admin"];

export interface AppNotification {
  id: string;
  role: Role;
  title: string;
  body: string;
  /** ISO timestamp */
  createdAt: string;
  read: boolean;
  href?: string;
}

/** Proficiency scale used by every skill-related feature (1 to 5). */
export type Proficiency = 1 | 2 | 3 | 4 | 5;
