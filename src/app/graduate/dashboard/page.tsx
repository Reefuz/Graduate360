"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, GraduationCap, Target, Wallet, PiggyBank, TrendingUp, CheckCircle2, Circle, Clock } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Avatar, Meter, Section, SkillBar, StatusBadge } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ReadinessPanel } from "@/components/graduate/readiness-panel";
import { JobCard, JobDetailModal, type ScoredJob } from "@/components/graduate/job-detail";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useMe, useReadiness, useScoredJobs } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { profileCompletion, universityName } from "@/lib/selectors";
import { analyseGap, calculateBudget, recommendProgrammes, salarySummary } from "@/lib/calculations";
import { CATEGORY_BY_ID, PATH_BY_ID, SALARY_BY_TITLE, skillName } from "@/data/catalogue";
import { formatRM, timeAgo } from "@/lib/format";
import { EDUCATION_LABEL, EMPLOYMENT_LABEL, LEVEL_LABEL } from "@/types";

export default function GraduateDashboard() {
  const me = useMe();
  const readiness = useReadiness();
  const scored = useScoredJobs();
  const universities = useAppStore((s) => s.universities);
  const career = useAppStore((s) => s.career);
  const programmes = useAppStore((s) => s.programmes);
  const notifications = useAppStore((s) => s.notifications);
  const [open, setOpen] = useState<ScoredJob | null>(null);
  const [now] = useState(() => Date.now());

  const completion = profileCompletion(me);
  const path = PATH_BY_ID[career.targetPathId];
  const gap = useMemo(() => analyseGap(me.skills, path.requirements), [me.skills, path]);
  const gaps = gap.rows.filter((r) => r.status !== "achieved");
  const recs = useMemo(() => recommendProgrammes(gaps, programmes).slice(0, 2), [gaps, programmes]);
  const budget = calculateBudget(career.budget);
  const sal = salarySummary(career.salaries);
  const titleBench = SALARY_BY_TITLE.find((t) => path.title.startsWith(t.title.split(" ")[0])) ?? SALARY_BY_TITLE[0];
  const recentNotes = notifications.filter((n) => n.role === "graduate").slice(0, 4);
  const salaryData = sal.sorted.map((s) => ({ date: s.date.slice(0, 7), amount: s.amount }));
  const firstName = me.name.split(" ")[0];
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="grid gap-5">
      {/* A. Overview */}
      <Section>
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <Avatar name={me.name} src={me.avatar} size={72} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-sand">{greeting}</p>
            <h1 className="font-display text-3xl text-white sm:text-4xl">Welcome back, {firstName}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your readiness score is <span className="font-mono text-white">{readiness.overall}</span> and{" "}
              {scored.filter((s) => s.match.overall >= 75).length} roles are strong matches today.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><GraduationCap className="size-3.5" />{EDUCATION_LABEL[me.level]}, {me.programme}</span>
              <span>{universityName({ universities }, me.universityId)} · Class of {me.graduationYear}</span>
              <span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{me.location}</span>
              <span className="flex items-center gap-1.5"><Target className="size-3.5" />Interest: {me.interests.map((i) => CATEGORY_BY_ID[i]?.name).join(", ")}</span>
            </div>
          </div>
          <div className="grid w-full gap-3 sm:grid-cols-2 md:w-72 md:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
              <p className="text-xs text-muted-foreground">Employment status</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <StatusBadge status={me.employmentStatus} label={EMPLOYMENT_LABEL[me.employmentStatus]} />
                {me.currentTitle && <span className="truncate text-xs text-white/85">{me.currentTitle}</span>}
              </div>
            </div>
            <Link href="/graduate/profile" className="rounded-2xl border border-white/10 bg-white/4 p-3 hover:border-white/20">
              <p className="flex justify-between text-xs text-muted-foreground">
                Profile completion <span className="font-mono text-white">{completion.percent}%</span>
              </p>
              <Meter value={completion.percent} tone="sand" className="mt-2" label="Profile completion" />
              {completion.missing[0] && <p className="mt-1.5 text-[11px] text-muted-foreground">Next: add {completion.missing[0].toLowerCase()}</p>}
            </Link>
          </div>
        </div>
      </Section>

      {/* B. Readiness */}
      <ReadinessPanel r={readiness} />

      {/* C. Job recommendations */}
      <Section
        title="Recommended for you"
        description="Ranked by the transparent matching formula: qualification 30%, skills 40%, experience 20%, interests 10%."
        action={
          <Link href="/graduate/jobs" className="inline-flex items-center gap-1 text-xs font-medium text-brand-soft hover:underline">
            All {scored.length} vacancies <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {scored.slice(0, 3).map((item) => (
            <JobCard key={item.job.id} item={item} onOpen={() => setOpen(item)} />
          ))}
        </div>
      </Section>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* D. Skill development */}
        <Section
          title="Skill development"
          description={`Readiness for ${path.title}`}
          action={<Link href="/graduate/skills" className="text-xs font-medium text-brand-soft hover:underline">Open skill gap</Link>}
        >
          <div className="mb-4 flex items-end justify-between">
            <p className="font-mono text-3xl font-semibold text-white">{gap.readiness}%</p>
            <p className="text-xs text-muted-foreground">{gap.rows.length - gaps.length} of {gap.rows.length} competencies achieved</p>
          </div>
          <div className="grid gap-2.5">
            {gap.rows.map((r) => (
              <div key={r.skillId} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-xs">
                <span className="truncate text-white/90">{skillName(r.skillId)}</span>
                <SkillBar current={r.current} required={r.required} />
                <span className="w-20 text-right text-muted-foreground">{r.current ? LEVEL_LABEL[r.current] : "Missing"}</span>
              </div>
            ))}
          </div>
          {recs.length > 0 && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Learning recommendations</p>
              <ul className="grid gap-2">
                {recs.map(({ programme, covers }) => (
                  <li key={programme.id}>
                    <Link href="/graduate/learning" className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm hover:border-white/20">
                      <span className="min-w-0">
                        <span className="block truncate text-white/90">{programme.title}</span>
                        <span className="text-xs text-muted-foreground">Covers {covers.map(skillName).join(", ")}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">{programme.durationWeeks} wks</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        {/* E. Salary overview */}
        <Section
          title="Salary overview"
          description="Based on your budget in Salary insights."
          action={<Link href="/graduate/salary" className="text-xs font-medium text-brand-soft hover:underline">Open calculator</Link>}
        >
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Wallet, label: "Current salary", value: me.currentSalary ? formatRM(me.currentSalary) : "Not employed" },
              { icon: Target, label: "Expected salary", value: formatRM(me.expectedSalary) },
              { icon: TrendingUp, label: `Illustrative median, ${titleBench.title}`, value: formatRM(titleBench.median) },
              { icon: PiggyBank, label: "Estimated monthly savings", value: formatRM(budget.estimatedSavings) },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/10 bg-white/4 p-3">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><s.icon className="size-3.5" />{s.label}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white">{s.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/4 p-3">
            <p className="flex justify-between text-xs text-muted-foreground">
              Disposable income after expenses <span className="font-mono text-white">{formatRM(budget.disposable)}</span>
            </p>
            <Meter value={career.budget.income > 0 ? (budget.totalExpenses / career.budget.income) * 100 : 0} tone="caution" className="mt-2" label="Share of income spent" />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Expenses take {budget.expenseRatio !== null ? Math.round(budget.expenseRatio * 100) : 0}% of income.
              {me.currentSalary !== null && me.currentSalary < titleBench.min && ` Your current salary is below the illustrative range for ${titleBench.title}.`}
            </p>
          </div>
          <PrototypeNotice className="mt-4" />
        </Section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        {/* F. Career progression */}
        <Section
          title="Career progression"
          description={sal.growth !== null ? `Latest change ${sal.growth >= 0 ? "+" : ""}${sal.growth.toFixed(1)}% · Since first record ${sal.totalGrowth?.toFixed(0)}%` : "Add salary records to see growth"}
          action={<Link href="/graduate/career" className="text-xs font-medium text-brand-soft hover:underline">Open tracker</Link>}
        >
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salaryData} margin={{ left: 4, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="dash-sal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={C.brand} stopOpacity={0.3} />
                    <stop offset="1" stopColor={C.brand} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} />
                <YAxis {...axisProps} width={52} tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`} />
                <Tooltip content={<ChartTooltip format={(v) => formatRM(v)} />} />
                <Area type="monotone" dataKey="amount" name="Monthly salary" stroke={C.brand} strokeWidth={2} fill="url(#dash-sal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Milestones</p>
              <ul className="grid gap-1.5 text-sm">
                {career.milestones.slice(0, 4).map((m) => (
                  <li key={m.id} className="flex items-center gap-2">
                    {m.status === "done" ? <CheckCircle2 className="size-4 shrink-0 text-positive" /> : m.status === "in_progress" ? <Clock className="size-4 shrink-0 text-sand" /> : <Circle className="size-4 shrink-0 text-muted-foreground" />}
                    <span className="truncate text-white/90">{m.title}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Skills timeline</p>
              <ul className="grid gap-1.5 text-sm">
                {career.skillHistory.slice(0, 4).map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-white/90">{skillName(h.skillId)}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{h.from} → {h.to} · {timeAgo(h.at, now)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        {/* H. Notifications */}
        <Section
          title="Notifications"
          action={<Link href="/graduate/notifications" className="text-xs font-medium text-brand-soft hover:underline">View all</Link>}
        >
          <ul className="grid gap-2.5">
            {recentNotes.map((n) => (
              <li key={n.id}>
                <Link href={n.href ?? "/graduate/notifications"} className="block rounded-xl border border-white/10 bg-white/4 px-3 py-2.5 hover:border-white/20">
                  <p className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-white">{n.title}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(n.createdAt, now)}</span>
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{n.body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <JobDetailModal item={open ? scored.find((s) => s.job.id === open.job.id) ?? open : null} open={!!open} onOpenChange={(o) => !o && setOpen(null)} />
    </div>
  );
}
