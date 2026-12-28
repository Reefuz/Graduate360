"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Modal, Select, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { DEPARTMENTS } from "@/data/institution";

export interface InterventionPreset {
  title: string;
  department?: string;
  measure?: string;
  baseline?: string;
  targetGroup?: string;
  hypothesis?: string;
}

const inMonths = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
};

/** Creates a practical training intervention. It also appears in the Living Lab experiment tracker. */
export function InterventionForm({ preset, open, onOpenChange }: { preset: InterventionPreset | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useAppStore((s) => s.createIntervention);
  const [f, setF] = useState(() => ({
    title: preset?.title ?? "",
    department: preset?.department ?? DEPARTMENTS[0],
    measure: preset?.measure ?? "",
    baseline: preset?.baseline ?? "",
    target: "",
    targetGroup: preset?.targetGroup ?? "",
    hypothesis: preset?.hypothesis ?? "",
    startDate: new Date().toISOString().slice(0, 10),
    reviewDate: inMonths(4),
  }));

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Create a practical training intervention" description="Pick something you can measure within one semester. It is added to the experiment tracker automatically." wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Intervention" htmlFor="ui-t" className="sm:col-span-2"><TextInput id="ui-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Responsible department" htmlFor="ui-d"><Select id="ui-d" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })}>{DEPARTMENTS.map((d) => <option key={d} className="bg-ink-800">{d}</option>)}</Select></Field>
        <Field label="Target group" htmlFor="ui-g"><TextInput id="ui-g" value={f.targetGroup} onChange={(e) => setF({ ...f, targetGroup: e.target.value })} placeholder="e.g. Final-year Marketing students" /></Field>
        <Field label="What will be measured" htmlFor="ui-m" className="sm:col-span-2"><TextInput id="ui-m" value={f.measure} onChange={(e) => setF({ ...f, measure: e.target.value })} /></Field>
        <Field label="Hypothesis (optional)" htmlFor="ui-h" className="sm:col-span-2"><TextInput id="ui-h" value={f.hypothesis} onChange={(e) => setF({ ...f, hypothesis: e.target.value })} placeholder="If we…, then… because…" /></Field>
        <Field label="Baseline" htmlFor="ui-b"><TextInput id="ui-b" value={f.baseline} onChange={(e) => setF({ ...f, baseline: e.target.value })} /></Field>
        <Field label="Target" htmlFor="ui-tg"><TextInput id="ui-tg" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field>
        <Field label="Start date" htmlFor="ui-s"><TextInput id="ui-s" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
        <Field label="Review date" htmlFor="ui-r"><TextInput id="ui-r" type="date" value={f.reviewDate} onChange={(e) => setF({ ...f, reviewDate: e.target.value })} /></Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button
          className="bg-brand text-white hover:bg-brand/90"
          onClick={() => {
            if (f.title.trim().length < 5) return toast.error("Describe the intervention.");
            if (f.measure.trim().length < 5) return toast.error("State what will be measured.");
            if (!f.baseline.trim() || !f.target.trim()) return toast.error("Add a baseline and a target.");
            if (f.reviewDate <= f.startDate) return toast.error("The review date must be after the start date.");
            create({ ...f, title: f.title.trim(), measure: f.measure.trim(), hypothesis: f.hypothesis.trim() || undefined, targetGroup: f.targetGroup.trim() || undefined });
            toast.success("Intervention created", { description: "It now appears in the Living Lab experiment tracker and the CEO action centre." });
            onOpenChange(false);
          }}
        >
          Create intervention
        </Button>
      </div>
    </Modal>
  );
}
