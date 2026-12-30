"use client";

import { useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { EMPLOYER_FEEDBACK, RESPONDENTS_PER_COHORT } from "@/data/cohort";
import { PROGRAMMES, PROGRAMME_BY_ID, YEARS } from "@/data/institution";
import { NATIONAL_STATS } from "@/data/framework";

export interface QualityCheck {
  id: string;
  area: "Outcome survey" | "Employer feedback" | "National statistics" | "Research records" | "Verification" | "Interventions";
  title: string;
  detail: string;
  status: "pass" | "warn" | "fail";
}

const DAY = 86_400_000;

/** Data quality rules evaluated against the shared store and the configured thresholds. */
export function useQualityChecks(): QualityCheck[] {
  const [now] = useState(() => Date.now());
  const s = useAppStore(
    useShallow((st) => ({
      settings: st.settings,
      graduateInterviews: st.graduateInterviews,
      employerInterviews: st.employerInterviews,
      leadershipInterviews: st.leadershipInterviews,
      projects: st.projects,
      interventions: st.interventions,
    })),
  );

  return useMemo(() => {
    const out: QualityCheck[] = [];
    const { minCohortSize, minEmployerForms, interviewRetentionMonths } = s.settings;

    const small = PROGRAMMES.length * YEARS.length;
    out.push({
      id: "cohort-size",
      area: "Outcome survey",
      title: "Cohort sample size",
      detail:
        RESPONDENTS_PER_COHORT >= minCohortSize
          ? `All ${small} programme cohorts have ${RESPONDENTS_PER_COHORT} respondents, at or above the minimum of ${minCohortSize}.`
          : `All ${small} programme cohorts have ${RESPONDENTS_PER_COHORT} respondents, below the minimum of ${minCohortSize}. Rates should be shown as indicative only.`,
      status: RESPONDENTS_PER_COHORT >= minCohortSize ? "pass" : "fail",
    });

    const thin = EMPLOYER_FEEDBACK.filter((f) => f.forms < minEmployerForms);
    out.push({
      id: "employer-forms",
      area: "Employer feedback",
      title: "Employer feedback volume",
      detail: thin.length
        ? `${thin.length} programme-year(s) have fewer than ${minEmployerForms} employer forms: ${thin.map((f) => `${PROGRAMME_BY_ID[f.programmeId].short} ${f.year} (${f.forms})`).join(", ")}. Gap rates there can swing on one form.`
        : `Every programme-year has at least ${minEmployerForms} employer forms.`,
      status: thin.length ? "warn" : "pass",
    });

    out.push({
      id: "national-sources",
      area: "National statistics",
      title: "National statistics without a verified source",
      detail: `${NATIONAL_STATS.length} figures from the project brief still show a source placeholder. Each needs source, year, definition, method, population and limitations before public use.`,
      status: "warn",
    });

    const interviews = [
      ...s.graduateInterviews.map((i) => ({ consent: i.consent, at: i.recordedAt })),
      ...s.employerInterviews.map((i) => ({ consent: i.consent, at: i.recordedAt })),
      ...s.leadershipInterviews.map((i) => ({ consent: i.consent, at: i.recordedAt })),
    ];
    const noConsent = interviews.filter((i) => i.consent !== "given").length;
    out.push({
      id: "consent",
      area: "Research records",
      title: "Interview consent",
      detail: interviews.length === 0 ? "No interviews recorded yet." : noConsent ? `${noConsent} of ${interviews.length} interviews have no recorded consent. Their quotes are blocked from the insight board.` : `All ${interviews.length} interviews have recorded consent.`,
      status: noConsent ? "warn" : "pass",
    });

    const cutoff = now - interviewRetentionMonths * 30 * DAY;
    const old = interviews.filter((i) => new Date(i.at).getTime() < cutoff).length;
    out.push({
      id: "retention",
      area: "Research records",
      title: "Interview retention",
      detail: old ? `${old} interview(s) are older than ${interviewRetentionMonths} months and are due for a deletion review.` : `No interviews are older than the ${interviewRetentionMonths}-month retention period.`,
      status: old ? "warn" : "pass",
    });

    const sampleVerified = s.projects.filter((p) => p.verification?.sample).length;
    out.push({
      id: "sample-verifications",
      area: "Verification",
      title: "Seeded sample verifications",
      detail: sampleVerified ? `${sampleVerified} verification(s) are seeded demo records and are labelled SAMPLE VERIFICATION wherever they appear.` : "No seeded verifications remain.",
      status: "pass",
    });

    const stale = s.projects.filter((p) => p.status === "pending" && p.submittedAt && now - new Date(p.submittedAt).getTime() > 14 * DAY).length;
    out.push({
      id: "pending-verifications",
      area: "Verification",
      title: "Verification requests waiting more than 14 days",
      detail: stale ? `${stale} request(s) have waited more than 14 days for a verifier.` : "No request has waited more than 14 days.",
      status: stale ? "warn" : "pass",
    });

    const incomplete = s.interventions.filter((i) => !i.baseline.trim() || !i.target.trim()).length;
    out.push({
      id: "intervention-baselines",
      area: "Interventions",
      title: "Interventions with a baseline and a target",
      detail: incomplete ? `${incomplete} intervention(s) are missing a baseline or target, so their effect cannot be judged.` : `All ${s.interventions.length} intervention(s) have a baseline and a target.`,
      status: incomplete ? "fail" : "pass",
    });

    return out;
  }, [s, now]);
}
