"use client";

import { useMemo, useState } from "react";
import { Lightbulb, BookOpen } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend as RLegend } from "recharts";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Meter, Pill, Section, Segmented, StatCard } from "@/components/dashboard/kit";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useUniversityData } from "@/hooks/use-university";
import { INDUSTRIES } from "@/types";
import { cn } from "@/lib/utils";

export default function SkillIntelligencePage() {
  const { university, graduates, gaps, demand, programmes } = useUniversityData();
  const [type, setType] = useState<"all" | "technical" | "soft">("all");
  const list = gaps.filter((g) => type === "all" || g.type === type);
  const top = list.slice(0, 10);
  // Rank by gap weighted by postings, so niche skills with one posting do not dominate.
  const largest = [...list].sort((a, b) => b.gap * b.postings - a.gap * a.postings).slice(0, 6);
  const mostMissing = [...list].filter((g) => g.demand !== "Low").sort((a, b) => b.missingPct * b.postings - a.missingPct * a.postings).slice(0, 6);
  const compare = top.map((g) => ({ name: g.name, "Employer expectation": +g.avgRequired.toFixed(1), "Graduate average": +g.avgGraduate.toFixed(1) }));
  const industries = INDUSTRIES.filter((i) => demand.some((d) => d.industries[i]));

  const recommendations = useMemo(() => {
    const recs: { text: string; href?: string }[] = [];
    for (const g of [...gaps].filter((x) => x.demand !== "Low").sort((a, b) => b.gap - a.gap).slice(0, 4)) {
      const offered = programmes.filter((p) => p.visible && p.skills.some((s) => s.skillId === g.skillId));
      const ours = offered.some((p) => p.providerId === university.id);
      recs.push({
        text:
          g.type === "soft"
            ? `Embed ${g.name.toLowerCase()} practice (presentations, client briefs) into final-year assessments. Only ${Math.round(g.meetingPct)}% of graduates meet the expected level.`
            : ours
              ? `${g.name}: you already offer a programme. Promote it to the ${Math.round(100 - g.meetingPct)}% of graduates below the required level.`
              : `${g.name} appears in ${g.postings} live postings but only ${Math.round(g.meetingPct)}% of graduates meet the level. Consider a short course${offered.length ? ` or partner with ${offered[0].provider}` : ""}.`,
        href: ours ? "/university/training" : "/university/training",
      });
    }
    recs.push({ text: "Invite employers with the largest demand to co-design an industry project for final-year students.", href: "/university/collaboration" });
    return recs;
  }, [gaps, programmes, university.id]);

  return (
    <>
      <PageHeader
        eyebrow="Industry skill gap intelligence"
        title="Graduate competency versus industry demand"
        description={`Demand comes from live vacancies and opportunities on the platform. Competency comes from ${graduates.length} ${university.shortName} graduates' current skill profiles, so it updates when graduates or employers change data.`}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Most requested skill" value={demand[0]?.name ?? "None"} sub={demand[0] ? `${demand[0].postings} postings` : undefined} />
        <StatCard label="Largest competency gap" value={largest[0]?.name ?? "None"} sub={largest[0] ? `${largest[0].gap.toFixed(1)} levels below expectation` : undefined} tone="danger" />
        <StatCard label="Most commonly missing" value={mostMissing[0]?.name ?? "None"} sub={mostMissing[0] ? `${Math.round(mostMissing[0].missingPct)}% of graduates have no level` : undefined} tone="caution" />
        <StatCard label="High-demand skills" value={demand.filter((d) => d.demand === "High").length} sub="5 or more live postings" tone="sand" />
      </div>

      <Segmented className="mb-4" value={type} onChange={setType} options={[{ value: "all", label: "All skills" }, { value: "technical", label: "Technical" }, { value: "soft", label: "Soft skills" }]} />

      <Section className="mb-5" title="Employer expectation versus graduate competency" description="Average required level across postings compared with the average level held by your graduates (0 to 5).">
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compare} margin={{ left: -16, right: 8 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} interval={0} angle={-18} textAnchor="end" height={60} fontSize={10} />
              <YAxis {...axisProps} domain={[0, 5]} />
              <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => v.toFixed(1)} />} />
              <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
              <Bar dataKey="Employer expectation" fill={C.sand} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Graduate average" fill={C.brand} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <div className="mb-5 grid gap-5 xl:grid-cols-2">
        <Section title="Most requested industry skills">
          <ul className="divide-y divide-white/8">
            {list.slice(0, 8).map((d) => (
              <li key={d.skillId} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="flex-1 text-white">{d.name}</span>
                <span className="text-xs text-muted-foreground">{d.postings} postings · avg level {d.avgRequired.toFixed(1)}</span>
                <Pill tone={d.demand === "High" ? "danger" : d.demand === "Medium" ? "caution" : "neutral"}>{d.demand}</Pill>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Graduate readiness by competency" description="Share of graduates at or above the average required level.">
          <div className="grid gap-3">
            {list.slice(0, 8).map((g) => (
              <div key={g.skillId}>
                <p className="mb-1 flex justify-between text-xs"><span className="text-white/90">{g.name}</span><span className="font-mono text-muted-foreground">{Math.round(g.meetingPct)}% ready · {Math.round(g.missingPct)}% missing</span></p>
                <Meter value={g.meetingPct} tone={g.meetingPct < 25 ? "danger" : g.meetingPct < 50 ? "caution" : "positive"} />
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section className="mb-5" title="Skills demand by industry" description="Number of live postings in each industry that require the skill.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Skill</th>
                {industries.map((i) => <th key={i} className="px-2 py-2 text-center font-medium">{i}</th>)}
              </tr>
            </thead>
            <tbody>
              {list.slice(0, 10).map((d) => (
                <tr key={d.skillId} className="border-t border-white/6">
                  <td className="py-2 pr-3 text-white/90">{d.name}</td>
                  {industries.map((i) => {
                    const n = d.industries[i] ?? 0;
                    return (
                      <td key={i} className="px-2 py-1.5 text-center">
                        <span className={cn("inline-grid min-w-8 place-items-center rounded-md px-1.5 py-1 font-mono", n === 0 ? "text-muted-foreground/50" : n === 1 ? "bg-brand/15 text-brand-soft" : n === 2 ? "bg-brand/30 text-white" : "bg-brand/55 text-white")}>{n || "·"}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Recommendations to improve graduate preparedness" description="Generated from the gaps above with simple, transparent rules.">
        <ul className="grid gap-2">
          {recommendations.map((r) => (
            <li key={r.text} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/4 p-3 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-sand" />
              <span className="flex-1 text-white/90">{r.text}</span>
              {r.href && <Link href={r.href} className="shrink-0 text-xs font-medium text-brand-soft hover:underline"><BookOpen className="mr-1 inline size-3.5" />Act</Link>}
            </li>
          ))}
        </ul>
      </Section>
      <PrototypeNotice className="mt-5">Demonstration analytics built from fictional prototype data.</PrototypeNotice>
    </>
  );
}
