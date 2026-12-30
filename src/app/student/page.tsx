"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Area, AreaChart, CartesianGrid, Legend as RLegend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Avatar, LevelSelect, Section, Select, StatCard } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { EvidenceLegend, SkillProfile } from "@/components/passport/skill-profile";
import { useStudent } from "@/hooks/use-student";
import { useAppStore } from "@/lib/store";
import { PROGRAMME_BY_ID, SKILLS, skillName } from "@/data/institution";
import type { Level } from "@/types";

export default function PassportPage() {
  const { student, projects, records } = useStudent();
  const setSelf = useAppStore((s) => s.setSelfSkill);
  const [add, setAdd] = useState("");
  const [addLevel, setAddLevel] = useState<Level>(3);
  const count = (s: string) => records.filter((r) => r.status === s).length;

  // Skills development over time: cumulative evidenced and verified skills by month.
  const timeline = useMemo(() => {
    const events: { month: string; skill: string; kind: "evidence" | "verified" }[] = [];
    for (const p of projects) {
      if (p.evidenceUrl) p.skills.forEach((s) => events.push({ month: p.dateCompleted.slice(0, 7), skill: s, kind: "evidence" }));
      if (p.status === "verified" && p.verification) p.skills.forEach((s) => events.push({ month: p.verification!.at.slice(0, 7), skill: s, kind: "verified" }));
    }
    const months = [...new Set(events.map((e) => e.month))].sort();
    const evid = new Set<string>();
    const ver = new Set<string>();
    return months.map((m) => {
      events.filter((e) => e.month === m).forEach((e) => (e.kind === "verified" ? ver : evid).add(e.skill));
      return { month: m, "Supported by evidence": evid.size, Verified: ver.size };
    });
  }, [projects]);

  return (
    <div className="grid grid-cols-1 gap-5">
      <Section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={student.name} size={64} />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Graduate · Skills Passport</p>
            <h1 className="font-display text-2xl text-white sm:text-3xl">{student.name}</h1>
            <p className="text-sm text-muted-foreground">{student.year} · {PROGRAMME_BY_ID[student.programmeId]?.name}</p>
            <p className="mt-1 text-sm text-white/85">{student.headline}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/student/projects" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-medium text-white hover:bg-brand/90"><Plus className="size-4" />Add project</Link>
            <Link href="/student/profile" className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm text-white hover:bg-muted">Preview shareable profile</Link>
          </div>
        </div>
      </Section>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Skills in passport" value={records.length} />
        <StatCard label="Self-reported only" value={count("self")} />
        <StatCard label="Supported by evidence" value={count("evidence")} tone="brand" />
        <StatCard label="Verified" value={count("verified")} tone="positive" sub="By a lecturer or employer" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Section title="Skills profile" description="Bar length is your self-rated level. Colour shows how much evidence supports it.">
          <div className="mb-4"><EvidenceLegend /></div>
          <SkillProfile records={records} />
        </Section>
        <div className="grid content-start gap-5">
          <Section title="Skills development over time" description="Cumulative skills backed by evidence and by verification.">
            {timeline.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add a project with an evidence link to start your timeline.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeline} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="month" {...axisProps} />
                    <YAxis {...axisProps} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                    <Area type="stepAfter" dataKey="Supported by evidence" stroke={C.brand} fill={C.brand} fillOpacity={0.15} strokeWidth={2} />
                    <Area type="stepAfter" dataKey="Verified" stroke={C.positive} fill={C.positive} fillOpacity={0.2} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Section>
          <Section title="Self-reported skills" description="Your own rating. It never counts as verified.">
            <ul className="grid gap-2">
              {Object.entries(student.selfSkills).map(([id, l]) => (
                <li key={id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-white/90">{skillName(id)}</span>
                  <LevelSelect includeNone ariaLabel={`${skillName(id)} self rating`} value={l} onChange={(v) => { setSelf(id, v); toast.success(v ? `${skillName(id)} self-rated ${v}` : `${skillName(id)} removed`); }} />
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
              <Select aria-label="Add a skill" value={add} onChange={(e) => setAdd(e.target.value)}>
                <option value="" className="bg-ink-800">Add a skill</option>
                {SKILLS.filter((s) => student.selfSkills[s.id] === undefined).map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name}</option>)}
              </Select>
              <LevelSelect ariaLabel="New skill level" value={addLevel} onChange={setAddLevel} />
              <Button variant="outline" disabled={!add} onClick={() => { setSelf(add, addLevel); setAdd(""); toast.success("Skill added as self-reported"); }}>Add</Button>
            </div>
          </Section>
        </div>
      </div>
      <PrototypeNotice>Aina Sofea and her projects are fictional. Verifications marked SAMPLE VERIFICATION were not made by a real lecturer or employer.</PrototypeNotice>
    </div>
  );
}
