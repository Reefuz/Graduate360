"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend as RLegend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Section } from "@/components/dashboard/kit";
import { ChartTooltip, C, SERIES, axisProps, gridProps } from "@/components/charts/chart-kit";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { usePlatform } from "@/hooks/use-platform";
import { employmentDistribution, employmentRate, medianSalary, readinessDistribution } from "@/lib/analytics";
import { formatRM } from "@/lib/format";
import { INDUSTRIES } from "@/types";

const STATUS_COLOR: Record<string, string> = { employed: C.positive, underemployed: C.caution, seeking: C.brand, unemployed: C.danger, further_study: C.sand };

export default function AdminAnalyticsPage() {
  const p = usePlatform();
  const dist = employmentDistribution(p.activeGrads);
  const readiness = readinessDistribution(p.readiness);
  const industry = INDUSTRIES.map((i) => ({
    name: i,
    Employers: p.employers.filter((e) => e.industry === i && e.status === "approved").length,
    Vacancies: p.liveJobs.filter((j) => j.industry === i).length,
  })).filter((x) => x.Employers || x.Vacancies);
  const demand = p.demand.slice(0, 10).map((d) => ({ name: d.name, Postings: d.postings }));
  const salary = INDUSTRIES.map((i) => {
    const jobs = p.liveJobs.filter((j) => j.industry === i);
    return { name: i, "Avg advertised midpoint": jobs.length ? Math.round(jobs.reduce((a, j) => a + (j.salaryMin + j.salaryMax) / 2, 0) / jobs.length) : 0 };
  }).filter((x) => x["Avg advertised midpoint"] > 0);
  const months = Array.from({ length: 6 }, (_, k) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - k));
    const key = d.toISOString().slice(0, 7);
    return {
      name: d.toLocaleDateString("en-MY", { month: "short" }),
      Applications: p.applications.filter((a) => a.appliedAt.slice(0, 7) === key).length,
      "Opportunity applications": p.opportunityApplications.filter((a) => a.appliedAt.slice(0, 7) === key).length,
    };
  });
  const unis = p.universities.map((u) => {
    const gs = p.activeGrads.filter((g) => g.universityId === u.id);
    return {
      name: u.shortName,
      Graduates: gs.length,
      Partnerships: p.partnerships.filter((x) => x.universityId === u.id && x.status === "active").length,
      "Employment rate": Math.round(employmentRate(gs)),
      median: medianSalary(gs),
    };
  });

  return (
    <>
      <PageHeader eyebrow="Platform analytics" title="Central intelligence dashboard" description="Cross-platform charts computed live from the shared demonstration dataset." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Graduate employment distribution">
          <div className="grid items-center gap-4 sm:grid-cols-[12rem_1fr]">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dist} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="92%" paddingAngle={2} stroke="none">
                    {dist.map((d) => <Cell key={d.status} fill={STATUS_COLOR[d.status]} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="grid gap-2 text-sm">
              {dist.map((d) => <li key={d.status} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: STATUS_COLOR[d.status] }} /><span className="flex-1 text-muted-foreground">{d.name}</span><span className="font-mono text-white">{d.value}</span></li>)}
            </ul>
          </div>
        </Section>
        <Section title="Graduate readiness distribution">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readiness} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Graduates" radius={[6, 6, 0, 0]}>{readiness.map((r, i) => <Cell key={r.name} fill={[C.danger, C.caution, C.brand, C.positive][i]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Industry participation and job availability">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={industry} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} interval={0} angle={-18} textAnchor="end" height={56} fontSize={10} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Bar dataKey="Employers" fill={C.sand} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Vacancies" fill={C.brand} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Skill demand" description="Live postings requiring each skill.">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demand} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid {...gridProps} horizontal={false} vertical />
                <XAxis type="number" {...axisProps} allowDecimals={false} />
                <YAxis type="category" dataKey="name" {...axisProps} width={118} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <Bar dataKey="Postings" fill={C.brand} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Application trends" description="Applications per month.">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={months} margin={{ left: -16, right: 12, top: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Line type="monotone" dataKey="Applications" stroke={C.brand} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Opportunity applications" stroke={C.sand} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Salary insights" description="Average advertised salary midpoint of live vacancies by industry.">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salary} margin={{ left: -6, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} interval={0} angle={-18} textAnchor="end" height={56} fontSize={10} />
                <YAxis {...axisProps} width={44} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => formatRM(v)} />} />
                <Bar dataKey="Avg advertised midpoint" radius={[6, 6, 0, 0]}>{salary.map((s, i) => <Cell key={s.name} fill={SERIES[i % SERIES.length]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="University participation" className="xl:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr className="border-b border-white/8"><th className="py-2 font-medium">University</th><th className="py-2 font-medium">Graduates</th><th className="py-2 font-medium">Active partnerships</th><th className="py-2 font-medium">Employment rate</th><th className="py-2 font-medium">Median salary</th></tr></thead>
              <tbody className="divide-y divide-white/6">
                {unis.map((u) => (
                  <tr key={u.name}>
                    <td className="py-2.5 text-white">{u.name}</td>
                    <td className="py-2.5 font-mono text-white/90">{u.Graduates}</td>
                    <td className="py-2.5 font-mono text-white/90">{u.Partnerships}</td>
                    <td className="py-2.5 font-mono text-white/90">{u["Employment rate"]}%</td>
                    <td className="py-2.5 font-mono text-white/90">{u.median ? formatRM(u.median) : "n/a"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
        <Section title="Full activity log" className="xl:col-span-2"><ActivityFeed limit={30} /></Section>
      </div>
      <PrototypeNotice className="mt-5">Platform demonstration statistics built from fictional data. Not official Malaysian statistics.</PrototypeNotice>
    </>
  );
}
