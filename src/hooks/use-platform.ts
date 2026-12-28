"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { isJobVisible, isOpportunityVisible, readinessOf } from "@/lib/selectors";
import { skillDemand } from "@/lib/analytics";

/** Platform-wide totals for the administrator environment. */
export function usePlatform() {
  const s = useAppStore(
    useShallow((st) => ({
      graduates: st.graduates,
      employers: st.employers,
      universities: st.universities,
      admins: st.admins,
      jobs: st.jobs,
      applications: st.applications,
      programmes: st.programmes,
      opportunities: st.opportunities,
      opportunityApplications: st.opportunityApplications,
      partnerships: st.partnerships,
      enrolments: st.enrolments,
      career: st.career,
      reports: st.reports,
      announcements: st.announcements,
    })),
  );
  return useMemo(() => {
    const liveJobs = s.jobs.filter((j) => isJobVisible(j, s.employers));
    const liveOpps = s.opportunities.filter((o) => isOpportunityVisible(o, s.employers));
    const activeGrads = s.graduates.filter((g) => g.active);
    const readiness = activeGrads.map((g) => readinessOf(g, s));
    return {
      ...s,
      liveJobs,
      liveOpps,
      activeGrads,
      readiness,
      demand: skillDemand(s.jobs, s.opportunities, s.employers),
      totals: {
        graduates: activeGrads.length,
        employers: s.employers.filter((e) => e.status === "approved" && e.active).length,
        pendingEmployers: s.employers.filter((e) => e.status === "pending").length,
        universities: s.universities.filter((u) => u.active).length,
        vacancies: liveJobs.length,
        applications: s.applications.filter((a) => a.status !== "withdrawn").length + s.opportunityApplications.length,
        training: s.programmes.filter((p) => p.visible).length + liveOpps.length,
        partnerships: s.partnerships.filter((p) => p.status === "active").length,
        pendingListings: s.jobs.filter((j) => j.moderation === "pending").length,
        openReports: s.reports.filter((r) => r.status === "open").length,
      },
    };
  }, [s]);
}
