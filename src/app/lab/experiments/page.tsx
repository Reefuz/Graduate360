"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Beaker } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Field, Modal, Pill, Section, Segmented, Select, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { PrototypeNotice, ProvenanceBadge, SampleBadge } from "@/components/dashboard/prototype-notice";
import { useAppStore } from "@/lib/store";
import { ALERTS } from "@/lib/metrics";
import { DEPARTMENTS } from "@/data/institution";
import type { Experiment } from "@/types";

type Draft = Omit<Experiment, "id" | "createdAt" | "source"> & { id?: string };
const blank = (): Draft => ({ title: "", hypothesis: "", risk: ALERTS[0]?.title ?? "", targetGroup: "", intervention: "", owner: DEPARTMENTS[4], baseline: "", target: "", startDate: new Date().toISOString().slice(0, 10), endDate: "", actualOutcome: "", evidence: "", learning: "", status: "planned" });
const SOURCE_LABEL = { lab: "Living Lab team", ceo: "CEO risk alert", university: "Programme Intelligence" } as const;

export default function ExperimentsPage() {
  const experiments = useAppStore((s) => s.experiments);
  const save = useAppStore((s) => s.saveExperiment);
  const del = useAppStore((s) => s.deleteExperiment);
  const [tab, setTab] = useState<"all" | Experiment["status"]>("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const list = experiments.filter((e) => tab === "all" || e.status === tab);
  const count = (s: Experiment["status"]) => experiments.filter((e) => e.status === s).length;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  const submit = () => {
    if (!draft) return;
    if (draft.title.trim().length < 4 || draft.hypothesis.trim().length < 15) return toast.error("Give the experiment a title and a hypothesis (If…, then…).");
    if (!draft.baseline.trim() || !draft.target.trim()) return toast.error("Add a baseline and a target measurement.");
    if (!draft.endDate || draft.endDate <= draft.startDate) return toast.error("The end date must be after the start date.");
    const days = (new Date(draft.endDate).getTime() - new Date(draft.startDate).getTime()) / 86_400_000;
    if (days > 140) return toast.error("Keep it within one semester (about 20 weeks).");
    if (draft.status === "completed" && draft.actualOutcome.trim().length < 2) return toast.error("Record the actual outcome before marking it completed.");
    save({ ...draft, title: draft.title.trim() });
    toast.success(draft.id ? "Experiment updated" : "Experiment created");
    setDraft(null);
  };

  return (
    <>
      <PageHeader
        eyebrow="Living Lab · Experiment tracker"
        title="Experiments"
        description="Test one change at a time and measure it within one semester. Interventions recorded on the CEO dashboard or in Programme Intelligence arrive here automatically."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setDraft(blank())}><Plus className="size-4" />New experiment</Button>}
      />
      <Segmented className="mb-4" value={tab} onChange={setTab} options={[{ value: "all", label: "All", count: experiments.length }, { value: "planned", label: "Planned", count: count("planned") }, { value: "running", label: "Running", count: count("running") }, { value: "completed", label: "Completed", count: count("completed") }]} />
      {list.length === 0 ? (
        <EmptyState icon={Beaker} title="No experiments here" action={<Button variant="outline" onClick={() => setDraft(blank())}>Create one</Button>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((e) => (
            <Section key={e.id}>
              <div className="flex flex-wrap items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{e.title}</p>
                  <p className="text-xs text-muted-foreground">From {SOURCE_LABEL[e.source]} · owner {e.owner}</p>
                </div>
                <StatusBadge status={e.status} />
                {e.sample ? <SampleBadge /> : <ProvenanceBadge kind="user" />}
              </div>
              <p className="mt-3 text-sm text-white/90"><span className="text-muted-foreground">Hypothesis: </span>{e.hypothesis}</p>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div><dt className="text-muted-foreground">Identified risk</dt><dd className="text-white/90">{e.risk}</dd></div>
                <div><dt className="text-muted-foreground">Target group</dt><dd className="text-white/90">{e.targetGroup || "–"}</dd></div>
                <div><dt className="text-muted-foreground">Intervention</dt><dd className="text-white/90">{e.intervention || "–"}</dd></div>
                <div><dt className="text-muted-foreground">Dates</dt><dd className="text-white/90">{e.startDate} to {e.endDate}</dd></div>
                <div><dt className="text-muted-foreground">Baseline → target</dt><dd className="text-white/90">{e.baseline} → {e.target}</dd></div>
                <div><dt className="text-muted-foreground">Actual outcome</dt><dd className={e.actualOutcome ? "text-positive" : "text-muted-foreground"}>{e.actualOutcome || "Not measured yet"}</dd></div>
                {e.evidence && <div className="sm:col-span-2"><dt className="text-muted-foreground">Evidence</dt><dd className="text-white/90">{e.evidence}</dd></div>}
                {e.learning && <div className="sm:col-span-2"><dt className="text-muted-foreground">Learning</dt><dd className="text-white/90">{e.learning}</dd></div>}
              </dl>
              <div className="mt-4 flex flex-wrap justify-end gap-1 border-t border-white/8 pt-3">
                {e.interventionId && <Pill tone="brand">Linked intervention</Pill>}
                <Button variant="ghost" size="sm" onClick={() => setDraft({ ...e })}><Pencil className="size-3.5" />Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => { del(e.id); toast("Experiment deleted"); }}><Trash2 className="size-3.5" />Delete</Button>
              </div>
            </Section>
          ))}
        </div>
      )}
      <PrototypeNotice className="mt-5">Do not promise higher pay or profit. Record only measures you can observe within one semester.</PrototypeNotice>

      <Modal open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title={draft?.id ? "Edit experiment" : "New experiment"} wide>
        {draft && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title" htmlFor="x-t" className="sm:col-span-2"><TextInput id="x-t" value={draft.title} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Hypothesis" htmlFor="x-h" className="sm:col-span-2"><TextArea id="x-h" value={draft.hypothesis} onChange={(e) => set("hypothesis", e.target.value)} placeholder="If we…, then… will change, because…" /></Field>
            <Field label="Identified risk" htmlFor="x-r">
              <Select id="x-r" value={draft.risk} onChange={(e) => set("risk", e.target.value)}>
                {ALERTS.map((a) => <option key={a.id} value={a.title} className="bg-ink-800">{a.title}</option>)}
                <option value="Programme skills gap" className="bg-ink-800">Programme skills gap</option>
                <option value="Trust in skills evidence" className="bg-ink-800">Trust in skills evidence</option>
                {!ALERTS.some((a) => a.title === draft.risk) && !["Programme skills gap", "Trust in skills evidence"].includes(draft.risk) && <option value={draft.risk} className="bg-ink-800">{draft.risk}</option>}
              </Select>
            </Field>
            <Field label="Target group" htmlFor="x-g"><TextInput id="x-g" value={draft.targetGroup} onChange={(e) => set("targetGroup", e.target.value)} /></Field>
            <Field label="Proposed intervention" htmlFor="x-i" className="sm:col-span-2"><TextInput id="x-i" value={draft.intervention} onChange={(e) => set("intervention", e.target.value)} /></Field>
            <Field label="Responsible person or department" htmlFor="x-o"><TextInput id="x-o" list="depts" value={draft.owner} onChange={(e) => set("owner", e.target.value)} /></Field>
            <datalist id="depts">{DEPARTMENTS.map((d) => <option key={d} value={d} />)}</datalist>
            <Field label="Status" htmlFor="x-s"><Select id="x-s" value={draft.status} onChange={(e) => set("status", e.target.value as Experiment["status"])}><option value="planned" className="bg-ink-800">Planned</option><option value="running" className="bg-ink-800">Running</option><option value="completed" className="bg-ink-800">Completed</option></Select></Field>
            <Field label="Baseline measurement" htmlFor="x-b"><TextInput id="x-b" value={draft.baseline} onChange={(e) => set("baseline", e.target.value)} /></Field>
            <Field label="Target measurement" htmlFor="x-tg"><TextInput id="x-tg" value={draft.target} onChange={(e) => set("target", e.target.value)} /></Field>
            <Field label="Start date" htmlFor="x-sd"><TextInput id="x-sd" type="date" value={draft.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
            <Field label="End date" htmlFor="x-ed" hint="Within one semester"><TextInput id="x-ed" type="date" value={draft.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
            <Field label="Actual outcome" htmlFor="x-a"><TextInput id="x-a" value={draft.actualOutcome} onChange={(e) => set("actualOutcome", e.target.value)} /></Field>
            <Field label="Evidence" htmlFor="x-ev"><TextInput id="x-ev" value={draft.evidence} onChange={(e) => set("evidence", e.target.value)} placeholder="Where the result is recorded" /></Field>
            <Field label="Learning" htmlFor="x-l" className="sm:col-span-2"><TextArea id="x-l" value={draft.learning} onChange={(e) => set("learning", e.target.value)} /></Field>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button className="bg-brand text-white hover:bg-brand/90" onClick={submit}>Save experiment</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
