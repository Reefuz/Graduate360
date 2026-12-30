"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Hourglass, Info, Siren, Target, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section, StatusBadge } from "@/components/dashboard/kit";
import { PrototypeNotice, ProvenanceBadge, SampleBadge } from "@/components/dashboard/prototype-notice";
import { CeoTopBar, KpiCard, RiskLevel, SkillsGapBars, ViewAll } from "@/components/ceo/ceo-parts";
import { AlertSummary, AlertWorkflowModal } from "@/components/ceo/risk-workflow";
import { RiskTrendChart } from "@/components/ceo/outcome-charts";
import { useCeo } from "@/hooks/use-ceo";
import { useAppStore } from "@/lib/store";
import { ALERT_BY_ID, kpis, programmeName, records } from "@/lib/metrics";
import { PROGRAMME_BY_ID, YEARS } from "@/data/institution";
import { CENTRAL_QUESTION, STRATEGIC_QUESTIONS } from "@/data/framework";
import { ALERT_STATUS_LABEL } from "@/types";
import { cn } from "@/lib/utils";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });

/** Section heading with its letter and the strategic question it answers. */
function Heading({ letter, title, question, children }: { letter: string; title: string; question?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        {question && <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{question}</p>}
        <h2 className="text-lg font-semibold text-white"><span className="mr-1.5 font-mono text-sand">{letter}.</span>{title}</h2>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export default function CeoDashboard() {
  const c = useCeo();
  const setFilters = useAppStore((s) => s.setCeoFilters);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = c.alerts.find((a) => a.alert.id === openId) ?? null;
  const top = c.alerts[0];
  const focus = PROGRAMME_BY_ID[c.focusId];
  const focusAlert = c.alerts.find((a) => a.alert.programmeId === c.focusId) ?? null;
  const flagged = c.programmes.filter((p) => p.risk !== "None").length;
  const latest = YEARS[YEARS.length - 1];
  const scoped = c.interventions.filter((iv) => {
    if (c.programmeId === "all") return true;
    const a = iv.alertId ? ALERT_BY_ID[iv.alertId] : undefined;
    return a?.programmeId === c.programmeId;
  });

  return (
    <div className="grid gap-6">
      <CeoTopBar title="CEO dashboard" />

      {/* Central question and the four strategic questions */}
      <div className="glass rounded-3xl p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sand">The central question</p>
        <p className="font-display mt-1.5 max-w-4xl text-balance text-2xl leading-snug text-white sm:text-[1.7rem]">{CENTRAL_QUESTION}</p>
        <nav aria-label="Strategic questions" className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {STRATEGIC_QUESTIONS.map((q) => (
            <a key={q.id} href={`#${q.id}`} className="group rounded-2xl border border-white/10 bg-white/4 p-3 transition-colors hover:border-white/25">
              <p className="font-mono text-[11px] text-muted-foreground">{q.n} · {q.sections.length > 1 ? "Sections" : "Section"} {q.sections.join(", ")}</p>
              <p className="mt-0.5 font-semibold text-white">{q.question}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{q.answer}</p>
            </a>
          ))}
        </nav>
      </div>

      {/* A. Executive overview */}
      <section aria-labelledby="sec-a">
        <Heading letter="A" title={`Executive overview · ${programmeName(c.programmeId)}, cohort ${c.year}`}><ViewAll href="/ceo/outcomes">Graduate outcomes</ViewAll></Heading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          <KpiCard label="Graduate employment rate" value={c.now.employmentRate} previous={c.before?.employmentRate} prevYear={c.prev} hint="Any paid work, including jobs that do not use the degree." />
          <KpiCard label="Degree-job alignment" value={c.now.matchRate} previous={c.before?.matchRate} prevYear={c.prev} hint="Employed graduates whose job uses their qualification." />
          <KpiCard label="Employer-reported competency gap" value={c.employerGapNow.rate} previous={c.employerGapBefore?.rate} prevYear={c.prev} higherIsBetter={false} hint={`${c.employerGapNow.gapReports} of ${c.employerGapNow.forms} employer forms report a gap.`} />
          <KpiCard label="Employed but under-utilised" value={c.now.hiddenRiskRate} previous={c.before?.hiddenRiskRate} prevYear={c.prev} higherIsBetter={false} hint="Employed, not degree-aligned and earning below RM3,000." />
          <KpiCard label="Programmes on early warning" value={flagged} unit={` of ${c.programmes.length}`} hint={c.year === latest ? "Based on the detection rules in section C." : `Early warnings are computed for the latest cohort (${latest}).`} />
        </div>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          The headline employment rate and degree-job alignment answer different questions. A programme can look excellent on the first and be declining on the second.
        </p>
      </section>

      {/* B. Programme intelligence */}
      <section id="where" aria-labelledby="sec-b" className="scroll-mt-24">
        <Section pad="md">
          <Heading letter="B" title="Programme intelligence" question="01 · Where is the risk?"><SampleBadge /><ViewAll href="/university/programmes">Compare programmes</ViewAll></Heading>
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-white/10">
                  <th className="px-2 py-2 font-medium">Programme</th>
                  <th className="px-2 py-2 text-right font-medium">Employment</th>
                  <th className="px-2 py-2 text-right font-medium">Degree-job alignment</th>
                  <th className="px-2 py-2 text-right font-medium">Alignment, 2-period change</th>
                  <th className="px-2 py-2 text-right font-medium">Employer gap reports</th>
                  <th className="px-2 py-2 font-medium">Early warning</th>
                  <th className="px-2 py-2"><span className="sr-only">Focus</span></th>
                </tr>
              </thead>
              <tbody>
                {c.programmes.map((p) => {
                  const selected = c.programmeId === p.id;
                  return (
                    <tr key={p.id} className={cn("border-b border-white/6", selected && "bg-white/6")}>
                      <td className="px-2 py-2.5"><p className="font-medium text-white">{p.name}</p><p className="text-xs text-muted-foreground">{p.respondents} respondents</p></td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums text-white">{Math.round(p.employment)}%</td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums text-white">{Math.round(p.alignment)}%</td>
                      <td className={cn("px-2 py-2.5 text-right font-mono tabular-nums", p.alignmentChange <= -5 ? "text-danger" : p.alignmentChange < 0 ? "text-caution" : "text-positive")}>{p.alignmentChange > 0 ? "+" : ""}{p.alignmentChange.toFixed(0)} pts</td>
                      <td className={cn("px-2 py-2.5 text-right font-mono tabular-nums", p.employerGapChange >= 10 ? "text-danger" : "text-white/85")}>{Math.round(p.employerGap)}% <span className="text-xs text-muted-foreground">of {p.forms}</span></td>
                      <td className="px-2 py-2.5">{p.risk === "None" ? <span className="text-xs text-muted-foreground">None</span> : <RiskLevel level={p.risk} />}</td>
                      <td className="px-2 py-2.5 text-right">
                        <Button size="sm" variant="ghost" aria-pressed={selected} onClick={() => setFilters({ programmeId: selected ? "all" : p.id })}>{selected ? "Show all" : "Focus"}</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      </section>

      {/* C. Early warning */}
      <section aria-labelledby="sec-c">
        <Section pad="md">
          <Heading letter="C" title="Early warning" question="01 · Where is the risk?"><ProvenanceBadge kind="generated" /><ViewAll href="/ceo/risks">All alerts ({c.alerts.length})</ViewAll></Heading>
          {top ? (
            <div className="grid gap-4">
              <AlertSummary item={top} onOpen={() => setOpenId(top.alert.id)} />
              {c.alerts.length > 1 && (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {c.alerts.slice(1).map((a) => (
                    <li key={a.alert.id}>
                      <button type="button" onClick={() => setOpenId(a.alert.id)} className="flex w-full items-start gap-2 rounded-xl border border-white/10 bg-white/4 p-3 text-left hover:border-white/25">
                        <Siren className="mt-0.5 size-4 shrink-0 text-danger" />
                        <span className="min-w-0 flex-1 text-sm text-white">{a.alert.title}<span className="block text-xs text-muted-foreground">{ALERT_STATUS_LABEL[a.state.status]}{a.state.owner ? ` · ${a.state.owner}` : ""}</span></span>
                        <RiskLevel level={a.alert.level} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No early warning for {programmeName(c.programmeId)} on the sample data.</p>
          )}
        </Section>
      </section>

      {/* D. Risk explanation */}
      <section id="why" aria-labelledby="sec-d" className="scroll-mt-24">
        <Section pad="md">
          <Heading letter="D" title={`Risk explanation · ${focus.name}`} question="02 · Why is the risk occurring?"><SampleBadge />{c.programmeId === "all" && <ProvenanceBadge kind="simulated" />}</Heading>
          {c.programmeId === "all" && <p className="-mt-1 mb-3 text-xs text-muted-foreground">Showing the highest-risk programme. Use Focus in section B to explain another programme.</p>}
          <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="mb-2 text-sm text-white/90">Employment holds, degree-job alignment falls and employers report more competency gaps.</p>
              <RiskTrendChart programmeId={c.focusId} />
            </div>
            <div className="grid content-start gap-4">
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Largest skills gaps against employer requirements</p>
                <SkillsGapBars rows={c.focusGap} limit={4} />
              </div>
              {focusAlert && (
                <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Evidence behind the warning</p>
                  <ul className="grid gap-1.5 text-sm text-white/85">{focusAlert.alert.evidence.map((e) => <li key={e}>• {e}</li>)}</ul>
                </div>
              )}
            </div>
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-caution/25 bg-caution/[0.07] px-3 py-2 text-xs leading-relaxed text-caution">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            These measures show a pattern, not a cause. Possible explanations to test: curriculum no longer matches employer requirements; graduates lack evidence of skills they have; or the local job market for the field has weakened. Section E proposes how to find out.
          </p>
        </Section>
      </section>

      {/* E. Recommended actions */}
      <section id="what" aria-labelledby="sec-e" className="scroll-mt-24">
        <Section pad="md">
          <Heading letter="E" title="Recommended actions" question="03 · What should the university do?"><ProvenanceBadge kind="generated" /><ViewAll href="/ceo/risks">Manage actions</ViewAll></Heading>
          {c.alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No action is recommended for this programme.</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {c.alerts.map((a) => (
                <li key={a.alert.id} className="flex flex-col rounded-2xl border border-white/10 bg-white/4 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="min-w-0 flex-1 text-xs text-muted-foreground">{PROGRAMME_BY_ID[a.alert.programmeId].name}</p>
                    <RiskLevel level={a.alert.level} />
                    <StatusBadge status={a.state.status} label={ALERT_STATUS_LABEL[a.state.status]} />
                  </div>
                  <p className="flex items-start gap-2 font-semibold text-white"><Wrench className="mt-0.5 size-4 shrink-0 text-brand-soft" />{a.alert.suggestedAction}</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/80"><span className="text-muted-foreground">Rationale: </span>{a.alert.rationale}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Decided by {a.alert.whoDecides}{a.state.owner ? ` · Owner: ${a.state.owner}` : " · No owner yet"}</p>
                  <div className="mt-auto pt-3">
                    <Button size="sm" variant="outline" onClick={() => setOpenId(a.alert.id)}>{a.intervention ? "Review the intervention" : "Assign and record an intervention"}</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Recommendations are produced by fixed rules from the evidence above. They are prompts for leadership judgement, not decisions.</p>
        </Section>
      </section>

      {/* F. Intervention monitoring */}
      <section id="worked" aria-labelledby="sec-f" className="scroll-mt-24">
        <Section pad="md">
          <Heading letter="F" title="Intervention monitoring" question="04 · Did the intervention work?"><ViewAll href="/university/interventions">All interventions</ViewAll></Heading>
          {scoped.length === 0 ? (
            <p className="text-sm text-muted-foreground">No intervention recorded{c.programmeId === "all" ? "" : ` for ${programmeName(c.programmeId)}`} yet. Record one from section E.</p>
          ) : (
            <div className="-mx-1 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-white/10">
                    <th className="px-2 py-2 font-medium">Intervention</th>
                    <th className="px-2 py-2 font-medium">Owner</th>
                    <th className="px-2 py-2 font-medium">Responds to</th>
                    <th className="px-2 py-2 font-medium">Status</th>
                    <th className="px-2 py-2 font-medium">Review date</th>
                  </tr>
                </thead>
                <tbody>
                  {scoped.map((iv) => (
                    <tr key={iv.id} className="border-b border-white/6">
                      <td className="px-2 py-2.5"><p className="font-medium text-white">{iv.title}</p><p className="text-xs text-muted-foreground">{iv.measure}</p></td>
                      <td className="px-2 py-2.5 text-white/85">{iv.department}</td>
                      <td className="px-2 py-2.5 text-xs text-white/85">{iv.alertId ? ALERT_BY_ID[iv.alertId]?.title : "Programme skills gap"}</td>
                      <td className="px-2 py-2.5"><div className="flex flex-wrap gap-1"><StatusBadge status={iv.status} />{iv.sample ? <SampleBadge /> : <ProvenanceBadge kind="user" />}</div></td>
                      <td className="px-2 py-2.5 font-mono text-xs text-white/85"><CalendarDays className="mr-1 inline size-3" />{fmt(iv.reviewDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </section>

      {/* G. Outcome monitoring */}
      <section aria-labelledby="sec-g">
        <Section pad="md">
          <Heading letter="G" title="Outcome monitoring: before and after" question="04 · Did the intervention work?" />
          {scoped.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing to compare yet.</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {scoped.map((iv) => {
                const alert = iv.alertId ? ALERT_BY_ID[iv.alertId] : undefined;
                const baseline = alert ? kpis(records(alert.programmeId, latest)) : null;
                return (
                  <li key={iv.id} className="rounded-2xl border border-white/10 bg-white/4 p-4">
                    <p className="font-semibold text-white">{iv.title}</p>
                    {alert && <p className="text-xs text-muted-foreground">{PROGRAMME_BY_ID[alert.programmeId].name}</p>}
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <div className="rounded-xl border border-white/10 p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Before</p>
                        <p className="mt-1 text-sm text-white">{iv.baseline}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 p-3">
                        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><Target className="size-3" />Target</p>
                        <p className="mt-1 text-sm text-white">{iv.target}</p>
                      </div>
                      <div className={cn("rounded-xl border p-3", iv.status === "completed" ? "border-positive/30 bg-positive/[0.07]" : "border-dashed border-white/15")}>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">After</p>
                        {iv.status === "completed" ? (
                          <p className="mt-1 flex items-start gap-1 text-sm text-white"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-positive" />Measured: {iv.actual}</p>
                        ) : (
                          <p className="mt-1 flex items-start gap-1 text-sm text-muted-foreground"><Hourglass className="mt-0.5 size-3.5 shrink-0" />Not measured yet. Due {fmt(iv.reviewDate)}.</p>
                        )}
                      </div>
                    </div>
                    {baseline && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Programme outcome to watch: degree-job alignment was {Math.round(baseline.matchRate)}% for the {latest} cohort (SAMPLE DATA). A change can only be judged when the next cohort is surveyed, and even then other factors may explain it.
                      </p>
                    )}
                    {iv.status === "completed" && iv.outcomeNote && <p className="mt-2 text-xs text-white/80">Learning: {iv.outcomeNote}</p>}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Graduate360 does not claim an improvement until an after measure is recorded. Results entered here are user-submitted and should be checked against the source before reporting.</p>
        </Section>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PrototypeNotice />
        <Link href="/ceo/board" className="inline-flex items-center gap-1 text-sm font-medium text-brand-soft hover:underline">Open the five-part dashboard board <ArrowRight className="size-4" /></Link>
      </div>

      <AlertWorkflowModal item={open} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}
