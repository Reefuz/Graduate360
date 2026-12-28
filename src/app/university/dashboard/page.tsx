"use client";

import Link from "next/link";
import { Users, Briefcase, Building2, Handshake, Landmark, GraduationCap } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Meter, Section, StatCard } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ChartTooltip, C, Legend, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useUniversityData } from "@/hooks/use-university";
import { employmentDistribution, employmentRate, medianSalary, readinessDistribution, underemploymentRate } from "@/lib/analytics";
import { isEmployerLive, isJobVisible, isOpportunityVisible } from "@/lib/selectors";
import { formatRM, timeAgo } from "@/lib/format";
import { useAppStore } from "@/lib/store";
import { useState } from "react";

const STATUS_COLOR: Record<string, string> = { employed: C.positive, underemployed: C.caution, seeking: C.brand, unemployed: C.danger, further_study: C.sand };

export default function UniversityDashboard() {
  const { university, graduates, gaps, partnerships, employers, jobs, opportunities, programmes, enrolments } = useUniversityData();
  const activity = useAppStore((s) => s.activity);
  const [now] = useState(() => Date.now());
  const dist = employmentDistribution(graduates);
  const readiness = readinessDistribution(graduates.map((g) => g.readiness));
  const partners = partnerships.filter((p) => p.universityId === university.id);
  const participating = employers.filter((e) => isEmployerLive(e));
  const liveOpps = opportunities.filter((o) => isOpportunityVisible(o, employers));
  const liveJobs = jobs.filter((j) => isJobVisible(j, employers));
  const myProgrammes = programmes.filter((p) => p.providerId === university.id);
  const myEnrol = enrolments.filter((e) => myProgrammes.some((p) => p.id === e.programmeId)).length;
  const topGaps = [...gaps].filter((g) => g.demand !== "Low").sort((a, b) => b.gap - a.gap).slice(0, 5);
  const med = medianSalary(graduates);
  const feed = activity.filter((a) => a.kind === "partnership" || a.kind === "programme" || a.text.includes(university.shortName)).slice(0, 6);

  return (
    <div className="grid gap-5">
      <Section>
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand/15 text-brand-soft"><Landmark className="size-7" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-sand">University environment</p>
            <h1 className="font-display text-3xl text-white sm:text-4xl">{university.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {university.location} · {university.faculties.length} faculties · Career Centre led by {university.contactName}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center sm:w-80">
            <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
              <p className="font-mono text-2xl font-semibold text-white">{Math.round(employmentRate(graduates))}%</p>
              <p className="text-[11px] text-muted-foreground">Employment rate</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
              <p className="font-mono text-2xl font-semibold text-caution">{Math.round(underemploymentRate(graduates))}%</p>
              <p className="text-[11px] text-muted-foreground">Of workers underemployed</p>
            </div>
          </div>
        </div>
      </Section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered graduates" value={graduates.length} icon={Users} sub={med ? `Median salary ${formatRM(med)}` : undefined} />
        <StatCard label="Participating employers" value={participating.length} icon={Building2} tone="sand" sub={`${partners.filter((p) => p.status === "active").length} are your partners`} />
        <StatCard label="Industry opportunities" value={liveOpps.length + liveJobs.length} icon={Briefcase} tone="positive" sub={`${liveJobs.length} vacancies · ${liveOpps.length} programmes`} />
        <StatCard label="Your training programmes" value={myProgrammes.length} icon={GraduationCap} sub={`${myEnrol} enrolments`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Graduate employment status" action={<Link href="/university/analytics" className="text-xs font-medium text-brand-soft hover:underline">Full analytics</Link>}>
          <div className="grid items-center gap-4 sm:grid-cols-[13rem_1fr]">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dist} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="92%" paddingAngle={2} stroke="none">
                    {dist.map((d) => <Cell key={d.status} fill={STATUS_COLOR[d.status]} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="grid gap-2 text-sm">
              {dist.map((d) => (
                <li key={d.status} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm" style={{ background: STATUS_COLOR[d.status] }} />
                  <span className="flex-1 text-muted-foreground">{d.name}</span>
                  <span className="font-mono text-white">{d.value}</span>
                  <span className="w-10 text-right font-mono text-xs text-muted-foreground">{graduates.length ? Math.round((d.value / graduates.length) * 100) : 0}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Section>
        <Section title="Graduate readiness distribution" description="Readiness Score bands across your graduates.">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={readiness} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Graduates" radius={[6, 6, 0, 0]}>
                  {readiness.map((r, i) => <Cell key={r.name} fill={[C.danger, C.caution, C.brand, C.positive][i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Section title="Largest competency gaps" description="Average required level minus your graduates' average level, for skills in high or medium demand." action={<Link href="/university/skills" className="text-xs font-medium text-brand-soft hover:underline">Skill gap intelligence</Link>}>
          <div className="grid gap-3">
            {topGaps.map((g) => (
              <div key={g.skillId}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-white/90">{g.name} <span className="text-muted-foreground">· {g.demand} demand, {g.postings} postings</span></span>
                  <span className="font-mono text-muted-foreground">{Math.round(g.meetingPct)}% meet level</span>
                </div>
                <Meter value={g.meetingPct} tone={g.meetingPct < 25 ? "danger" : g.meetingPct < 50 ? "caution" : "positive"} />
              </div>
            ))}
          </div>
          <Legend items={[{ label: "Share of graduates at or above the required level", color: C.caution }]} />
        </Section>
        <Section title="Collaboration activity" action={<Link href="/university/collaboration" className="text-xs font-medium text-brand-soft hover:underline">Open collaboration</Link>}>
          <div className="mb-3 flex gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground"><Handshake className="size-4 text-positive" />{partners.filter((p) => p.status === "active").length} active</span>
            <span className="text-muted-foreground">{partners.filter((p) => p.status === "proposed").length} proposed</span>
          </div>
          <ul className="grid gap-2">
            {feed.map((a) => (
              <li key={a.id} className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs">
                <p className="text-white/90">{a.text}</p>
                <p className="text-muted-foreground">{timeAgo(a.at, now)}</p>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      <PrototypeNotice>Fictional prototype data for {university.shortName}. Not official graduate tracer study results.</PrototypeNotice>
    </div>
  );
}
