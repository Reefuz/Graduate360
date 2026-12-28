"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Field, LevelSelect, Modal, Section, Select, TextInput } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { useAppStore, CURRENT_EMPLOYER_ID } from "@/lib/store";
import { EMPLOYER_BY_ID, PROGRAMMES, PROGRAMME_BY_ID, SKILLS, skillName } from "@/data/institution";
import type { IndustryRequirement, Level } from "@/types";
import { cn } from "@/lib/utils";

interface Draft { id?: string; skillId: string; level: Level; programmeIds: string[]; note: string }

export default function RequirementsPage() {
  const requirements = useAppStore((s) => s.requirements);
  const save = useAppStore((s) => s.saveRequirement);
  const remove = useAppStore((s) => s.removeRequirement);
  const [draft, setDraft] = useState<Draft | null>(null);
  const mine = requirements.filter((r) => r.employerId === CURRENT_EMPLOYER_ID);
  const others = requirements.filter((r) => r.employerId !== CURRENT_EMPLOYER_ID);

  const open = (r?: IndustryRequirement) => setDraft(r ? { id: r.id, skillId: r.skillId, level: r.level, programmeIds: [...r.programmeIds], note: r.note } : { skillId: "", level: 3, programmeIds: [], note: "" });

  return (
    <>
      <PageHeader
        eyebrow="Industry-required skills"
        title="Competencies you need from graduates"
        description="Tell the university which competencies are hard to find and at what level. Changes update Programme Intelligence and the CEO skills gap immediately."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => open()}><Plus className="size-4" />Add a missing competency</Button>}
      />
      <Section title={`${EMPLOYER_BY_ID[CURRENT_EMPLOYER_ID].name}: your requirements`} action={<SampleBadge />} className="mb-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-white/8"><th className="py-2.5 pr-3 font-medium">Competency</th><th className="px-3 py-2.5 font-medium">Required level</th><th className="px-3 py-2.5 font-medium">Relevant programmes</th><th className="px-3 py-2.5 font-medium">Note</th><th className="py-2.5 pl-3 text-right font-medium">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {mine.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3 text-white">{skillName(r.skillId)}</td>
                  <td className="px-3 py-2.5 font-mono text-white/90">{r.level}</td>
                  <td className="px-3 py-2.5 text-xs text-white/85">{r.programmeIds.map((p) => PROGRAMME_BY_ID[p]?.short).join(", ")}</td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.note || "–"}</td>
                  <td className="py-2.5 pl-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${skillName(r.skillId)}`} onClick={() => open(r)}><Pencil className="size-3.5" /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${skillName(r.skillId)}`} onClick={() => { remove(r.id); toast(`${skillName(r.skillId)} removed from your requirements`); }}><Trash2 className="size-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Requirements from other sample employers" description="Read-only. Shown so you can see overall demand." action={<SampleBadge />}>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {others.map((r) => (
            <li key={r.id} className="rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs">
              <span className="text-white">{skillName(r.skillId)}</span> · level <span className="font-mono text-white">{r.level}</span>
              <span className="block text-muted-foreground">{EMPLOYER_BY_ID[r.employerId]?.name}</span>
            </li>
          ))}
        </ul>
      </Section>
      <PrototypeNotice className="mt-5">Sample employers are fictional and are not actual partners of any institution.</PrototypeNotice>

      <Modal open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title={draft?.id ? "Edit requirement" : "Add a missing competency"} description="This becomes employer demand in the university skills gap analysis.">
        {draft && (
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Field label="Competency" htmlFor="rq-s">
                <Select id="rq-s" value={draft.skillId} onChange={(e) => setDraft({ ...draft, skillId: e.target.value })}>
                  <option value="" className="bg-ink-800">Choose a competency</option>
                  {SKILLS.map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name}</option>)}
                </Select>
              </Field>
              <Field label="Required level"><LevelSelect ariaLabel="Required level" value={draft.level} onChange={(l) => setDraft({ ...draft, level: l })} /></Field>
            </div>
            <Field label="Relevant programmes">
              <div className="flex flex-wrap gap-1.5">
                {PROGRAMMES.map((p) => {
                  const on = draft.programmeIds.includes(p.id);
                  return (
                    <button key={p.id} type="button" aria-pressed={on} onClick={() => setDraft({ ...draft, programmeIds: on ? draft.programmeIds.filter((x) => x !== p.id) : [...draft.programmeIds, p.id] })}
                      className={cn("rounded-full border px-2.5 py-1 text-xs", on ? "border-brand-soft/50 bg-brand/20 text-white" : "border-white/12 text-muted-foreground hover:text-white")}>{p.short}</button>
                  );
                })}
              </div>
            </Field>
            <Field label="Why candidates fall short (optional)" htmlFor="rq-n"><TextInput id="rq-n" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button
                className="bg-brand text-white hover:bg-brand/90"
                onClick={() => {
                  if (!draft.skillId) return toast.error("Choose a competency.");
                  if (draft.programmeIds.length === 0) return toast.error("Choose at least one programme.");
                  save({ id: draft.id, skillId: draft.skillId, level: draft.level, programmeIds: draft.programmeIds, note: draft.note.trim() });
                  toast.success("Requirement saved", { description: "University skills gap intelligence now reflects this demand." });
                  setDraft(null);
                }}
              >
                Save
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
