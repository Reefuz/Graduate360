"use client";

import { BadgeCheck, FileText, MessageSquare } from "lucide-react";
import { Avatar, Section } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { EvidenceChip, ProjectRecord } from "@/components/passport/skill-profile";
import { useStudent } from "@/hooks/use-student";
import { PROGRAMME_BY_ID, skillName } from "@/data/institution";
import { SAMPLE_TRANSCRIPT } from "@/data/passport";

/**
 * Employer-facing skills record. The transcript column shows what a CV normally
 * gives; the record column shows what the person has actually done and who checked it.
 */
export function CandidateRecord({ studentId, compareTranscript = true }: { studentId: string; compareTranscript?: boolean }) {
  const { student, projects, records } = useStudent(studentId);
  const groups = [
    { status: "verified" as const, title: "Verified skills", icon: BadgeCheck },
    { status: "evidence" as const, title: "Skills supported by evidence", icon: FileText },
    { status: "self" as const, title: "Self-reported skills", icon: MessageSquare },
  ];
  const transcript = SAMPLE_TRANSCRIPT[studentId] ?? [];

  return (
    <div className="grid gap-5">
      <Section>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={student.name} size={56} />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-white">{student.name}</p>
            <p className="text-sm text-muted-foreground">{PROGRAMME_BY_ID[student.programmeId]?.name} · {student.year}</p>
            <p className="mt-1 text-sm text-white/85">{student.headline}</p>
          </div>
          <SampleBadge>SAMPLE PERSON</SampleBadge>
        </div>
      </Section>

      <div className={compareTranscript ? "grid gap-5 xl:grid-cols-[18rem_1fr]" : "grid gap-5"}>
        {compareTranscript && (
          <Section title="What a transcript shows" description="Course names and grades. It does not say what the person did or who saw it.">
            <ul className="grid gap-2">
              {transcript.map((t) => (
                <li key={t.code} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
                  <span className="min-w-0"><span className="block truncate text-white/90">{t.course}</span><span className="font-mono text-[11px] text-muted-foreground">{t.code}</span></span>
                  <span className="font-mono text-white">{t.grade}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-muted-foreground">Sample transcript extract.</p>
          </Section>
        )}
        <Section title="What the skills record shows" description="Skills grouped by how strongly they are supported.">
          <div className="grid gap-4">
            {groups.map((g) => {
              const list = records.filter((r) => r.status === g.status);
              return (
                <div key={g.status}>
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white"><g.icon className="size-4 text-brand-soft" />{g.title} <span className="font-mono text-xs text-muted-foreground">{list.length}</span></p>
                  {list.length === 0 ? (
                    <p className="text-xs text-muted-foreground">None yet.</p>
                  ) : (
                    <ul className="flex flex-wrap gap-2">
                      {list.map((r) => (
                        <li key={r.skillId} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-2.5 py-1.5 text-xs">
                          <span className="text-white">{skillName(r.skillId)}</span>
                          <EvidenceChip status={r.status} />
                          {r.verifiedBy.length > 0 && <span className="text-muted-foreground">by {r.verifiedBy[0]}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <Section title="Project evidence" description={`${projects.length} project${projects.length === 1 ? "" : "s"}`}>
        <div className="grid gap-3 lg:grid-cols-2">
          {projects.map((p) => <ProjectRecord key={p.id} p={p} />)}
          {projects.length === 0 && <p className="text-sm text-muted-foreground">No projects recorded.</p>}
        </div>
      </Section>
    </div>
  );
}
