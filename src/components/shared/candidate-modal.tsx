"use client";

import { GraduationCap, MapPin, Briefcase, Mail } from "lucide-react";
import { Avatar, Meter, Modal, Pill, SkillBar, StatusBadge } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { readinessOf, universityName } from "@/lib/selectors";
import { scoreMatch, MATCH_WEIGHTS } from "@/lib/matching";
import { CATEGORY_BY_ID, FIELD_BY_ID, SKILL_BY_ID } from "@/data/catalogue";
import { formatDuration } from "@/lib/calculations";
import { formatRM } from "@/lib/format";
import { EDUCATION_LABEL, EMPLOYMENT_LABEL, LEVEL_LABEL, type Graduate, type Job } from "@/types";

/**
 * Graduate profile as seen by an employer or university. Contact details are
 * shown only when `showContact` is set (for example, the graduate applied).
 */
export function CandidateModal({
  graduate,
  job,
  open,
  onOpenChange,
  showContact = false,
  footer,
}: {
  graduate: Graduate | null;
  job?: Job | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  showContact?: boolean;
  footer?: React.ReactNode;
}) {
  const d = useAppStore((s) => s);
  if (!graduate) return null;
  const g = graduate;
  const readiness = readinessOf(g, d);
  const match = job ? scoreMatch(g, job) : null;
  const skills = Object.entries(g.skills).sort((a, b) => b[1] - a[1]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={g.name} description={`${g.programme} · ${universityName(d, g.universityId)}`} wide>
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={g.name} src={g.avatar} size={56} />
          <div className="grid flex-1 gap-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><GraduationCap className="size-3.5" />{EDUCATION_LABEL[g.level]} in {FIELD_BY_ID[g.fieldId]?.name} · CGPA {g.cgpa.toFixed(2)} · Class of {g.graduationYear}</span>
            <span className="flex items-center gap-1.5"><Briefcase className="size-3.5" />{formatDuration(g.experienceMonths)} experience{g.currentTitle ? ` · Currently ${g.currentTitle}` : ""}</span>
            <span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{g.location}</span>
            {showContact ? (
              <span className="flex items-center gap-1.5"><Mail className="size-3.5" />{g.email}</span>
            ) : (
              <span className="text-[11px]">Contact details are shared once the graduate applies.</span>
            )}
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-center">
              <p className="font-mono text-xl font-semibold text-white">{readiness}</p>
              <p className="text-[10px] text-muted-foreground">Readiness</p>
            </div>
            {match && (
              <div className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-center">
                <p className="font-mono text-xl font-semibold text-white">{match.overall}%</p>
                <p className="text-[10px] text-muted-foreground">Job match</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={g.employmentStatus} label={EMPLOYMENT_LABEL[g.employmentStatus]} />
          {g.interests.map((i) => <Pill key={i} tone="sand">{CATEGORY_BY_ID[i]?.name}</Pill>)}
          <Pill>Expects {formatRM(g.expectedSalary)}</Pill>
        </div>

        {g.bio && <p className="text-sm text-muted-foreground">{g.bio}</p>}

        {match && job && (
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <p className="mb-3 text-sm font-semibold text-white">Match for {job.title}</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(Object.keys(MATCH_WEIGHTS) as (keyof typeof MATCH_WEIGHTS)[]).map((k) => (
                <div key={k}>
                  <p className="mb-1 flex justify-between text-xs text-muted-foreground">
                    <span className="capitalize">{k === "interest" ? "Career interest" : k} · {MATCH_WEIGHTS[k] * 100}%</span>
                    <span className="font-mono text-white">{match[k]}%</span>
                  </p>
                  <Meter value={match[k]} tone={k === "qualification" ? "sand" : "brand"} />
                </div>
              ))}
            </div>
            <ul className="mt-3 grid gap-1 text-xs text-muted-foreground">
              {match.reasons.map((r) => <li key={r}>• {r}</li>)}
            </ul>
            {(match.missing.length > 0 || match.partial.length > 0) && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[...match.partial, ...match.missing].map((s) => (
                  <Pill key={s.skillId} tone={s.current ? "caution" : "danger"}>{s.name}: {s.current}/{s.required}</Pill>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-semibold text-white">Skill breakdown</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {skills.map(([id, l]) => {
              const req = job?.requirements.find((r) => r.skillId === id)?.level;
              return (
                <div key={id} className="grid grid-cols-[8rem_1fr_5.5rem] items-center gap-2 text-xs">
                  <span className="truncate text-white/90">{SKILL_BY_ID[id]?.name}</span>
                  <SkillBar current={l} required={req} />
                  <span className="text-right text-muted-foreground">{LEVEL_LABEL[l]}</span>
                </div>
              );
            })}
          </div>
        </div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">{footer}</div>}
      </div>
    </Modal>
  );
}
