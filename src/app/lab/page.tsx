"use client";

import Link from "next/link";
import { Mic, Lightbulb, Beaker, ClipboardCheck, ShieldAlert, ArrowRight, ScrollText } from "lucide-react";
import { Meter, Section, StatCard } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { INTERVIEW_TARGETS, MAIN_INTERVIEW_QUESTION, NON_NEGOTIABLES } from "@/data/framework";

export default function LabOverview() {
  const s = useAppStore((st) => st);
  const filledRows = s.discovery.filter((r) => r.spokeTo && r.pain && r.feature && r.proof).length;
  const answered = s.checklist.filter((c) => c.status === "answered").length;
  const progress = [
    { label: "Graduate interviews", n: s.graduateInterviews.length, target: INTERVIEW_TARGETS.graduate },
    { label: "Employer interviews", n: s.employerInterviews.length, target: INTERVIEW_TARGETS.employer },
    { label: "Leadership and department interviews", n: s.leadershipInterviews.length, target: INTERVIEW_TARGETS.leadership },
  ];

  return (
    <div className="grid gap-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-sand">Living Lab</p>
        <h1 className="font-display text-3xl text-white sm:text-4xl">Prove the problem, then test the fix</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          The workspace for stakeholder interviews, insights, experiments and team decisions. Research records start empty: progress only moves when the team records real work.
        </p>
      </div>

      <Section>
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-white"><ShieldAlert className="size-4 text-sand" />Two non-negotiable rules</p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {NON_NEGOTIABLES.map((r, i) => (
            <li key={r} className="rounded-2xl border border-sand/25 bg-sand/[0.07] p-4 text-sm text-white/90"><span className="mr-2 font-mono text-sand">{i + 1}.</span>{r}</li>
          ))}
        </ol>
      </Section>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Section title="Research progress" description={`Central graduate question: “${MAIN_INTERVIEW_QUESTION}”`} action={<Link href="/lab/interviews" className="text-xs font-medium text-brand-soft hover:underline">Record interviews</Link>}>
          <div className="grid gap-4">
            {progress.map((p) => (
              <div key={p.label}>
                <p className="mb-1.5 flex justify-between text-sm"><span className="text-white/90">{p.label}</span><span className="font-mono text-muted-foreground">{p.n} of {p.target}</span></p>
                <Meter value={(p.n / p.target) * 100} tone={p.n >= p.target ? "positive" : "brand"} label={p.label} />
              </div>
            ))}
          </div>
        </Section>
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Assumptions to test" value={s.insights.filter((i) => i.status === "assumption").length} icon={Lightbulb} tone="sand" />
          <StatCard label="Validated insights" value={s.insights.filter((i) => i.status === "validated").length} icon={Lightbulb} tone="positive" />
          <StatCard label="Experiments running" value={s.experiments.filter((e) => e.status === "running").length} icon={Beaker} sub={`${s.experiments.length} in total`} />
          <StatCard label="Decision checklist" value={`${answered}/${s.checklist.length}`} icon={ClipboardCheck} sub={`${filledRows} of ${s.discovery.length} discovery rows complete`} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { href: "/lab/evidence", icon: ScrollText, title: "Evidence standards", body: "Data labels, metric definitions, validation questions and SDGs." },
          { href: "/lab/interviews", icon: Mic, title: "Interviews", body: "Graduates, employers, leadership and departments." },
          { href: "/lab/insights", icon: Lightbulb, title: "Insight board", body: "Pain points, quotes and assumptions." },
          { href: "/lab/experiments", icon: Beaker, title: "Experiment tracker", body: "Hypotheses, interventions and one-semester results." },
          { href: "/lab/discovery", icon: ClipboardCheck, title: "Discovery and decisions", body: "Stakeholder table and team checklist." },
        ].map((x) => (
          <Link key={x.href} href={x.href} className="glass glass-interactive group rounded-3xl p-5">
            <x.icon className="size-5 text-brand-soft" />
            <p className="mt-3 font-semibold text-white">{x.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{x.body}</p>
            <p className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-soft">Open <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></p>
          </Link>
        ))}
      </div>
    </div>
  );
}
