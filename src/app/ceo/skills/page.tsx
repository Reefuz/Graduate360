"use client";

import { Section } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { CeoTopBar, SkillsGapChart } from "@/components/ceo/ceo-parts";
import { useCeo } from "@/hooks/use-ceo";
import { PROGRAMMES, EMPLOYER_BY_ID, skillName } from "@/data/institution";
import { programmeName, skillsGap } from "@/lib/metrics";
import { cn } from "@/lib/utils";

export default function CeoSkillsPage() {
  const c = useCeo();
  const heat = PROGRAMMES.map((p) => ({ p, rows: skillsGap(p.id, c.year, c.requirements).filter((r) => r.proficiency !== null) }));

  return (
    <div className="grid gap-5">
      <CeoTopBar title="Skills gap intelligence" />
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Section title="Employer demand versus graduate proficiency" description={`${programmeName(c.programmeId)}, cohort ${c.year}. Demand updates when employers change requirements.`} action={<SampleBadge />}>
          <SkillsGapChart rows={c.gap} />
        </Section>
        <Section title="Skills gap detail" description="Gap = required level minus average self-reported level." action={<SampleBadge />}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[26rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-white/8"><th className="py-2 pr-2 font-medium">Skill</th><th className="px-2 py-2 font-medium">Required</th><th className="px-2 py-2 font-medium">Graduates</th><th className="px-2 py-2 font-medium">Below</th><th className="py-2 pl-2 font-medium">Employers</th></tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {c.gap.map((g) => (
                  <tr key={g.skillId}>
                    <td className="py-2 pr-2 text-white">{g.name}</td>
                    <td className="px-2 py-2 font-mono text-white/90">{g.demandLevel.toFixed(1)}</td>
                    <td className="px-2 py-2 font-mono text-white/90">{g.proficiency === null ? <span className="font-sans text-xs text-muted-foreground">Not surveyed</span> : g.proficiency.toFixed(1)}</td>
                    <td className={cn("px-2 py-2 font-mono", (g.belowPct ?? 0) >= 50 ? "text-caution" : "text-white/90")}>{g.belowPct === null ? "–" : `${Math.round(g.belowPct)}%`}</td>
                    <td className="py-2 pl-2 font-mono text-white/90">{g.employers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">&quot;Not surveyed&quot; means employers asked for the skill but the programme survey does not ask graduates about it, which is itself a gap in what the university measures.</p>
        </Section>
      </div>

      <Section title="Programme-level competency gaps" description={`Largest gaps per programme, cohort ${c.year}. Skills that may need curriculum or practical learning attention are highlighted.`} action={<SampleBadge />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {heat.map(({ p, rows }) => (
            <div key={p.id} className={cn("rounded-2xl border border-white/10 bg-white/4 p-4", c.programmeId === p.id && "border-brand-soft/40")}>
              <p className="text-sm font-semibold text-white">{p.name}</p>
              <ul className="mt-2 grid gap-2">
                {rows.slice(0, 3).map((r) => (
                  <li key={r.skillId} className="text-xs">
                    <div className="mb-1 flex justify-between"><span className={r.gap >= 1 ? "text-caution" : "text-white/85"}>{r.name}</span><span className="font-mono text-muted-foreground">{r.gap.toFixed(1)}</span></div>
                    <div className="h-1.5 rounded-full bg-white/8"><div className={cn("h-full rounded-full", r.gap >= 1 ? "bg-caution" : "bg-brand-soft")} style={{ width: `${Math.min(100, (r.gap / 2.5) * 100)}%` }} /></div>
                  </li>
                ))}
                {rows.length === 0 && <li className="text-xs text-muted-foreground">No requirements recorded.</li>}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Employer-demanded skills" description="Requirements recorded by sample employers in the Employer Verification Portal." action={<SampleBadge />}>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {c.requirements.filter((r) => c.programmeId === "all" || r.programmeIds.includes(c.programmeId)).map((r) => (
            <li key={r.id} className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs">
              <span className="text-white">{skillName(r.skillId)}</span> at level <span className="font-mono text-white">{r.level}</span>
              <span className="block text-muted-foreground">{EMPLOYER_BY_ID[r.employerId]?.name} · added {r.addedAt}</span>
            </li>
          ))}
        </ul>
      </Section>
      <PrototypeNotice />
    </div>
  );
}
