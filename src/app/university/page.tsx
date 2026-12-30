"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Siren } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section, StatusBadge } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { KpiCard, RiskLevel } from "@/components/ceo/ceo-parts";
import { QualityTrendChart, SalaryBandChart } from "@/components/ceo/outcome-charts";
import { ProgrammeFilter } from "@/components/university/programme-filter";
import { useAppStore } from "@/lib/store";
import { ALERTS, kpis, previousYear, programmeName, records, trend } from "@/lib/metrics";
import { downloadCSV } from "@/lib/csv";
import { ALERT_STATUS_LABEL } from "@/types";

export default function ProgrammeIntelligencePage() {
  const [programmeId, setProgrammeId] = useState("mkt");
  const [year, setYear] = useState(2025);
  const alertStates = useAppStore((s) => s.alertStates);
  const interventions = useAppStore((s) => s.interventions);
  const k = kpis(records(programmeId, year));
  const prev = previousYear(year);
  const p = prev ? kpis(records(programmeId, prev)) : null;
  const alerts = ALERTS.filter((a) => a.programmeId === programmeId);

  return (
    <>
      <PageHeader
        eyebrow="University Programme Intelligence"
        title="Graduate outcomes by programme"
        description="How well each programme's education is translating into well-matched, sustainable work."
        actions={
          <>
            <ProgrammeFilter programmeId={programmeId} year={year} onProgramme={setProgrammeId} onYear={setYear} />
            <Button
              variant="outline"
              onClick={() => {
                downloadCSV(`graduate360-${programmeId}-outcome-trend.csv`, trend(programmeId));
                toast.success("Outcome trend exported", { description: "CSV labelled as SAMPLE DATA." });
              }}
            >
              <Download className="size-4" />Export CSV
            </Button>
          </>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Employment rate" value={k.employmentRate} previous={p?.employmentRate} prevYear={prev} />
        <KpiCard label="Programme job-match rate" value={k.matchRate} previous={p?.matchRate} prevYear={prev} />
        <KpiCard label="Feel ready for work" value={k.readyRate} previous={p?.readyRate} prevYear={prev} />
        <KpiCard label="Mismatched and below RM3,000" value={k.hiddenRiskRate} previous={p?.hiddenRiskRate} prevYear={prev} higherIsBetter={false} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Employment quality trend" description={programmeName(programmeId)} action={<SampleBadge />}>
          <QualityTrendChart programmeId={programmeId} />
        </Section>
        <Section title="Salary bands by job match" description={`Cohort ${year}. Context for under-utilisation risk, not a salary prediction.`} action={<SampleBadge />}>
          <SalaryBandChart programmeId={programmeId} year={year} />
        </Section>
      </div>

      <Section className="mt-5" title="Risks and actions for this programme" description="Alerts the CEO dashboard raised for this programme and the actions taken.">
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hidden risk alert for {programmeName(programmeId)} on the sample data.</p>
        ) : (
          <ul className="grid gap-3">
            {alerts.map((a) => {
              const st = alertStates[a.id];
              const iv = interventions.find((x) => x.id === st?.interventionId);
              return (
                <li key={a.id} className="rounded-2xl border border-white/10 bg-white/4 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Siren className="size-4 text-danger" />
                    <p className="min-w-0 flex-1 text-sm font-semibold text-white">{a.title}</p>
                    <RiskLevel level={a.level} />
                    <StatusBadge status={st?.status ?? "new"} label={ALERT_STATUS_LABEL[st?.status ?? "new"]} />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{a.whatChanged}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Owner: <span className="text-white">{st?.owner ?? "not assigned"}</span>{iv && <> · Intervention: <span className="text-white">{iv.title}</span> ({iv.status.replace("_", " ")})</>}</p>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-4 text-xs">
          <Link href="/university/skills" className="font-medium text-brand-soft hover:underline">See which skills need attention</Link>
          <Link href="/university/interventions" className="font-medium text-brand-soft hover:underline">Track interventions</Link>
        </div>
      </Section>
      <PrototypeNotice className="mt-5" />
    </>
  );
}
