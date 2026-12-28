"use client";

import { BadgeCheck, FileText, MessageSquare, ExternalLink } from "lucide-react";
import { Pill, StatusBadge } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { EVIDENCE_LABEL, type SkillEvidence, type SkillRecord } from "@/lib/passport";
import { skillName, SKILL_BY_ID } from "@/data/institution";
import { COMPETENCY_LABEL, LEVEL_LABEL, PROJECT_STATUS_LABEL, type CompetencyRatings, type Project } from "@/types";
import { cn } from "@/lib/utils";

const ICON = { verified: BadgeCheck, evidence: FileText, self: MessageSquare } as const;
const TONE = { verified: "positive", evidence: "brand", self: "neutral" } as const;

export function EvidenceChip({ status }: { status: SkillEvidence }) {
  const Icon = ICON[status];
  return (
    <Pill tone={TONE[status]}>
      <Icon className="size-3" />
      {EVIDENCE_LABEL[status]}
    </Pill>
  );
}

export function EvidenceLegend() {
  return (
    <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
      <p className="flex items-start gap-2"><EvidenceChip status="self" /><span>The student says so. No evidence yet.</span></p>
      <p className="flex items-start gap-2"><EvidenceChip status="evidence" /><span>Used in a project with an evidence link.</span></p>
      <p className="flex items-start gap-2"><EvidenceChip status="verified" /><span>Confirmed by a lecturer or employer after review.</span></p>
    </div>
  );
}

/** Visual skills profile: level bar plus evidence status for every skill. */
export function SkillProfile({ records }: { records: SkillRecord[] }) {
  return (
    <ul className="grid gap-2.5">
      {records.map((r) => (
        <li key={r.skillId} className="grid items-center gap-x-4 gap-y-1.5 rounded-xl border border-white/10 bg-white/4 px-3 py-2.5 sm:grid-cols-[11rem_1fr_auto]">
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-white">{skillName(r.skillId)}</span>
            <span className="text-[11px] text-muted-foreground">{SKILL_BY_ID[r.skillId]?.type === "soft" ? "Soft skill" : "Technical skill"} · self-rated {r.selfLevel ? LEVEL_LABEL[r.selfLevel] : "not rated"}</span>
          </span>
          <span className="relative h-2 rounded-full bg-white/8">
            <span
              className={cn("absolute inset-y-0 left-0 rounded-full", r.status === "verified" ? "bg-positive" : r.status === "evidence" ? "bg-brand-soft" : "bg-white/35")}
              style={{ width: `${(r.selfLevel / 5) * 100}%` }}
            />
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <EvidenceChip status={r.status} />
            {r.projects.length > 0 && <span className="text-[11px] text-muted-foreground">{r.projects.length} project{r.projects.length > 1 ? "s" : ""}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RatingsView({ ratings }: { ratings: CompetencyRatings }) {
  return (
    <dl className="grid gap-1.5 sm:grid-cols-2">
      {(Object.keys(COMPETENCY_LABEL) as (keyof CompetencyRatings)[]).map((k) => (
        <div key={k} className="flex items-center gap-2 text-xs">
          <dt className="w-36 shrink-0 text-muted-foreground">{COMPETENCY_LABEL[k]}</dt>
          <dd className="flex gap-0.5" aria-label={`${ratings[k]} out of 5`}>
            {[1, 2, 3, 4, 5].map((n) => <span key={n} className={cn("h-1.5 w-4 rounded-full", n <= ratings[k] ? "bg-positive" : "bg-white/10")} />)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** One project as an evidence record. */
export function ProjectRecord({ p, actions, showStudent }: { p: Project; actions?: React.ReactNode; showStudent?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-white">{p.title}</p>
          <p className="text-xs text-muted-foreground">
            {showStudent && <>{showStudent} · </>}
            {p.role} · completed {new Date(p.dateCompleted).toLocaleDateString("en-MY", { month: "short", year: "numeric" })}
          </p>
        </div>
        <StatusBadge status={p.status} label={PROJECT_STATUS_LABEL[p.status]} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {p.skills.map((s) => <Pill key={s} tone="brand">{skillName(s)}</Pill>)}
        {p.tools.map((t) => <Pill key={t}>{t}</Pill>)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {p.evidenceUrl ? (
          <a href={p.evidenceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-soft hover:underline">
            <ExternalLink className="size-3.5" />Evidence link
          </a>
        ) : (
          <span>No evidence link</span>
        )}
        <span>Verifier: {p.verifierName} ({p.verifierType})</span>
      </div>
      {p.verification && (
        <div className="mt-3 rounded-xl border border-positive/25 bg-positive/[0.07] p-3">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-positive">
            <BadgeCheck className="size-4" />Verified by {p.verification.reviewer}, {p.verification.organisation} on {p.verification.at}
            {p.verification.sample && <SampleBadge>SAMPLE VERIFICATION</SampleBadge>}
          </p>
          <div className="mt-2"><RatingsView ratings={p.verification.ratings} /></div>
          {p.verification.comment && <p className="mt-2 text-xs text-white/85">“{p.verification.comment}”</p>}
        </div>
      )}
      {p.status === "changes_requested" && p.feedback && (
        <p className="mt-3 rounded-xl border border-caution/25 bg-caution/10 p-3 text-xs text-caution">Reviewer feedback: {p.feedback}</p>
      )}
      {actions && <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-white/8 pt-3">{actions}</div>}
    </div>
  );
}
