"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { ALERTS, employerGapTrend, kpis, previousYear, programmeRisk, records, skillsGap } from "@/lib/metrics";
import { verifiedCoverage } from "@/lib/passport";
import { YEARS } from "@/data/institution";

/** Everything the CEO views need, recomputed when filters or shared data change. */
export function useCeo() {
  const s = useAppStore(
    useShallow((st) => ({
      filters: st.ceoFilters,
      requirements: st.requirements,
      alertStates: st.alertStates,
      interventions: st.interventions,
      students: st.students,
      projects: st.projects,
      experiments: st.experiments,
      ownIdea: st.ownIdea,
    })),
  );
  return useMemo(() => {
    const { programmeId, year } = s.filters;
    const prev = previousYear(year);
    const now = kpis(records(programmeId, year));
    const before = prev ? kpis(records(programmeId, prev)) : null;
    const gap = skillsGap(programmeId, year, s.requirements);
    const alerts = ALERTS.filter((a) => programmeId === "all" || a.programmeId === programmeId).map((a) => ({
      alert: a,
      state: s.alertStates[a.id] ?? { status: "new" as const, notes: [] },
      intervention: s.interventions.find((iv) => iv.id === s.alertStates[a.id]?.interventionId),
    }));
    const coverage = verifiedCoverage(s.students, s.projects, programmeId);

    const yi = YEARS.indexOf(year);
    const employerGaps = employerGapTrend(programmeId);
    const employerGapNow = employerGaps[yi];
    const employerGapBefore = yi > 0 ? employerGaps[yi - 1] : null;
    const programmes = programmeRisk(year);
    /** The programme the risk explanation describes: the filter, or the highest-risk programme. */
    const focusId = programmeId !== "all" ? programmeId : (ALERTS[0]?.programmeId ?? programmes[0].id);
    const focusGap = programmeId !== "all" ? gap : skillsGap(focusId, year, s.requirements);

    return { ...s, programmeId, year, prev, now, before, gap, alerts, coverage, employerGapNow, employerGapBefore, programmes, focusId, focusGap };
  }, [s]);
}
