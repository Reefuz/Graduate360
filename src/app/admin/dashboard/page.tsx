"use client";

import Link from "next/link";
import { Users, Building2, Landmark, BriefcaseBusiness, Send, GraduationCap, Handshake, AlertTriangle, ShieldCheck, Flag } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Section, StatCard } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { usePlatform } from "@/hooks/use-platform";
import { employmentDistribution, employmentRate } from "@/lib/analytics";

const STATUS_COLOR: Record<string, string> = { employed: C.positive, underemployed: C.caution, seeking: C.brand, unemployed: C.danger, further_study: C.sand };

export default function AdminDashboard() {
  const p = usePlatform();
  const dist = employmentDistribution(p.activeGrads);

  // Applications per week over the last 8 weeks.
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = new Date();
    end.setDate(end.getDate() - (7 - i) * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    const n = p.applications.filter((a) => {
      const t = new Date(a.appliedAt);
      return t > start && t <= end;
    }).length;
    return { name: end.toLocaleDateString("en-MY", { day: "numeric", month: "short" }), Applications: n };
  });

  const attention = [
    { icon: Building2, label: "Employer registrations awaiting review", n: p.totals.pendingEmployers, href: "/admin/employers" },
    { icon: ShieldCheck, label: "Job listings awaiting moderation", n: p.totals.pendingListings, href: "/admin/listings" },
    { icon: Flag, label: "Open content reports", n: p.totals.openReports, href: "/admin/content" },
  ];

  return (
    <div className="grid gap-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-sand">Administration environment</p>
        <h1 className="font-display text-3xl text-white sm:text-4xl">Platform overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">Live totals across every graduate, employer and university on Graduate360.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total graduates" value={p.totals.graduates} icon={Users} sub={`${Math.round(employmentRate(p.activeGrads))}% employment rate`} />
        <StatCard label="Registered employers" value={p.totals.employers} icon={Building2} tone="sand" sub={`${p.totals.pendingEmployers} pending approval`} />
        <StatCard label="Participating universities" value={p.totals.universities} icon={Landmark} />
        <StatCard label="Active job vacancies" value={p.totals.vacancies} icon={BriefcaseBusiness} tone="positive" />
        <StatCard label="Total applications" value={p.totals.applications} icon={Send} sub="Jobs and opportunities" />
        <StatCard label="Training opportunities" value={p.totals.training} icon={GraduationCap} tone="sand" sub="Programmes and industry opportunities" />
        <StatCard label="Active partnerships" value={p.totals.partnerships} icon={Handshake} tone="positive" />
        <StatCard label="Items needing attention" value={attention.reduce((a, x) => a + x.n, 0)} icon={AlertTriangle} tone="caution" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.1fr]">
        <Section title="Needs attention">
          <ul className="grid gap-2">
            {attention.map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-3 hover:border-white/20">
                  <a.icon className="size-4 text-sand" />
                  <span className="flex-1 text-sm text-white/90">{a.label}</span>
                  <span className={`font-mono text-lg ${a.n ? "text-caution" : "text-muted-foreground"}`}>{a.n}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Graduate employment distribution</p>
          <div className="grid items-center gap-3 sm:grid-cols-[10rem_1fr]">
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dist} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="92%" paddingAngle={2} stroke="none">
                    {dist.map((d) => <Cell key={d.status} fill={STATUS_COLOR[d.status]} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="grid gap-1.5 text-xs">
              {dist.map((d) => (
                <li key={d.status} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: STATUS_COLOR[d.status] }} /><span className="flex-1 text-muted-foreground">{d.name}</span><span className="font-mono text-white">{d.value}</span></li>
              ))}
            </ul>
          </div>
        </Section>
        <Section title="Recent system activity" description="Events recorded from all four environments." action={<Link href="/admin/analytics" className="text-xs font-medium text-brand-soft hover:underline">Platform analytics</Link>}>
          <ActivityFeed limit={9} />
        </Section>
      </div>

      <Section title="Application trend" description="Applications submitted per week, last 8 weeks.">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeks} margin={{ left: -16, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="adm-app" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={C.brand} stopOpacity={0.3} />
                  <stop offset="1" stopColor={C.brand} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis {...axisProps} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="Applications" stroke={C.brand} strokeWidth={2} fill="url(#adm-app)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <PrototypeNotice>Platform demonstration statistics built from fictional data. Not official Malaysian statistics.</PrototypeNotice>
    </div>
  );
}
