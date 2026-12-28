"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { toast } from "sonner";
import type { AppNotification, Role } from "@/types";
import { seedNotifications } from "@/data/notifications";

/**
 * Single client-side store for the prototype. Everything important is persisted
 * to localStorage so a demo survives a refresh. Slices for each module are added
 * to this store so all five modules read and write the same data.
 *
 * Backend note: every action here maps 1:1 to a future API call, so swapping in
 * Supabase later means replacing action bodies, not components.
 */
export const STORAGE_KEY = "graduate360:v1";

interface AppState {
  /** True once localStorage has been read. UI must not render persisted data before this. */
  hydrated: boolean;
  role: Role | null;
  notifications: AppNotification[];

  setHydrated: () => void;
  setRole: (role: Role | null) => void;
  notify: (role: Role, title: string, body: string, href?: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: Role) => void;
  /** Wipes all prototype state and restores the seed data. */
  resetDemo: () => void;
}

let counter = 0;
const nextId = () => `n-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      hydrated: false,
      role: null,
      notifications: seedNotifications(),

      setHydrated: () => set({ hydrated: true }),
      setRole: (role) => set({ role }),

      notify: (role, title, body, href) =>
        set((s) => ({
          notifications: [
            { id: nextId(), role, title, body, href, read: false, createdAt: new Date().toISOString() },
            ...s.notifications,
          ].slice(0, 60),
        })),

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllNotificationsRead: (role) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)),
        })),

      resetDemo: () => {
        set({ role: null, notifications: seedNotifications() });
        toast.success("Demo data reset to the original sample dataset.");
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      // Guard on window so the server never touches the localStorage global.
      storage: createJSONStorage(() => (typeof window === "undefined" ? undefined! : window.localStorage)),
      skipHydration: true,
      partialize: (s) => ({ role: s.role, notifications: s.notifications }),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

/** Convenience: true after localStorage has been loaded on the client. */
export const useHydrated = () => useAppStore((s) => s.hydrated);
