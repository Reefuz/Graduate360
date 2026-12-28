"use client";

import { useState } from "react";
import { Download, Wrench, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { SkillsGapChart } from "@/components/ceo/ceo-parts";
import { ProgrammeFilter } from "@/components/university/programme-filter";
import { InterventionForm, type InterventionPreset } from "@/components/university/intervention-form";
import { useAppStore } from "@/lib/store";
import { programmeName, skillsGap } from "@/lib/metrics";
import { downloadCSV } from "@/lib/csv";
import { EMPLOYER_BY_ID, PROGRAMME_BY_ID, skillName } from "@/data/institution";
import { cn } from "@/lib/utils";

export default function UniversitySkillsPage() {
  const requirements = useAppStore((s) => s.requirements);
  const [programmeId, setProgrammeId] = useState("mkt");
  const [year, setYear] = useState(2025);
  const [preset, setPreset] = useState<InterventionPreset | null>(null);
  const gap = skillsGap(programmeId, year, requirements);
  const reqs = requirements.filter((r) => r.programmeIds.includes(programmeId));
  const attention = gap.filter((g) => g.proficiency === null || g.gap >= 1 || (g.belowPct ?? 0) >= 50);
  const p = PROGRAMME_BY_ID[programmeId];

  return (
    <>
      <PageHeader
        eyebrow="Skills gap analysis"
        title="Which skills need more attention?"
        description="Employer competency requirements compared with graduates' self-reported proficiency. Requirements update live when employers change them."
        actions={
          <>
            <ProgrammeFilter programmeId={programmeId} year={year} onProgramme={setProgrammeId} onYear={setYear} />
            <Button
              variant="outline"
              onClick={() => {
                downloadCSV(`lebih-cukup-${programmeId}-skills-gap-${year}.csv`, gap.map((g) => ({ skill: g.name, employer_required_level: g.demandLevel.toFixed(1), graduate_avg_level: g.proficiency?.toFixed(1) ?? "not surveyed", graduates_below_required_pct: g.belowPct === null ? "" : Math.round(g.belowPct), employers: g.employers })));
                toast.success("Skills gap exported");
              }}
            >
              <Download className="size-4" />Export CSV
            </Button>
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Section title="Employer demand versus graduate proficiency" description={`${programmeName(programmeId)}, cohort ${year}`} action={<SampleBadge />}>
          <SkillsGapChart rows={gap} />
        </Section>
        <Section title="Curriculum improvement opportunities" description="Skills with a gap of 1 level or more, half of graduates below the required level, or not surveyed at all." action={<SampleBadge />}>
          {attention.length === 0 ? (
            <p className="text-sm text-muted-foreground">No skill currently meets the attention rule.</p>
          ) : (
            <ul className="grid gap-2.5">
              {attention.map((g) => (
                <li key={g.skillId} className="rounded-xl border border-white/10 bg-white/4 p-3">
                  <div className="flex flex-wrap items-start gap-2">
                    <Lightbulb className={cn("mt-0.5 size-4 shrink-0", g.proficiency === null ? "text-sand" : "text-caution")} />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium text-white">{g.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {g.proficiency === null
                          ? `Requested by ${g.employers} employer${g.employers > 1 ? "s" : ""} but not included in the graduate survey. Add it to the survey to measure it.`
                          : `Required ${g.demandLevel.toFixed(1)}, graduates average ${g.proficiency.toFixed(1)}; ${Math.round(g.belowPct ?? 0)}% below required.`}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setPreset({
                          title: `Practical ${g.name.toLowerCase()} workshop with an industry brief`,
                          department: `Faculty of ${p.faculty} leadership`,
                          measure: `Share of final-year ${p.short} students with a verified project showing ${g.name}`,
                          baseline: "To be measured at start of semester",
                          targetGroup: `Final-year ${p.short} students`,
                          hypothesis: `If students practise ${g.name.toLowerCase()} on a real brief and get it verified, more will meet the employer-required level.`,
                        })
                      }
                    >
                      <Wrench className="size-3.5" />Create intervention
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      <Section className="mt-5" title="Employer competency requirements" description={`Requirements that apply to ${p.name}.`} action={<SampleBadge />}>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {reqs.map((r) => (
            <li key={r.id} className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs">
              <span className="text-white">{skillName(r.skillId)}</span> · level <span className="font-mono text-white">{r.level}</span>
              <span className="block text-muted-foreground">{EMPLOYER_BY_ID[r.employerId]?.name} · {r.addedAt}</span>
              {r.note && <span className="block text-muted-foreground">“{r.note}”</span>}
            </li>
          ))}
        </ul>
      </Section>
      <PrototypeNotice className="mt-5" />
      {preset && <InterventionForm key={preset.title} preset={preset} open onOpenChange={(o) => !o && setPreset(null)} />}
    </>
  );
}
