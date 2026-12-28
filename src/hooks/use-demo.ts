"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { DEMO_GRADUATE_ID } from "@/data/graduates";
import { currentReadiness, isJobVisible, CURRENT } from "@/lib/selectors";
import { scoreMatch } from "@/lib/matching";

/** The signed-in demo graduate record. */
export function useMe() {
  return useAppStore((s) => s.graduates.find((g) => g.id === DEMO_GRADUATE_ID)!);
}

/** Live readiness for the demo graduate. Recomputes whenever its inputs change. */
export function useReadiness() {
  const d = useAppStore(useShallow((s) => ({ graduates: s.graduates, enrolments: s.enrolments, applications: s.applications, career: s.career })));
  return useMemo(() => currentReadiness(d)!, [d]);
}

/** Visible marketplace jobs, each scored for the demo graduate. */
export function useScoredJobs() {
  const me = useMe();
  const { jobs, employers } = useAppStore(useShallow((s) => ({ jobs: s.jobs, employers: s.employers })));
  return useMemo(
    () =>
      jobs
        .filter((j) => isJobVisible(j, employers))
        .map((job) => ({ job, employer: employers.find((e) => e.id === job.employerId)!, match: scoreMatch(me, job) }))
        .sort((a, b) => b.match.overall - a.match.overall),
    [jobs, employers, me],
  );
}

export function useMyEmployer() {
  return useAppStore((s) => s.employers.find((e) => e.id === CURRENT.employerId)!);
}

export function useMyUniversity() {
  return useAppStore((s) => s.universities.find((u) => u.id === CURRENT.universityId)!);
}
