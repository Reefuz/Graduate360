"use client";

import { useState } from "react";
import Link from "next/link";
import { Siren, Wrench, Target, ArrowRight } from "lucide-react";
import { Section } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { CeoTopBar, KpiCard, SkillsGapChart, ViewAll } from "@/components/ceo/ceo-parts";
import { AlertSummary, AlertWorkflowModal } from "@/components/ceo/risk-workflow";
import { ActionCentre } from "@/components/ceo/action-centre";
import { MatchByProgrammeChart, QualityTrendChart } from "@/components/ceo/outcome-charts";
import { useCeo } from "@/hooks/use-ceo";
import { programmeName } from "@/lib/metrics";

export default function CeoOverview() {
  const c = useCeo();
  const [openId, setOpenId] = useState<string | null>(null);
  const top = c.alerts[0];
  const open = c.alerts.find((a) => a.alert.id === openId) ?? null;
  const attention = c.gap.filter((g) => g.proficiency !== null && g.gap >= 1 && (g.belowPct ?? 0) >= 50);

  return (
    <div className="grid gap-5">
      <CeoTopBar title="Executive overview" />

      {/* The one-glance story: one risk, one action, one result */}
      <Section>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sand">This period at a glance</p>
          <SampleBadge />
        </div>
        {top ? (
          <div className="grid gap-3 md:grid-cols-3">
            <button type="button" onClick={() => setOpenId(top.alert.id)} className="rounded-2xl border border-danger/25 bg-danger/[0.07] p-4 text-left hover:border-danger/45">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-danger"><Siren className="size-4" />One institutional risk</p>
              <p className="mt-2 text-sm leading-relaxed text-white">{top.alert.whatChanged}</p>
            </button>
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-soft"><Wrench className="size-4" />One action</p>
              <p className="mt-2 text-sm leading-relaxed text-white">{top.intervention?.title ?? top.alert.suggestedAction}</p>
              <p className="mt-1 text-xs text-muted-foreground">{top.state.owner ? `Owner: ${top.state.owner}` : `Decided by ${top.alert.whoDecides}`}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-positive"><Target className="size-4" />One measurable result</p>
              {top.intervention ? (
                <p className="mt-2 text-sm leading-relaxed text-white">
                  {top.intervention.status === "completed" ? `Measured: ${top.intervention.actual}` : `${top.intervention.measure}: ${top.intervention.baseline} → ${top.intervention.target}`}
                </p>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  No measure set yet.{" "}
                  <button type="button" className="font-medium text-brand-soft hover:underline" onClick={() => setOpenId(top.alert.id)}>Record an intervention</button>{" "}
                  with a baseline and a one-semester target.
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No hidden risk detected for {programmeName(c.programmeId)} on the sample data.</p>
        )}
      </Section>

      {/* A. Key measures */}
      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-white"><span className="font-mono text-sand">A.</span> Key measures · {programmeName(c.programmeId)}, cohort {c.year}</h2>
          <ViewAll href="/ceo/outcomes">Graduate outcomes</ViewAll>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Graduate employment rate" value={c.now.employmentRate} previous={c.before?.employmentRate} prevYear={c.prev} hint="Any job, including jobs that do not use the degree." />
          <KpiCard label="Degree job-match rate" value={c.now.matchRate} previous={c.before?.matchRate} prevYear={c.prev} hint="Employed graduates whose job uses their degree." />
          <KpiCard label="Graduates who feel ready for work" value={c.now.readyRate} previous={c.before?.readyRate} prevYear={c.prev} hint="Self-reported in the outcome survey." />
          <KpiCard label="Potential hidden employability risk" value={c.now.hiddenRiskRate} previous={c.before?.hiddenRiskRate} prevYear={c.prev} higherIsBetter={false} hint="Employed, mismatched and earning below RM3,000 (cukup makan)." />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        {/* B. Skills gap intelligence */}
        <Section title={<><span className="font-mono text-sand">B.</span> Skills gap intelligence</>} description="Employer-demanded level against graduate-reported proficiency." action={<><SampleBadge /><ViewAll href="/ceo/skills">Details</ViewAll></>}>
          <SkillsGapChart rows={c.gap} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Most frequently missing</p>
              <ul className="mt-1.5 grid gap-1 text-sm">
                {[...c.gap].filter((g) => g.belowPct !== null).sort((a, b) => (b.belowPct ?? 0) - (a.belowPct ?? 0)).slice(0, 3).map((g) => (
                  <li key={g.skillId} className="flex justify-between gap-2"><span className="text-white/90">{g.name}</span><span className="font-mono text-xs text-muted-foreground">{Math.round(g.belowPct ?? 0)}% below</span></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Needs curriculum or practical attention</p>
              <ul className="mt-1.5 grid gap-1 text-sm">
                {attention.length === 0 ? <li className="text-muted-foreground">No skill meets the attention rule.</li> : attention.slice(0, 3).map((g) => <li key={g.skillId} className="text-caution">{g.name}</li>)}
              </ul>
              <p className="mt-1 text-[11px] text-muted-foreground">Rule: gap of 1 level or more and half of graduates below the required level.</p>
            </div>
          </div>
        </Section>

        {/* C. Hidden risk alert */}
        <Section title={<><span className="font-mono text-sand">C.</span> Hidden risk alert</>} action={<ViewAll href="/ceo/risks">All alerts ({c.alerts.length})</ViewAll>}>
          {top ? <AlertSummary item={top} onOpen={() => setOpenId(top.alert.id)} compact /> : <p className="text-sm text-muted-foreground">No alert for this programme.</p>}
        </Section>
      </div>

      {/* D. Graduate outcomes intelligence */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title={<><span className="font-mono text-sand">D.</span> Employment quality trend</>} description={`${programmeName(c.programmeId)}: employment can stay high while job-match falls.`} action={<SampleBadge />}>
          <QualityTrendChart programmeId={c.programmeId} />
        </Section>
        <Section title="Matched and mismatched employment by programme" description={`Cohort ${c.year}, survey respondents.`} action={<><SampleBadge /><ViewAll href="/ceo/outcomes">More outcomes</ViewAll></>}>
          <MatchByProgrammeChart year={c.year} />
        </Section>
      </div>

      {/* E. Decision and action centre */}
      <Section title={<><span className="font-mono text-sand">E.</span> Decision and action centre</>} description="What is wrong, what the university is doing about it, who is responsible and what was measured." action={<ViewAll href="/ceo/risks">Manage actions</ViewAll>}>
        <ActionCentre items={c.alerts} onOpen={setOpenId} />
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PrototypeNotice />
        <Link href="/ceo/board" className="inline-flex items-center gap-1 text-sm font-medium text-brand-soft hover:underline">Open the five-part dashboard board <ArrowRight className="size-4" /></Link>
      </div>

      <AlertWorkflowModal item={open} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}
