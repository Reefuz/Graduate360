"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, MapPin, Building2, Briefcase, CheckCircle2, CircleAlert, CircleDashed, Calculator, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { MatchPill, Meter, Modal, Pill, SkillBar, StatusBadge, TextArea } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { formatRMRange, formatRM } from "@/lib/format";
import { MATCH_WEIGHTS, matchBand, MATCH_BAND_LABEL, type MatchResult } from "@/lib/matching";
import { SALARY_BY_INDUSTRY, skillName } from "@/data/catalogue";
import { DEMO_GRADUATE_ID } from "@/data/graduates";
import { APPLICATION_LABEL, EDUCATION_LABEL, type Employer, type Job } from "@/types";
import { cn } from "@/lib/utils";

export interface ScoredJob {
  job: Job;
  employer: Employer;
  match: MatchResult;
}

export function JobCard({ item, onOpen }: { item: ScoredJob; onOpen: () => void }) {
  const { job, employer, match } = item;
  const saved = useAppStore((s) => s.savedJobIds.includes(job.id));
  const toggleSave = useAppStore((s) => s.toggleSaveJob);
  const gaps = match.missing.length + match.partial.length;
  return (
    <GlassCard interactive pad="sm" className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onOpen} className="text-left text-base font-semibold text-white hover:underline">
            {job.title}
          </button>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{employer.name}</p>
        </div>
        <MatchPill score={match.overall} />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><MapPin className="size-3.5" />{job.location}</span>
        <span className="flex items-center gap-1"><Briefcase className="size-3.5" />{job.employmentType}</span>
        <span className="font-mono text-white/90">{formatRMRange(job.salaryMin, job.salaryMax)}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <p className="mb-1 flex justify-between text-muted-foreground"><span>Qualification</span><span className="font-mono text-white">{match.qualification}%</span></p>
          <Meter value={match.qualification} tone="sand" label="Qualification relevance" />
        </div>
        <div>
          <p className="mb-1 flex justify-between text-muted-foreground"><span>Skills</span><span className="font-mono text-white">{match.skills}%</span></p>
          <Meter value={match.skills} label="Skill compatibility" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {job.requirements.slice(0, 5).map((r) => {
          const have = match.matched.some((m) => m.skillId === r.skillId);
          return (
            <Pill key={r.skillId} tone={have ? "positive" : "neutral"}>
              {have && <CheckCircle2 className="size-3" />}
              {skillName(r.skillId)}
            </Pill>
          );
        })}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <p className="text-xs text-muted-foreground">{gaps === 0 ? "No missing competencies" : `${gaps} competenc${gaps === 1 ? "y" : "ies"} to develop`}</p>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={saved ? "Remove from saved jobs" : "Save job"}
            onClick={() => toast.success(toggleSave(job.id) ? "Job saved" : "Removed from saved jobs")}
          >
            {saved ? <BookmarkCheck className="size-4 text-sand" /> : <Bookmark className="size-4" />}
          </Button>
          <Button size="sm" variant="outline" onClick={onOpen}>
            View details
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}

const COMPONENTS: { key: keyof typeof MATCH_WEIGHTS; label: string; explain: string }[] = [
  { key: "qualification", label: "Qualification relevance", explain: "60% field of study fit, 40% education level" },
  { key: "skills", label: "Skill compatibility", explain: "Share of required proficiency you meet. Required skills count double." },
  { key: "experience", label: "Work experience", explain: "Your months of experience against the role minimum" },
  { key: "interest", label: "Career interest", explain: "100 if the role is in your interests, 60 if in a related industry" },
];

export function JobDetailModal({ item, open, onOpenChange }: { item: ScoredJob | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const application = useAppStore((s) =>
    item ? s.applications.find((a) => a.jobId === item.job.id && a.graduateId === DEMO_GRADUATE_ID && a.status !== "withdrawn") : undefined,
  );
  const saved = useAppStore((s) => (item ? s.savedJobIds.includes(item.job.id) : false));
  const toggleSave = useAppStore((s) => s.toggleSaveJob);
  const apply = useAppStore((s) => s.applyToJob);
  const setOffered = useAppStore((s) => s.setOfferedSalary);
  const [note, setNote] = useState("");
  const [applying, setApplying] = useState(false);

  if (!item) return null;
  const { job, employer, match } = item;
  const band = matchBand(match.overall);
  const bench = SALARY_BY_INDUSTRY.find((b) => b.industry === job.industry);
  const benchPos = bench ? (job.salaryMax < bench.min ? "below" : job.salaryMin > bench.max ? "above" : "within") : null;

  return (
    <Modal open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setApplying(false); }} title={job.title} description={`${employer.name} · ${job.department}`} wide>
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Pill><MapPin className="size-3" />{job.location}</Pill>
          <Pill><Briefcase className="size-3" />{job.employmentType}</Pill>
          <Pill><Building2 className="size-3" />{job.industry}</Pill>
          <Pill tone="sand">{formatRMRange(job.salaryMin, job.salaryMax)} / month</Pill>
          {application && <StatusBadge status={application.status} label={`Application: ${APPLICATION_LABEL[application.status]}`} />}
        </div>

        <div className="grid gap-4 rounded-2xl border border-white/10 bg-white/4 p-4 sm:grid-cols-[auto_1fr]">
          <div className="text-center sm:pr-4">
            <p className="font-mono text-4xl font-semibold text-white">{match.overall}%</p>
            <p className={cn("text-xs font-medium", band === "strong" ? "text-positive" : band === "potential" ? "text-sand" : "text-muted-foreground")}>
              {MATCH_BAND_LABEL[band]}
            </p>
          </div>
          <div className="grid gap-2.5">
            {COMPONENTS.map((c) => (
              <div key={c.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-white/90">
                    {c.label} <span className="text-muted-foreground">· weight {MATCH_WEIGHTS[c.key] * 100}%</span>
                  </span>
                  <span className="font-mono text-white">{match[c.key]}%</span>
                </div>
                <Meter value={match[c.key]} tone={c.key === "qualification" ? "sand" : "brand"} label={c.label} />
                <p className="mt-0.5 text-[11px] text-muted-foreground">{c.explain}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">Why this is recommended</h3>
          <ul className="grid gap-1.5 text-sm text-muted-foreground">
            {match.reasons.map((r) => (
              <li key={r} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-sand" />{r}</li>
            ))}
            {match.overqualified && (
              <li className="flex gap-2 text-caution"><CircleAlert className="mt-0.5 size-4 shrink-0" />This role may be below your qualification level.</li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">Skills: your level against the requirement</h3>
          <div className="grid gap-2.5">
            {[...match.matched, ...match.partial, ...match.missing].map((s) => (
              <div key={s.skillId} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 truncate text-white/90">
                  {s.current >= s.required ? <CheckCircle2 className="size-3.5 shrink-0 text-positive" /> : s.current > 0 ? <CircleAlert className="size-3.5 shrink-0 text-caution" /> : <CircleDashed className="size-3.5 shrink-0 text-danger" />}
                  {s.name}
                </span>
                <SkillBar current={s.current} required={s.required} />
                <span className="w-24 text-right font-mono text-muted-foreground">
                  {s.current}/{s.required} {s.importance === "preferred" && "· pref"}
                </span>
              </div>
            ))}
          </div>
          {match.missing.length + match.partial.length > 0 && (
            <Link href="/graduate/skills" className="mt-3 inline-block text-xs font-medium text-brand-soft hover:underline">
              Close these gaps in Skill gap and Learning
            </Link>
          )}
        </div>

        <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/4 p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Requirements</p>
            <p className="mt-1 text-white/90">
              {EDUCATION_LABEL[job.minEducation]} or above · {job.minExperienceMonths > 0 ? `${job.minExperienceMonths}+ months experience` : "No experience required"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Salary against illustrative {job.industry} benchmark</p>
            <p className="mt-1 text-white/90">
              {bench ? (
                <>
                  {formatRM(bench.min)} to {formatRM(bench.max)} ·{" "}
                  <span className={benchPos === "below" ? "text-caution" : "text-positive"}>{benchPos} range</span>
                </>
              ) : (
                "No benchmark"
              )}
            </p>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-2">{job.description}</p>
        </div>

        {applying && !application && (
          <div className="grid gap-2">
            <label htmlFor="cover" className="text-xs font-medium text-white/85">Short note to the employer (optional)</label>
            <TextArea id="cover" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Why are you interested in this role?" />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => toast.success(toggleSave(job.id) ? "Job saved" : "Removed from saved jobs")}>
              {saved ? <BookmarkCheck className="size-4 text-sand" /> : <Bookmark className="size-4" />}
              {saved ? "Saved" : "Save"}
            </Button>
            <Link
              href="/graduate/salary"
              onClick={() => setOffered(Math.round((job.salaryMin + job.salaryMax) / 2))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-sm text-white hover:bg-muted"
            >
              <Calculator className="size-4" /> Check this offer
            </Link>
          </div>
          {application ? (
            <Link href="/graduate/applications" className="text-sm font-medium text-brand-soft hover:underline">
              Track application
            </Link>
          ) : applying ? (
            <Button
              className="bg-brand text-white hover:bg-brand/90"
              onClick={() => {
                apply(job.id, note.trim() || undefined);
                setApplying(false);
                setNote("");
                toast.success(`Application sent to ${employer.name}`, { description: "It now appears in the employer's applicant list." });
              }}
            >
              <Send className="size-4" /> Submit application
            </Button>
          ) : (
            <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setApplying(true)}>
              Apply now
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
