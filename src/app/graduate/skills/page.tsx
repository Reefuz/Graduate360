"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, CircleDashed, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { LevelSelect, Pill, Section, Select, SkillBar, StatCard } from "@/components/dashboard/kit";
import { ChartTooltip, C, Legend } from "@/components/charts/chart-kit";
import { useMe, useReadiness, useScoredJobs } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { analyseGap, recommendProgrammes } from "@/lib/calculations";
import { CAREER_PATHS, PATH_BY_ID, skillName } from "@/data/catalogue";
import { LEVEL_LABEL, type Level, type Requirement } from "@/types";
import { cn } from "@/lib/utils";

export default function SkillGapPage() {
  const me = useMe();
  const readiness = useReadiness();
  const scored = useScoredJobs();
  const career = useAppStore((s) => s.career);
  const programmes = useAppStore((s) => s.programmes);
  const enrolments = useAppStore((s) => s.enrolments);
  const setSkill = useAppStore((s) => s.setSkill);
  const removeSkill = useAppStore((s) => s.removeSkill);
  const setTargetPath = useAppStore((s) => s.setTargetPath);
  const enrol = useAppStore((s) => s.enrol);
  const [jobTarget, setJobTarget] = useState("");

  const target = useMemo((): { title: string; requirements: Requirement[]; sub: string } => {
    const job = scored.find((s) => s.job.id === jobTarget);
    if (job) return { title: job.job.title, requirements: job.job.requirements, sub: `${job.employer.name} vacancy` };
    const p = PATH_BY_ID[career.targetPathId];
    return { title: p.title, requirements: p.requirements, sub: p.description };
  }, [jobTarget, scored, career.targetPathId]);

  const gap = analyseGap(me.skills, target.requirements);
  const counts = {
    achieved: gap.rows.filter((r) => r.status === "achieved").length,
    improve: gap.rows.filter((r) => r.status === "improve").length,
    missing: gap.rows.filter((r) => r.status === "missing").length,
  };
  const myEnrolled = enrolments.filter((e) => e.graduateId === me.id).map((e) => e.programmeId);
  const recs = recommendProgrammes(gap.rows.filter((r) => r.status !== "achieved"), programmes, myEnrolled).slice(0, 4);
  const demand = (skillId: string) => scored.filter((s) => s.job.requirements.some((r) => r.skillId === skillId)).length;
  const avgMatch = scored.length ? Math.round(scored.reduce((a, s) => a + s.match.overall, 0) / scored.length) : 0;
  const strong = scored.filter((s) => s.match.overall >= 75).length;
  const radar = gap.rows.map((r) => ({ skill: skillName(r.skillId), Required: r.required, Current: r.current }));

  const change = (skillId: string, level: Level) => {
    const before = readiness.overall;
    if (level === 0) removeSkill(skillId);
    else setSkill(skillId, level, "self_assessment");
    toast.success(`${skillName(skillId)} updated to ${level ? LEVEL_LABEL[level] : "not yet"}`, {
      description: `Skill readiness, job matches, readiness score (was ${before}) and university analytics have been recalculated.`,
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="Module 3 · Skill gap analysis"
        title="Skill gap analysis"
        description="Choose a career path or a live vacancy and compare your proficiency with what employers require. Update a level and everything recalculates."
      />

      <Section title="Target role" className="mb-5">
        <div className="flex flex-wrap gap-2">
          {CAREER_PATHS.map((p) => {
            const on = !jobTarget && p.id === career.targetPathId;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => { setJobTarget(""); setTargetPath(p.id); }}
                className={cn("rounded-xl border px-3 py-2 text-sm transition-colors", on ? "border-sand/40 bg-sand/12 text-sand" : "border-white/12 text-white/80 hover:border-white/25")}
              >
                {p.title}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="jobtarget" className="text-xs text-muted-foreground">Or analyse a live vacancy:</label>
          <Select id="jobtarget" value={jobTarget} onChange={(e) => setJobTarget(e.target.value)} className="max-w-sm">
            <option value="" className="bg-ink-800">Use career path</option>
            {scored.map((s) => <option key={s.job.id} value={s.job.id} className="bg-ink-800">{s.job.title} · {s.employer.name}</option>)}
          </Select>
        </div>
      </Section>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={`Skill readiness for ${target.title}`} value={`${gap.readiness}%`} sub="Σ min(current, required) ÷ Σ required" />
        <StatCard label="Achieved · improve · missing" value={`${counts.achieved} · ${counts.improve} · ${counts.missing}`} tone="sand" />
        <StatCard label="Average job compatibility" value={`${avgMatch}%`} sub={`${strong} strong matches of ${scored.length} vacancies`} tone="positive" icon={TrendingUp} />
        <StatCard label="Graduate Readiness Score" value={readiness.overall} sub={`Skills component ${readiness.skills}%`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Section title={`Competencies for ${target.title}`} description={target.sub}>
          <div className="grid gap-3">
            {gap.rows.map((r) => (
              <div key={r.skillId} className="grid items-center gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-white/4 p-3 sm:grid-cols-[10rem_1fr_auto]">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-white">
                    {r.status === "achieved" ? <CheckCircle2 className="size-4 text-positive" /> : r.status === "improve" ? <CircleAlert className="size-4 text-caution" /> : <CircleDashed className="size-4 text-danger" />}
                    {skillName(r.skillId)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Required {LEVEL_LABEL[r.required]} · in {demand(r.skillId)} open roles</p>
                </div>
                <SkillBar current={r.current} required={r.required} />
                <div className="flex items-center gap-2">
                  <Pill tone={r.status === "achieved" ? "positive" : r.status === "improve" ? "caution" : "danger"}>
                    {r.status === "achieved" ? "Achieved" : r.status === "improve" ? "Improve" : "Missing"}
                  </Pill>
                  <LevelSelect includeNone ariaLabel={`Your ${skillName(r.skillId)} level`} value={r.current} onChange={(l) => change(r.skillId, l)} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">The white marker on each bar shows the required level.</p>
        </Section>

        <div className="grid content-start gap-5">
          <Section title="Current versus required">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radar} outerRadius="72%">
                  <PolarGrid stroke={C.grid} />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: C.axis, fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
                  <Radar name="Required" dataKey="Required" stroke={C.sand} fill={C.sand} fillOpacity={0.12} />
                  <Radar name="Current" dataKey="Current" stroke={C.brand} fill={C.brand} fillOpacity={0.3} />
                  <Tooltip content={<ChartTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <Legend items={[{ label: "Required", color: C.sand }, { label: "Your level", color: C.brand }]} />
          </Section>

          <Section title="Recommended learning" description="Ranked by proficiency points closed, then cost.">
            {recs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No further programmes close a gap for this role. Check enrolled courses in Learning.</p>
            ) : (
              <ul className="grid gap-2.5">
                {recs.map(({ programme, covers, closes }) => (
                  <li key={programme.id} className="rounded-xl border border-white/10 bg-white/4 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">{programme.title}</p>
                        <p className="text-xs text-muted-foreground">{programme.provider} · {programme.durationWeeks} weeks · {programme.costRM ? `RM ${programme.costRM}` : "Free"}</p>
                        <p className="mt-1 text-xs text-sand">Closes {closes} level{closes > 1 ? "s" : ""} in {covers.map(skillName).join(", ")}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => { enrol(programme.id); toast.success(`Enrolled in ${programme.title}`, { description: "Track progress in Learning." }); }}>
                        Enrol
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/graduate/learning" className="mt-3 inline-block text-xs font-medium text-brand-soft hover:underline">All programmes and opportunities</Link>
          </Section>
        </div>
      </div>
    </>
  );
}
