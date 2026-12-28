"use client";

import { Info } from "lucide-react";
import { Section, StatCard } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { CeoTopBar } from "@/components/ceo/ceo-parts";
import { MatchByProgrammeChart, QualityTrendChart, SalaryBandChart, SatisfactionChart } from "@/components/ceo/outcome-charts";
import { useCeo } from "@/hooks/use-ceo";
import { byProgramme, programmeName } from "@/lib/metrics";
import { cn } from "@/lib/utils";

export default function OutcomesPage() {
  const c = useCeo();
  const rows = byProgramme(c.year);
  const k = c.now;
  return (
    <div className="grid gap-5">
      <CeoTopBar title="Graduate outcomes intelligence" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Respondents (sample cohort)" value={k.respondents} sub={programmeName(c.programmeId)} />
        <StatCard label="Matched and earning RM3,000+" value={`${Math.round(k.lebihCukupRate)}%`} sub="Share of all respondents" tone="positive" />
        <StatCard label="Average satisfaction" value={`${k.satisfaction.toFixed(1)} / 5`} tone="sand" />
        <StatCard label="Would choose us again" value={`${Math.round(k.chooseAgainRate)}%`} />
      </div>
      <PrototypeNotice />

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Employment quality trend" description="Employment, job-match, matched with RM3,000+ and readiness over reporting periods." action={<SampleBadge />}>
          <QualityTrendChart programmeId={c.programmeId} />
        </Section>
        <Section title="Matched and mismatched employment" description={`By programme, cohort ${c.year}.`} action={<SampleBadge />}>
          <MatchByProgrammeChart year={c.year} />
        </Section>
        <Section title="Salary bands" description={`${programmeName(c.programmeId)}, cohort ${c.year}.`} action={<SampleBadge />}>
          <SalaryBandChart programmeId={c.programmeId} year={c.year} />
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />Salary is contextual insight about cukup makan risk. It is not a salary prediction or a promise of future pay.
          </p>
        </Section>
        <Section title="Graduate satisfaction" description="1 = very dissatisfied, 5 = very satisfied." action={<SampleBadge />}>
          <SatisfactionChart programmeId={c.programmeId} year={c.year} />
        </Section>
      </div>

      <Section title="Employment by programme" description={`Cohort ${c.year}. Career readiness and employment quality side by side.`} action={<SampleBadge />}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-white/8">
                <th className="py-2.5 pr-3 font-medium">Programme</th>
                <th className="px-3 py-2.5 font-medium">Employment</th>
                <th className="px-3 py-2.5 font-medium">Degree job-match</th>
                <th className="px-3 py-2.5 font-medium">Hidden risk</th>
                <th className="px-3 py-2.5 font-medium">Feel ready</th>
                <th className="px-3 py-2.5 font-medium">Satisfaction</th>
                <th className="py-2.5 pl-3 font-medium">Choose us again</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 font-mono">
              {rows.map((r) => (
                <tr key={r.id} className={cn(c.programmeId === r.id && "bg-brand/[0.08]")}>
                  <td className="py-2.5 pr-3 font-sans text-white">{r.name}</td>
                  <td className="px-3 py-2.5 text-white/90">{Math.round(r.employmentRate)}%</td>
                  <td className={cn("px-3 py-2.5", r.matchRate < 60 ? "text-caution" : "text-white/90")}>{Math.round(r.matchRate)}%</td>
                  <td className={cn("px-3 py-2.5", r.hiddenRiskRate >= 25 ? "text-danger" : "text-white/90")}>{Math.round(r.hiddenRiskRate)}%</td>
                  <td className="px-3 py-2.5 text-white/90">{Math.round(r.readyRate)}%</td>
                  <td className="px-3 py-2.5 text-white/90">{r.satisfaction.toFixed(1)}</td>
                  <td className="py-2.5 pl-3 text-white/90">{Math.round(r.chooseAgainRate)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
