"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend as RLegend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section, Select } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { MatchByProgrammeChart } from "@/components/ceo/outcome-charts";
import { byProgramme, kpis, records } from "@/lib/metrics";
import { downloadCSV } from "@/lib/csv";
import { PROGRAMMES, PROGRAMME_BY_ID, YEARS } from "@/data/institution";

export default function ProgrammeComparisonPage() {
  const [year, setYear] = useState(2025);
  const [a, setA] = useState("mkt");
  const [b, setB] = useState("acc");
  const rows = byProgramme(year);
  const ka = kpis(records(a, year));
  const kb = kpis(records(b, year));
  const compare = [
    { measure: "Employment", [PROGRAMME_BY_ID[a].short]: Math.round(ka.employmentRate), [PROGRAMME_BY_ID[b].short]: Math.round(kb.employmentRate) },
    { measure: "Job-match", [PROGRAMME_BY_ID[a].short]: Math.round(ka.matchRate), [PROGRAMME_BY_ID[b].short]: Math.round(kb.matchRate) },
    { measure: "Feel ready", [PROGRAMME_BY_ID[a].short]: Math.round(ka.readyRate), [PROGRAMME_BY_ID[b].short]: Math.round(kb.readyRate) },
    { measure: "Hidden risk", [PROGRAMME_BY_ID[a].short]: Math.round(ka.hiddenRiskRate), [PROGRAMME_BY_ID[b].short]: Math.round(kb.hiddenRiskRate) },
    { measure: "Choose us again", [PROGRAMME_BY_ID[a].short]: Math.round(ka.chooseAgainRate), [PROGRAMME_BY_ID[b].short]: Math.round(kb.chooseAgainRate) },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Programme comparison"
        title="Compare programme outcomes"
        description="Programme-level job matching and readiness, side by side."
        actions={
          <>
            <Select aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full sm:w-36">
              {YEARS.map((y) => <option key={y} value={y} className="bg-ink-800">Cohort {y}</option>)}
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                downloadCSV(`graduate360-programme-comparison-${year}.csv`, rows.map((r) => ({ programme: PROGRAMME_BY_ID[r.id].name, respondents: r.respondents, employment_pct: Math.round(r.employmentRate), job_match_pct: Math.round(r.matchRate), hidden_risk_pct: Math.round(r.hiddenRiskRate), ready_pct: Math.round(r.readyRate), satisfaction: r.satisfaction.toFixed(1), choose_again_pct: Math.round(r.chooseAgainRate) })));
                toast.success("Comparison exported");
              }}
            >
              <Download className="size-4" />Export CSV
            </Button>
          </>
        }
      />
      <Section className="mb-5" title="Sample programme comparison" action={<SampleBadge />}>
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <Select aria-label="First programme" value={a} onChange={(e) => setA(e.target.value)} className="w-full sm:w-60">{PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}</Select>
          <span className="text-muted-foreground">versus</span>
          <Select aria-label="Second programme" value={b} onChange={(e) => setB(e.target.value)} className="w-full sm:w-60">{PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}</Select>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compare} margin={{ left: -16, right: 8 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="measure" {...axisProps} />
              <YAxis {...axisProps} domain={[0, 100]} unit="%" />
              <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => `${v}%`} />} />
              <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
              <Bar dataKey={PROGRAMME_BY_ID[a].short} fill={C.brand} radius={[4, 4, 0, 0]} />
              <Bar dataKey={PROGRAMME_BY_ID[b].short} fill={C.sand} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <Section className="mb-5" title="Programme-level job matching" description={`Cohort ${year}`} action={<SampleBadge />}>
        <MatchByProgrammeChart year={year} />
      </Section>
      <PrototypeNotice />
    </>
  );
}
