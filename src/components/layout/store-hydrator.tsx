"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

/** Loads persisted prototype state from localStorage after the first client render. */
export function StoreHydrator() {
  useEffect(() => {
    const result = useAppStore.persist.rehydrate();
    // rehydrate() may return a promise; onRehydrateStorage marks hydrated, but guard failures.
    Promise.resolve(result).catch(() => useAppStore.getState().setHydrated());
  }, []);
  return null;
}
