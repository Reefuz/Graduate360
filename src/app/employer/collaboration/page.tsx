"use client";

import { useState } from "react";
import { Handshake, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Field, Modal, Section, Select, StatusBadge, TextInput } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { useAppStore, CURRENT_EMPLOYER_ID } from "@/lib/store";
import { PROGRAMMES, PROGRAMME_BY_ID } from "@/data/institution";
import { skillsGap } from "@/lib/metrics";

export default function EmployerCollaborationPage() {
  const { collaborations, requirements } = useAppStore((s) => s);
  const save = useAppStore((s) => s.saveCollaboration);
  const notify = useAppStore((s) => s.notify);
  const [draft, setDraft] = useState<{ programmeId: string; activity: string } | null>(null);
  const mine = collaborations.filter((c) => c.employerId === CURRENT_EMPLOYER_ID);
  const myProgrammes = [...new Set(requirements.filter((r) => r.employerId === CURRENT_EMPLOYER_ID).flatMap((r) => r.programmeIds))];
  const opportunities = myProgrammes.map((pid) => ({ pid, gaps: skillsGap(pid, 2025, requirements.filter((r) => r.employerId === CURRENT_EMPLOYER_ID)).filter((g) => g.proficiency !== null && g.gap >= 0.8) }));

  return (
    <>
      <PageHeader
        eyebrow="Employer collaboration"
        title="Work with programmes on the skills you need"
        description="Suggestions come from the gap between your requirements and graduates' self-reported proficiency."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setDraft({ programmeId: myProgrammes[0] ?? PROGRAMMES[0].id, activity: "" })}><Plus className="size-4" />Propose a collaboration</Button>}
      />
      <Section title="Collaboration opportunities" action={<SampleBadge />} className="mb-5">
        <div className="grid gap-4 md:grid-cols-2">
          {opportunities.map(({ pid, gaps }) => (
            <div key={pid} className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <p className="font-semibold text-white">{PROGRAMME_BY_ID[pid]?.name}</p>
              {gaps.length === 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">No large gap against your requirements.</p>
              ) : (
                <ul className="mt-2 grid gap-1 text-xs text-muted-foreground">
                  {gaps.slice(0, 3).map((g) => <li key={g.skillId}>• {g.name}: graduates average {g.proficiency?.toFixed(1)} against your level {g.demandLevel.toFixed(0)}</li>)}
                </ul>
              )}
              <Button size="sm" variant="outline" className="mt-3" onClick={() => setDraft({ programmeId: pid, activity: gaps[0] ? `Live brief on ${gaps[0].name.toLowerCase()} for final-year students` : "" })}>
                <Handshake className="size-3.5" />Propose
              </Button>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Your collaboration records">
        <ul className="divide-y divide-white/8">
          {mine.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white">{c.activity}</p>
                <p className="text-xs text-muted-foreground">{PROGRAMME_BY_ID[c.programmeId]?.name} · {c.date}</p>
              </div>
              <StatusBadge status={c.status} />
            </li>
          ))}
        </ul>
      </Section>
      <PrototypeNotice className="mt-5" />
      <Modal open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title="Propose a collaboration" description="The university sees the proposal in Feedback and collaboration.">
        {draft && (
          <div className="grid gap-3">
            <Field label="Programme" htmlFor="co-p">
              <Select id="co-p" value={draft.programmeId} onChange={(e) => setDraft({ ...draft, programmeId: e.target.value })}>
                {PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Activity" htmlFor="co-a"><TextInput id="co-a" value={draft.activity} onChange={(e) => setDraft({ ...draft, activity: e.target.value })} placeholder="e.g. Guest brief, internship places, project co-supervision" /></Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button
                className="bg-brand text-white hover:bg-brand/90"
                onClick={() => {
                  if (draft.activity.trim().length < 6) return toast.error("Describe the activity.");
                  save({ employerId: CURRENT_EMPLOYER_ID, programmeId: draft.programmeId, activity: draft.activity.trim(), date: new Date().toISOString().slice(0, 10), status: "proposed" });
                  notify("university", "Collaboration proposed", `Nusa Digital Agency (sample) proposed: ${draft.activity.trim()}.`, "/university/feedback");
                  toast.success("Collaboration proposed");
                  setDraft(null);
                }}
              >
                Send proposal
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
