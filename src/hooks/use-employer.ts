"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { CURRENT } from "@/lib/selectors";
import { scoreMatch } from "@/lib/matching";

/** Data for the signed-in demo employer: its jobs, applicants and the talent pool. */
export function useEmployerData() {
  const { jobs, applications, graduates, opportunities, opportunityApplications } = useAppStore(
    useShallow((s) => ({
      jobs: s.jobs,
      applications: s.applications,
      graduates: s.graduates,
      opportunities: s.opportunities,
      opportunityApplications: s.opportunityApplications,
    })),
  );
  return useMemo(() => {
    const myJobs = jobs.filter((j) => j.employerId === CURRENT.employerId);
    const myJobIds = new Set(myJobs.map((j) => j.id));
    const applicants = applications
      .filter((a) => myJobIds.has(a.jobId) && a.status !== "withdrawn")
      .map((a) => {
        const job = myJobs.find((j) => j.id === a.jobId)!;
        const graduate = graduates.find((g) => g.id === a.graduateId)!;
        return { app: a, job, graduate, match: scoreMatch(graduate, job) };
      })
      .filter((x) => x.graduate);
    const talent = graduates.filter((g) => g.active && g.discoverable);
    const myOpps = opportunities.filter((o) => o.employerId === CURRENT.employerId);
    return { myJobs, applicants, talent, myOpps, opportunityApplications };
  }, [jobs, applications, graduates, opportunities, opportunityApplications]);
}
