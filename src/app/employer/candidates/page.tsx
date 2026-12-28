"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar, EmptyState, Pill } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CandidateRecord } from "@/components/passport/candidate-record";
import { useAppStore } from "@/lib/store";
import { skillRecords } from "@/lib/passport";
import { PROGRAMME_BY_ID } from "@/data/institution";
import { cn } from "@/lib/utils";

export default function CandidatesPage() {
  const { students, projects } = useAppStore((s) => s);
  const shared = students.filter((s) => s.shareWithEmployers);
  const [selected, setSelected] = useState<string | null>(shared[0]?.id ?? null);

  // A shared profile link opens /employer/candidates#<studentId>.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id && students.some((s) => s.id === id && s.shareWithEmployers)) setSelected(id);
  }, [students]);

  const current = shared.find((s) => s.id === selected) ? selected : shared[0]?.id ?? null;

  return (
    <>
      <PageHeader eyebrow="Candidate skills records" title="Transcript versus verified skills record" description="Records shared by students. Skills are grouped as verified, supported by evidence, or self-reported, so you can see how much to trust each claim." />
      {shared.length === 0 ? (
        <EmptyState icon={Users} title="No students are sharing their record" />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[17rem_1fr]">
          <ul className="grid content-start gap-2">
            {shared.map((s) => {
              const r = skillRecords(s, projects);
              const v = r.filter((x) => x.status === "verified").length;
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => setSelected(s.id)} aria-pressed={current === s.id}
                    className={cn("glass flex w-full items-center gap-3 rounded-2xl p-3 text-left", current === s.id && "border-brand-soft/50")}>
                    <Avatar name={s.name} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">{s.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{PROGRAMME_BY_ID[s.programmeId]?.short}</span>
                    </span>
                    <Pill tone={v ? "positive" : "neutral"}>{v} verified</Pill>
                  </button>
                </li>
              );
            })}
          </ul>
          {current && <CandidateRecord studentId={current} />}
        </div>
      )}
      <PrototypeNotice className="mt-5">Candidates, transcripts and seeded verifications are fictional sample records.</PrototypeNotice>
    </>
  );
}
