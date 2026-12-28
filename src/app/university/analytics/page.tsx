"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend as RLegend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { EmptyState, Field, Section, Select, StatCard } from "@/components/dashboard/kit";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useUniversityData } from "@/hooks/use-university";
import { employmentDistribution, employmentRate, gradeYearTrend, groupOutcomes, medianSalary, readinessDistribution, salaryDistribution, STATUS_ORDER } from "@/lib/analytics";
import { formatRM } from "@/lib/format";
import { EDUCATION_LABEL, EMPLOYMENT_LABEL } from "@/types";

const STATUS_COLOR: Record<string, string> = {
  [EMPLOYMENT_LABEL.employed]: C.positive,
  [EMPLOYMENT_LABEL.underemployed]: C.caution,
  [EMPLOYMENT_LABEL.seeking]: C.brand,
  [EMPLOYMENT_LABEL.unemployed]: C.danger,
  [EMPLOYMENT_LABEL.further_study]: C.sand,
};
const shortFaculty = (f: string) => f.replace(/^Faculty of /, "");

export default function UniversityAnalyticsPage() {
  const { university, graduates } = useUniversityData();
  const [faculty, setFaculty] = useState("");
  const [programme, setProgramme] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("");

  const programmes = university.faculties.filter((f) => !faculty || f.name === faculty).flatMap((f) => f.programmes);
  const years = [...new Set(graduates.map((g) => g.graduationYear))].sort();
  const list = useMemo(
    () =>
      graduates.filter(
        (g) => (!faculty || g.faculty === faculty) && (!programme || g.programme === programme) && (!year || g.graduationYear === Number(year)) && (!status || g.employmentStatus === status),
      ),
    [graduates, faculty, programme, year, status],
  );

  const dist = employmentDistribution(list);
  const byFaculty = groupOutcomes(list, (g) => shortFaculty(g.faculty));
  const byLevel = groupOutcomes(list, (g) => EDUCATION_LABEL[g.level]);
  const trend = gradeYearTrend(list);
  const salary = salaryDistribution(list);
  const readiness = readinessDistribution(list.map((g) => g.readiness));
  const med = medianSalary(list);
  const filtered = faculty || programme || year || status;
  const count = (s: string) => dist.find((d) => d.status === s)?.value ?? 0;

  const stacked = (data: Record<string, unknown>[]) => (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: -16, right: 8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="name" {...axisProps} interval={0} fontSize={10} />
        <YAxis {...axisProps} allowDecimals={false} />
        <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
        {STATUS_ORDER.map((s) => <Bar key={s} dataKey={EMPLOYMENT_LABEL[s]} stackId="a" fill={STATUS_COLOR[EMPLOYMENT_LABEL[s]]} />)}
      </BarChart>
    </ResponsiveContainer>
  );

  return (
    <>
      <PageHeader eyebrow="Graduate employability analytics" title="Employment outcomes" description={`Live outcomes for ${university.shortName} graduates registered on Graduate360. Filters apply to every chart.`} />
      <Section className="mb-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end">
          <Field label="Faculty" htmlFor="ff">
            <Select id="ff" value={faculty} onChange={(e) => { setFaculty(e.target.value); setProgramme(""); }}>
              <option value="" className="bg-ink-800">All faculties</option>
              {university.faculties.map((f) => <option key={f.name} className="bg-ink-800">{f.name}</option>)}
            </Select>
          </Field>
          <Field label="Academic programme" htmlFor="fp">
            <Select id="fp" value={programme} onChange={(e) => setProgramme(e.target.value)}>
              <option value="" className="bg-ink-800">All programmes</option>
              {programmes.map((p) => <option key={p} className="bg-ink-800">{p}</option>)}
            </Select>
          </Field>
          <Field label="Graduation year" htmlFor="fy">
            <Select id="fy" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="" className="bg-ink-800">All years</option>
              {years.map((y) => <option key={y} className="bg-ink-800">{y}</option>)}
            </Select>
          </Field>
          <Field label="Employment status" htmlFor="fs">
            <Select id="fs" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="" className="bg-ink-800">All statuses</option>
              {STATUS_ORDER.map((s) => <option key={s} value={s} className="bg-ink-800">{EMPLOYMENT_LABEL[s]}</option>)}
            </Select>
          </Field>
          <Button variant="ghost" disabled={!filtered} onClick={() => { setFaculty(""); setProgramme(""); setYear(""); setStatus(""); }}>Reset</Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{list.length} of {graduates.length} graduates in view.</p>
      </Section>

      {list.length === 0 ? (
        <EmptyState title="No graduates match these filters" />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Employed" value={count("employed")} tone="positive" />
            <StatCard label="Underemployed" value={count("underemployed")} tone="caution" />
            <StatCard label="Seeking employment" value={count("seeking")} />
            <StatCard label="Unemployed" value={count("unemployed")} tone="danger" />
            <StatCard label="Further studies" value={count("further_study")} tone="sand" />
            <StatCard label="Employment rate" value={`${Math.round(employmentRate(list))}%`} sub={med ? `Median ${formatRM(med)}` : undefined} />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Section title="Employment outcomes by faculty"><div className="h-72">{stacked(byFaculty)}</div></Section>
            <Section title="Employment outcomes by qualification"><div className="h-72">{stacked(byLevel)}</div></Section>
            <Section title="Employment trend by graduation year" description="Employment rate excludes graduates in further studies.">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ left: -16, right: 12, top: 8 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="name" {...axisProps} />
                    <YAxis {...axisProps} domain={[0, 100]} unit="%" />
                    <Tooltip content={<ChartTooltip format={(v) => `${v}%`} />} />
                    <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                    <Line type="monotone" dataKey="Employment rate" stroke={C.positive} strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Underemployment rate" stroke={C.caution} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Section>
            <Section title="Salary distribution" description="Current monthly salary of working graduates.">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salary} margin={{ left: -16, right: 8 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="name" {...axisProps} />
                    <YAxis {...axisProps} allowDecimals={false} />
                    <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                    <Bar dataKey="value" name="Graduates" fill={C.brand} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Section>
            <Section title="Graduate readiness distribution" className="xl:col-span-2">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={readiness} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid {...gridProps} horizontal={false} vertical />
                    <XAxis type="number" {...axisProps} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...axisProps} width={90} />
                    <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                    <Bar dataKey="value" name="Graduates" radius={[0, 6, 6, 0]}>
                      {readiness.map((r, i) => <Cell key={r.name} fill={[C.danger, C.caution, C.brand, C.positive][i]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Section>
          </div>
        </>
      )}
      <PrototypeNotice className="mt-5">Fictional prototype data. Not official graduate tracer study or national statistics.</PrototypeNotice>
    </>
  );
}
