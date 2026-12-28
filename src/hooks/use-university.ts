"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { CURRENT, readinessOf } from "@/lib/selectors";
import { skillDemand, skillGapStats } from "@/lib/analytics";

/** Data for the signed-in university: its graduates (with readiness) and live industry demand. */
export function useUniversityData() {
  const s = useAppStore(
    useShallow((st) => ({
      graduates: st.graduates,
      jobs: st.jobs,
      opportunities: st.opportunities,
      employers: st.employers,
      enrolments: st.enrolments,
      applications: st.applications,
      career: st.career,
      universities: st.universities,
      programmes: st.programmes,
      partnerships: st.partnerships,
      opportunityApplications: st.opportunityApplications,
    })),
  );
  return useMemo(() => {
    const university = s.universities.find((u) => u.id === CURRENT.universityId)!;
    const graduates = s.graduates
      .filter((g) => g.universityId === CURRENT.universityId && g.active)
      .map((g) => ({ ...g, readiness: readinessOf(g, s) }));
    const demand = skillDemand(s.jobs, s.opportunities, s.employers);
    const gaps = skillGapStats(graduates, demand);
    return { ...s, university, graduates, demand, gaps };
  }, [s]);
}
