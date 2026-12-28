"use client";

import { useState } from "react";
import { Plus, Trash2, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Field, LevelSelect, Meter, Modal, Pill, Section, Select, StatCard, TextArea, TextInput } from "@/components/dashboard/kit";
import { useUniversityData } from "@/hooks/use-university";
import { useAppStore } from "@/lib/store";
import { SKILLS, skillName } from "@/data/catalogue";
import { formatRM } from "@/lib/format";
import { LEVEL_LABEL, type Level, type Programme } from "@/types";

export default function UniversityTrainingPage() {
  const { university, graduates, programmes, enrolments, gaps } = useUniversityData();
  const save = useAppStore((s) => s.saveProgramme);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", description: "", durationWeeks: "4", hours: "16", costRM: "0", mode: "Online" as Programme["mode"], skills: [] as { skillId: string; level: Level }[] });
  const [add, setAdd] = useState("");
  const mine = programmes.filter((p) => p.providerId === university.id);
  const gradIds = new Set(graduates.map((g) => g.id));
  const suggestions = [...gaps].filter((g) => g.demand !== "Low").sort((a, b) => b.gap - a.gap).slice(0, 3);

  const submit = () => {
    const w = Number(f.durationWeeks), h = Number(f.hours), c = Number(f.costRM);
    if (f.title.trim().length < 4) return toast.error("Enter a programme title.");
    if (f.description.trim().length < 15) return toast.error("Describe the programme in at least 15 characters.");
    if (!Number.isInteger(w) || w < 1 || w > 52) return toast.error("Duration must be 1 to 52 weeks.");
    if (!Number.isInteger(h) || h < 1 || h > 500) return toast.error("Hours must be 1 to 500.");
    if (!Number.isFinite(c) || c < 0) return toast.error("Cost cannot be negative.");
    if (f.skills.length === 0) return toast.error("Add at least one skill the programme teaches.");
    save({ title: f.title.trim(), description: f.description.trim(), durationWeeks: w, hours: h, costRM: c, mode: f.mode, skills: f.skills });
    toast.success("Programme published", { description: "It now appears in graduates' learning recommendations." });
    setOpen(false);
    setF({ ...f, title: "", description: "", skills: [] });
  };

  return (
    <>
      <PageHeader
        eyebrow="Training programmes"
        title="Publish and monitor training"
        description="Programmes you publish appear in graduates' learning recommendations wherever they close a skill gap."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setOpen(true)}><Plus className="size-4" />Publish programme</Button>}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Your programmes" value={mine.length} />
        <StatCard label="Total enrolments" value={enrolments.filter((e) => mine.some((p) => p.id === e.programmeId)).length} tone="sand" />
        <StatCard label="Completions" value={enrolments.filter((e) => e.status === "completed" && mine.some((p) => p.id === e.programmeId)).length} tone="positive" />
      </div>

      <Section className="mb-5" title="Suggested topics" description="Skills with the largest gap between industry demand and your graduates.">
        <div className="flex flex-wrap gap-2">
          {suggestions.map((g) => (
            <button
              key={g.skillId}
              type="button"
              onClick={() => { setF((x) => ({ ...x, title: `${g.name} for Industry`, skills: [{ skillId: g.skillId, level: Math.min(5, Math.round(g.avgRequired) + 0) as Level }] })); setOpen(true); }}
              className="rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-left text-sm hover:border-white/25"
            >
              <span className="block text-white">{g.name}</span>
              <span className="text-xs text-muted-foreground">{Math.round(g.meetingPct)}% ready · {g.postings} postings · create programme</span>
            </button>
          ))}
        </div>
      </Section>

      {mine.length === 0 ? (
        <EmptyState icon={BookOpen} title="No programmes yet" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {mine.map((p) => {
            const en = enrolments.filter((e) => e.programmeId === p.id);
            const ours = en.filter((e) => gradIds.has(e.graduateId));
            const done = en.filter((e) => e.status === "completed").length;
            const avg = en.length ? en.reduce((a, e) => a + e.progress, 0) / en.length : 0;
            return (
              <Section key={p.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-white">{p.title}</p>
                    <p className="text-sm text-muted-foreground">{p.description}</p>
                  </div>
                  <Pill tone={p.visible ? "positive" : "neutral"}>{p.visible ? "Published" : "Hidden by admin"}</Pill>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{p.durationWeeks} weeks · {p.hours} hours · {p.mode} · {p.costRM ? formatRM(p.costRM) : "Free"}</p>
                <div className="mt-2 flex flex-wrap gap-1">{p.skills.map((s) => <Pill key={s.skillId} tone="brand">{skillName(s.skillId)} → {LEVEL_LABEL[s.level]}</Pill>)}</div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs">
                  <div><p className="font-mono text-lg text-white">{en.length}</p><p className="text-muted-foreground">Enrolled</p></div>
                  <div><p className="font-mono text-lg text-white">{ours.length}</p><p className="text-muted-foreground">Your graduates</p></div>
                  <div><p className="font-mono text-lg text-white">{done}</p><p className="text-muted-foreground">Completed</p></div>
                </div>
                <p className="mb-1 mt-3 flex justify-between text-xs text-muted-foreground">Average progress <span className="font-mono text-white">{Math.round(avg)}%</span></p>
                <Meter value={avg} tone="positive" />
              </Section>
            );
          })}
        </div>
      )}

      <Modal open={open} onOpenChange={setOpen} title="Publish a training programme" wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title" htmlFor="pt" className="sm:col-span-2"><TextInput id="pt" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Description" htmlFor="pd" className="sm:col-span-2"><TextArea id="pd" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={400} /></Field>
          <Field label="Duration (weeks)" htmlFor="pw"><TextInput id="pw" inputMode="numeric" value={f.durationWeeks} onChange={(e) => setF({ ...f, durationWeeks: e.target.value })} /></Field>
          <Field label="Total hours" htmlFor="ph"><TextInput id="ph" inputMode="numeric" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
          <Field label="Cost (RM, 0 for free)" htmlFor="pc"><TextInput id="pc" inputMode="numeric" value={f.costRM} onChange={(e) => setF({ ...f, costRM: e.target.value })} /></Field>
          <Field label="Mode" htmlFor="pm"><Select id="pm" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as Programme["mode"] })}>{["Online", "In person", "Hybrid"].map((m) => <option key={m} className="bg-ink-800">{m}</option>)}</Select></Field>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-white/85">Skills taught and level reached</p>
          <ul className="grid gap-2">
            {f.skills.map((s) => (
              <li key={s.skillId} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2">
                <span className="flex-1 text-sm text-white">{skillName(s.skillId)}</span>
                <LevelSelect ariaLabel={`${skillName(s.skillId)} level taught`} value={s.level} onChange={(l) => setF({ ...f, skills: f.skills.map((x) => (x.skillId === s.skillId ? { ...x, level: l } : x)) })} />
                <Button variant="ghost" size="icon-sm" aria-label="Remove" onClick={() => setF({ ...f, skills: f.skills.filter((x) => x.skillId !== s.skillId) })}><Trash2 className="size-3.5" /></Button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Select aria-label="Add skill" value={add} onChange={(e) => setAdd(e.target.value)}>
              <option value="" className="bg-ink-800">Add a skill</option>
              {SKILLS.filter((s) => !f.skills.some((x) => x.skillId === s.id)).map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name}</option>)}
            </Select>
            <Button variant="outline" disabled={!add} onClick={() => { setF({ ...f, skills: [...f.skills, { skillId: add, level: 3 }] }); setAdd(""); }}><Plus className="size-4" />Add</Button>
          </div>
        </div>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button className="bg-brand text-white hover:bg-brand/90" onClick={submit}>Publish</Button></div>
      </Modal>
    </>
  );
}
