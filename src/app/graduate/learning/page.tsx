"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, Clock, MapPin, Users, CalendarDays, Award } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, LevelSelect, MatchPill, Meter, Modal, Pill, Section, Segmented, Select, StatusBadge } from "@/components/dashboard/kit";
import { useMe } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { analyseGap, recommendProgrammes } from "@/lib/calculations";
import { scoreMatch } from "@/lib/matching";
import { isOpportunityVisible } from "@/lib/selectors";
import { PATH_BY_ID, skillName } from "@/data/catalogue";
import { formatRM } from "@/lib/format";
import { LEVEL_LABEL, OPPORTUNITY_LABEL, type Level, type Programme } from "@/types";

export default function LearningPage() {
  const me = useMe();
  const { programmes, enrolments, opportunities, opportunityApplications, employers, career } = useAppStore((s) => s);
  const enrol = useAppStore((s) => s.enrol);
  const setProgress = useAppStore((s) => s.setProgress);
  const complete = useAppStore((s) => s.completeEnrolment);
  const setSkill = useAppStore((s) => s.setSkill);
  const applyOpp = useAppStore((s) => s.applyToOpportunity);
  const [tab, setTab] = useState<"recommended" | "mine" | "all" | "opportunities">("recommended");
  const [provider, setProvider] = useState("");
  const [confirm, setConfirm] = useState<{ programme: Programme; levels: Record<string, Level> } | null>(null);

  const mine = enrolments.filter((e) => e.graduateId === me.id);
  const enrolledIds = mine.map((e) => e.programmeId);
  const path = PATH_BY_ID[career.targetPathId];
  const gaps = analyseGap(me.skills, path.requirements).rows.filter((r) => r.status !== "achieved");
  const recs = recommendProgrammes(gaps, programmes, enrolledIds);
  const visibleProgrammes = programmes.filter((p) => p.visible && (!provider || p.providerType === provider));
  const opps = opportunities
    .filter((o) => isOpportunityVisible(o, employers))
    .map((o) => ({
      o,
      employer: employers.find((e) => e.id === o.employerId)!,
      score: scoreMatch(me, { title: o.title, industry: employers.find((e) => e.id === o.employerId)!.industry, categoryId: "", minEducation: "diploma", fieldIds: [], minExperienceMonths: 0, requirements: o.requirements }).skills,
      applied: opportunityApplications.some((a) => a.opportunityId === o.id && a.graduateId === me.id),
    }))
    .sort((a, b) => b.score - a.score);

  const finish = (programme: Programme, enrolmentId: string) => {
    complete(enrolmentId);
    const levels: Record<string, Level> = {};
    programme.skills.forEach((s) => (levels[s.skillId] = Math.max(me.skills[s.skillId] ?? 0, s.level) as Level));
    setConfirm({ programme, levels });
  };

  const ProgrammeCard = ({ p, extra }: { p: Programme; extra?: React.ReactNode }) => {
    const enrolled = enrolledIds.includes(p.id);
    return (
      <Section className="flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-semibold text-white">{p.title}</p>
            <p className="text-sm text-muted-foreground">{p.provider}</p>
          </div>
          <Pill tone={p.costRM ? "neutral" : "positive"}>{p.costRM ? formatRM(p.costRM) : "Free"}</Pill>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Clock className="size-3.5" />{p.durationWeeks} weeks · {p.hours} hours</span>
          <span>{p.mode}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {p.skills.map((s) => <Pill key={s.skillId} tone="brand">{skillName(s.skillId)} → {LEVEL_LABEL[s.level]}</Pill>)}
        </div>
        {extra}
        <div className="mt-auto flex justify-end pt-4">
          {enrolled ? (
            <Pill tone="positive"><CheckCircle2 className="size-3" />Enrolled</Pill>
          ) : (
            <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => { enrol(p.id); toast.success(`Enrolled in ${p.title}`); }}>
              Enrol
            </Button>
          )}
        </div>
      </Section>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Learning recommendations"
        title="Learning and opportunities"
        description={`Recommendations target your gaps for ${path.title}. Completing a course lets you update your proficiency, which recalculates matches and readiness.`}
      />
      <Segmented
        className="mb-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: "recommended", label: "Recommended", count: recs.length },
          { value: "mine", label: "My courses", count: mine.length },
          { value: "all", label: "All programmes", count: programmes.filter((p) => p.visible).length },
          { value: "opportunities", label: "Industry opportunities", count: opps.length },
        ]}
      />

      {tab === "recommended" &&
        (recs.length === 0 ? (
          <EmptyState icon={BookOpen} title="No gaps left to close for this role" body="Choose another target role in Skill gap to see new recommendations." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {recs.map(({ programme, covers, closes }) => (
              <ProgrammeCard key={programme.id} p={programme} extra={<p className="mt-3 text-xs text-sand">Closes {closes} proficiency level{closes > 1 ? "s" : ""} in {covers.map(skillName).join(", ")}</p>} />
            ))}
          </div>
        ))}

      {tab === "mine" &&
        (mine.length === 0 ? (
          <EmptyState icon={BookOpen} title="You are not enrolled in any course" />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {mine.map((e) => {
              const p = programmes.find((x) => x.id === e.programmeId);
              if (!p) return null;
              return (
                <Section key={e.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-white">{p.title}</p>
                      <p className="text-sm text-muted-foreground">{p.provider} · {p.durationWeeks} weeks</p>
                    </div>
                    <StatusBadge status={e.status} label={e.status === "completed" ? "Completed" : "In progress"} />
                  </div>
                  <div className="mt-4">
                    <p className="mb-1.5 flex justify-between text-xs text-muted-foreground">Progress <span className="font-mono text-white">{e.progress}%</span></p>
                    {e.status === "completed" ? (
                      <Meter value={100} tone="positive" label="Course progress" />
                    ) : (
                      <Slider value={[e.progress]} max={99} step={1} onValueChange={(v) => setProgress(e.id, Array.isArray(v) ? v[0] : v)} aria-label={`${p.title} progress`} />
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.skills.map((s) => <Pill key={s.skillId}>{skillName(s.skillId)}</Pill>)}
                  </div>
                  <div className="mt-4 flex justify-end">
                    {e.status === "completed" ? (
                      <span className="flex items-center gap-1.5 text-xs text-positive"><Award className="size-4" />Certificate recorded {e.completedAt && new Date(e.completedAt).toLocaleDateString("en-MY")}</span>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => finish(p, e.id)}>Mark as completed</Button>
                    )}
                  </div>
                </Section>
              );
            })}
          </div>
        ))}

      {tab === "all" && (
        <>
          <div className="mb-4 flex items-center gap-2">
            <label htmlFor="prov" className="text-xs text-muted-foreground">Provider</label>
            <Select id="prov" value={provider} onChange={(e) => setProvider(e.target.value)} className="w-full sm:w-48">
              <option value="" className="bg-ink-800">All providers</option>
              <option value="university" className="bg-ink-800">Universities</option>
              <option value="employer" className="bg-ink-800">Employers</option>
              <option value="platform" className="bg-ink-800">Graduate360</option>
            </Select>
          </div>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {visibleProgrammes.map((p) => <ProgrammeCard key={p.id} p={p} />)}
          </div>
        </>
      )}

      {tab === "opportunities" && (
        <div className="grid gap-4 md:grid-cols-2">
          {opps.map(({ o, employer, score, applied }) => (
            <Section key={o.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Pill tone="sand">{OPPORTUNITY_LABEL[o.type]}</Pill>
                  <p className="mt-2 text-base font-semibold text-white">{o.title}</p>
                  <p className="text-sm text-muted-foreground">{employer.name}</p>
                </div>
                <div className="text-right">
                  <MatchPill score={score} />
                  <p className="mt-1 text-[10px] text-muted-foreground">skill fit</p>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{o.description}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="size-3.5" />{o.location}</span>
                <span className="flex items-center gap-1"><Clock className="size-3.5" />{o.durationMonths} month{o.durationMonths > 1 ? "s" : ""}</span>
                <span className="flex items-center gap-1"><Users className="size-3.5" />{o.positions} positions</span>
                <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />Apply by {new Date(o.deadline).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}</span>
                {o.allowanceRM > 0 && <span>{formatRM(o.allowanceRM)} / month</span>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {o.requirements.map((r) => <Pill key={r.skillId} tone={(me.skills[r.skillId] ?? 0) >= r.level ? "positive" : "neutral"}>{skillName(r.skillId)}</Pill>)}
              </div>
              <div className="mt-4 flex justify-end">
                {applied ? (
                  <Pill tone="positive"><CheckCircle2 className="size-3" />Applied</Pill>
                ) : (
                  <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => { applyOpp(o.id); toast.success(`Applied for ${o.title}`); }}>
                    Apply
                  </Button>
                )}
              </div>
            </Section>
          ))}
        </div>
      )}

      <Modal
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Update your proficiency"
        description={confirm ? `You completed ${confirm.programme.title}. Confirm the level you now hold for each skill it covers.` : undefined}
      >
        {confirm && (
          <div className="grid gap-4">
            {confirm.programme.skills.map((s) => (
              <div key={s.skillId} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/4 p-3">
                <div>
                  <p className="text-sm font-medium text-white">{skillName(s.skillId)}</p>
                  <p className="text-xs text-muted-foreground">Current: {me.skills[s.skillId] ? LEVEL_LABEL[me.skills[s.skillId]] : "none"} · Course teaches {LEVEL_LABEL[s.level]}</p>
                </div>
                <LevelSelect ariaLabel={`${skillName(s.skillId)} level`} value={confirm.levels[s.skillId]} onChange={(l) => setConfirm((c) => c && { ...c, levels: { ...c.levels, [s.skillId]: l } })} />
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirm(null)}>Keep current levels</Button>
              <Button
                className="bg-brand text-white hover:bg-brand/90"
                onClick={() => {
                  Object.entries(confirm.levels).forEach(([id, l]) => setSkill(id, l, "course"));
                  toast.success("Proficiency updated", { description: "Matches, skill gaps and your readiness score have been recalculated." });
                  setConfirm(null);
                }}
              >
                Update skills
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
