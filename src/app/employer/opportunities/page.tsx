"use client";

import { useState } from "react";
import { Plus, Trash2, Lock, Unlock, CalendarDays, MapPin, Users, Clock, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Field, LevelSelect, Modal, Pill, Section, Segmented, Select, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { useEmployerData } from "@/hooks/use-employer";
import { useAppStore } from "@/lib/store";
import { SKILLS, skillName } from "@/data/catalogue";
import { formatRM } from "@/lib/format";
import { LOCATIONS, OPPORTUNITY_LABEL, type Level, type Location, type OpportunityType, type Requirement } from "@/types";

const TYPES = Object.keys(OPPORTUNITY_LABEL) as OpportunityType[];
const inMonths = (n: number) => { const d = new Date(); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };

export default function EmployerOpportunitiesPage() {
  const { myOpps, opportunityApplications } = useEmployerData();
  const graduates = useAppStore((s) => s.graduates);
  const save = useAppStore((s) => s.saveOpportunity);
  const setStatus = useAppStore((s) => s.setOpportunityStatus);
  const del = useAppStore((s) => s.deleteOpportunity);
  const [filter, setFilter] = useState<"all" | OpportunityType>("all");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ type: "internship" as OpportunityType, title: "", description: "", location: "Kuala Lumpur" as Location, durationMonths: "6", positions: "5", deadline: inMonths(2), allowanceRM: "1200", requirements: [] as Requirement[] });
  const [addSkill, setAddSkill] = useState("");

  const list = myOpps.filter((o) => filter === "all" || o.type === filter);

  const submit = () => {
    const dur = Number(f.durationMonths), pos = Number(f.positions), allow = Number(f.allowanceRM);
    if (f.title.trim().length < 4) return toast.error("Enter an opportunity title.");
    if (f.description.trim().length < 15) return toast.error("Describe the opportunity in at least 15 characters.");
    if (!Number.isInteger(dur) || dur < 1 || dur > 36) return toast.error("Duration must be 1 to 36 months.");
    if (!Number.isInteger(pos) || pos < 1 || pos > 500) return toast.error("Positions must be 1 to 500.");
    if (!Number.isFinite(allow) || allow < 0) return toast.error("Allowance cannot be negative.");
    if (f.deadline < new Date().toISOString().slice(0, 10)) return toast.error("Deadline must be in the future.");
    if (f.requirements.length === 0) return toast.error("Add at least one required competency.");
    save({ type: f.type, title: f.title.trim(), description: f.description.trim(), location: f.location, durationMonths: dur, positions: pos, deadline: f.deadline, allowanceRM: allow, requirements: f.requirements, status: "open" });
    toast.success("Opportunity published", { description: "Graduates and universities can now see it." });
    setOpen(false);
    setF({ ...f, title: "", description: "", requirements: [] });
  };

  return (
    <>
      <PageHeader
        eyebrow="Industry training opportunities"
        title="Opportunities"
        description="Publish internships, graduate trainee programmes, industrial training, industry projects and training sessions."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setOpen(true)}><Plus className="size-4" />Publish opportunity</Button>}
      />
      <Segmented
        className="mb-4"
        value={filter}
        onChange={setFilter}
        options={[{ value: "all" as const, label: "All", count: myOpps.length }, ...TYPES.map((t) => ({ value: t, label: OPPORTUNITY_LABEL[t].replace(" programme", ""), count: myOpps.filter((o) => o.type === t).length }))]}
      />
      {list.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Nothing published in this category" action={<Button variant="outline" onClick={() => setOpen(true)}>Publish opportunity</Button>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((o) => {
            const apps = opportunityApplications.filter((a) => a.opportunityId === o.id);
            return (
              <Section key={o.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Pill tone="sand">{OPPORTUNITY_LABEL[o.type]}</Pill>
                    <p className="mt-2 text-base font-semibold text-white">{o.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{o.description}</p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="size-3.5" />{o.location}</span>
                  <span className="flex items-center gap-1"><Clock className="size-3.5" />{o.durationMonths} months</span>
                  <span className="flex items-center gap-1"><Users className="size-3.5" />{o.positions} positions</span>
                  <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />Deadline {new Date(o.deadline).toLocaleDateString("en-MY")}</span>
                  <span>{o.allowanceRM ? `${formatRM(o.allowanceRM)} / month` : "Unpaid"}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">{o.requirements.map((r) => <Pill key={r.skillId}>{skillName(r.skillId)} {r.level}</Pill>)}</div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
                  <p className="text-xs text-muted-foreground">
                    {apps.length} applicant{apps.length === 1 ? "" : "s"}
                    {apps.length > 0 && `: ${apps.slice(0, 3).map((a) => graduates.find((g) => g.id === a.graduateId)?.name).join(", ")}${apps.length > 3 ? "…" : ""}`}
                  </p>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { setStatus(o.id, o.status === "open" ? "closed" : "open"); toast(o.status === "open" ? "Applications closed" : "Applications reopened"); }}>
                      {o.status === "open" ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}{o.status === "open" ? "Close" : "Reopen"}
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${o.title}`} onClick={() => { del(o.id); toast(`${o.title} deleted`); }}><Trash2 className="size-3.5" /></Button>
                  </div>
                </div>
              </Section>
            );
          })}
        </div>
      )}

      <Modal open={open} onOpenChange={setOpen} title="Publish an opportunity" wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type" htmlFor="ot"><Select id="ot" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as OpportunityType })}>{TYPES.map((t) => <option key={t} value={t} className="bg-ink-800">{OPPORTUNITY_LABEL[t]}</option>)}</Select></Field>
          <Field label="Title" htmlFor="oti"><TextInput id="oti" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Cloud Engineering Internship" /></Field>
          <Field label="Description" htmlFor="od" className="sm:col-span-2"><TextArea id="od" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={500} /></Field>
          <Field label="Location" htmlFor="ol"><Select id="ol" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value as Location })}>{LOCATIONS.map((l) => <option key={l} className="bg-ink-800">{l}</option>)}</Select></Field>
          <Field label="Application deadline" htmlFor="odl"><TextInput id="odl" type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></Field>
          <Field label="Duration (months)" htmlFor="odu"><TextInput id="odu" inputMode="numeric" value={f.durationMonths} onChange={(e) => setF({ ...f, durationMonths: e.target.value })} /></Field>
          <Field label="Available positions" htmlFor="op"><TextInput id="op" inputMode="numeric" value={f.positions} onChange={(e) => setF({ ...f, positions: e.target.value })} /></Field>
          <Field label="Monthly allowance (RM, 0 if unpaid)" htmlFor="oa"><TextInput id="oa" inputMode="numeric" value={f.allowanceRM} onChange={(e) => setF({ ...f, allowanceRM: e.target.value })} /></Field>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-white/85">Required competencies</p>
          <ul className="grid gap-2">
            {f.requirements.map((r) => (
              <li key={r.skillId} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2">
                <span className="flex-1 text-sm text-white">{skillName(r.skillId)}</span>
                <LevelSelect ariaLabel={`${skillName(r.skillId)} level`} value={r.level} onChange={(l: Level) => setF({ ...f, requirements: f.requirements.map((x) => (x.skillId === r.skillId ? { ...x, level: l } : x)) })} />
                <Button variant="ghost" size="icon-sm" aria-label="Remove" onClick={() => setF({ ...f, requirements: f.requirements.filter((x) => x.skillId !== r.skillId) })}><Trash2 className="size-3.5" /></Button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Select aria-label="Add competency" value={addSkill} onChange={(e) => setAddSkill(e.target.value)}>
              <option value="" className="bg-ink-800">Add a competency</option>
              {SKILLS.filter((s) => !f.requirements.some((r) => r.skillId === s.id)).map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name}</option>)}
            </Select>
            <Button variant="outline" disabled={!addSkill} onClick={() => { setF({ ...f, requirements: [...f.requirements, { skillId: addSkill, level: 2, importance: "required" }] }); setAddSkill(""); }}><Plus className="size-4" />Add</Button>
          </div>
        </div>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button className="bg-brand text-white hover:bg-brand/90" onClick={submit}>Publish</Button></div>
      </Modal>
    </>
  );
}
