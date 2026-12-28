"use client";

import { AlertTriangle, Puzzle, Factory, Briefcase, TrendingUp, Handshake } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend as RLegend } from "recharts";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Pill, Section, StatCard } from "@/components/dashboard/kit";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { usePlatform } from "@/hooks/use-platform";
import { employmentRate, medianSalary, skillGapStats, underemploymentRate } from "@/lib/analytics";
import { FIELDS } from "@/data/catalogue";
import { formatRM } from "@/lib/format";
import { LOCATIONS } from "@/types";

function Insight({ icon: Icon, title, finding, children }: { icon: typeof AlertTriangle; title: string; finding: string; children: React.ReactNode }) {
  return (
    <Section>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sand/12 text-sand"><Icon className="size-4" /></span>
        <div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{finding}</p>
        </div>
      </div>
      {children}
    </Section>
  );
}

export default function InsightsPage() {
  const p = usePlatform();
  const g = p.activeGrads;
  const empRate = employmentRate(g);
  const underRate = underemploymentRate(g);
  const byField = FIELDS.map((f) => {
    const list = g.filter((x) => x.fieldId === f.id);
    return { name: f.name.replace(" & ", " & ").replace("Engineering", "Eng."), Underemployment: Math.round(underemploymentRate(list)), Employment: Math.round(employmentRate(list)), n: list.length };
  }).filter((x) => x.n >= 3);
  const gaps = skillGapStats(g, p.demand).filter((x) => x.demand !== "Low").sort((a, b) => b.gap - a.gap).slice(0, 8);
  const high = p.demand.filter((d) => d.demand === "High");
  const opportunity = LOCATIONS.map((l) => ({
    name: l,
    Vacancies: p.liveJobs.filter((j) => j.location === l).length + p.liveOpps.filter((o) => o.location === l).length,
    "Graduates seeking": g.filter((x) => x.location === l && (x.employmentStatus === "seeking" || x.employmentStatus === "unemployed" || x.employmentStatus === "underemployed")).length,
  }));
  const cohorts = [...new Set(g.map((x) => x.graduationYear))].sort().map((y) => {
    const list = g.filter((x) => x.graduationYear === y);
    return { name: String(y), "Median salary": medianSalary(list) ?? 0 };
  });
  const collab = p.universities.map((u) => ({
    name: u.shortName,
    Partnerships: p.partnerships.filter((x) => x.universityId === u.id && x.status === "active").length,
    "Opportunity applications": p.opportunityApplications.filter((a) => g.find((x) => x.id === a.graduateId)?.universityId === u.id).length,
  }));
  const oldest = cohorts[0];
  const newest = cohorts.at(-1);

  return (
    <>
      <PageHeader
        eyebrow="National graduate employability insights"
        title="What the platform data shows"
        description="Aggregated insights across every university, employer and graduate on Graduate360. These are platform demonstration statistics from fictional data, not official Malaysian national statistics."
      />
      <PrototypeNotice className="mb-5">Platform demonstration statistics only. Not produced by DOSM, MOHE or any official body.</PrototypeNotice>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Graduate employment rate" value={`${Math.round(empRate)}%`} sub="Excludes further studies" tone="positive" />
        <StatCard label="Underemployment among workers" value={`${Math.round(underRate)}%`} tone="caution" />
        <StatCard label="High-demand skills" value={high.length} sub={high.slice(0, 3).map((h) => h.name).join(", ")} tone="sand" />
        <StatCard label="Active university-industry partnerships" value={p.totals.partnerships} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Insight icon={AlertTriangle} title="Graduate employment challenges" finding={`${Math.round(underRate)}% of working graduates are in roles outside their field or below their qualification. Underemployment varies widely by field of study.`}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byField} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} interval={0} angle={-22} textAnchor="end" height={70} fontSize={10} />
                <YAxis {...axisProps} unit="%" domain={[0, 100]} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => `${v}%`} />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Bar dataKey="Employment" fill={C.positive} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Underemployment" fill={C.caution} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Insight>

        <Insight icon={Puzzle} title="Skills mismatch" finding={gaps[0] ? `${gaps[0].name} shows the largest gap: employers expect level ${gaps[0].avgRequired.toFixed(1)}, graduates average ${gaps[0].avgGraduate.toFixed(1)}. Only ${Math.round(gaps[0].meetingPct)}% meet it.` : "No gaps recorded."}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gaps.map((x) => ({ name: x.name, "Meeting required level": Math.round(x.meetingPct) }))} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid {...gridProps} horizontal={false} vertical />
                <XAxis type="number" {...axisProps} unit="%" domain={[0, 100]} />
                <YAxis type="category" dataKey="name" {...axisProps} width={118} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => `${v}%`} />} />
                <Bar dataKey="Meeting required level" radius={[0, 6, 6, 0]}>{gaps.map((x) => <Cell key={x.skillId} fill={x.meetingPct < 25 ? C.danger : x.meetingPct < 50 ? C.caution : C.positive} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Insight>

        <Insight icon={Factory} title="Industry competency demand" finding="Skills required by five or more live postings across all industries.">
          <ul className="grid gap-2">
            {p.demand.slice(0, 8).map((d) => (
              <li key={d.skillId} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
                <span className="flex-1 text-white">{d.name}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">{Object.keys(d.industries).length} industries</span>
                <span className="font-mono text-xs text-muted-foreground">{d.postings} postings</span>
                <Pill tone={d.demand === "High" ? "danger" : d.demand === "Medium" ? "caution" : "neutral"}>{d.demand}</Pill>
              </li>
            ))}
          </ul>
        </Insight>

        <Insight icon={Briefcase} title="Employment opportunities" finding="Live vacancies and opportunities compared with graduates who are seeking, unemployed or underemployed, by location.">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={opportunity} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Bar dataKey="Vacancies" fill={C.brand} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Graduates seeking" fill={C.sand} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Insight>

        <Insight
          icon={TrendingUp}
          title="Salary progression"
          finding={oldest && newest && oldest["Median salary"] && newest["Median salary"] ? `Median salary of the ${oldest.name} cohort is ${formatRM(oldest["Median salary"])} compared with ${formatRM(newest["Median salary"])} for ${newest.name} graduates. This is a cross-sectional comparison, not individual growth, and does not account for inflation.` : "Not enough salary data."}
        >
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cohorts} margin={{ left: -4, right: 12, top: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} width={44} tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`} />
                <Tooltip content={<ChartTooltip format={(v) => formatRM(v)} />} />
                <Line type="monotone" dataKey="Median salary" stroke={C.brand} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Insight>

        <Insight icon={Handshake} title="University-industry collaboration" finding="Active partnerships per university and how many of their graduates applied to industry opportunities.">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={collab} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Bar dataKey="Partnerships" fill={C.positive} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Opportunity applications" fill={C.brand} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Insight>
      </div>
    </>
  );
}
