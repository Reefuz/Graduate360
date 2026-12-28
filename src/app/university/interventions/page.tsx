"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Download, CheckCircle2, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Field, Modal, Section, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { InterventionForm } from "@/components/university/intervention-form";
import { useAppStore } from "@/lib/store";
import { ALERT_BY_ID } from "@/lib/metrics";
import { downloadCSV } from "@/lib/csv";

export default function InterventionsPage() {
  const interventions = useAppStore((s) => s.interventions);
  const complete = useAppStore((s) => s.completeIntervention);
  const [creating, setCreating] = useState(false);
  const [finishing, setFinishing] = useState<{ id: string; actual: string; note: string } | null>(null);

  return (
    <>
      <PageHeader
        eyebrow="Training and intervention tracking"
        title="Interventions"
        description="Every intervention, whether started from a CEO risk alert or a programme skills gap, with its measure, owner and result."
        actions={
          <>
            <Button variant="outline" disabled={interventions.length === 0} onClick={() => { downloadCSV("lebih-cukup-interventions.csv", interventions.map((i) => ({ intervention: i.title, department: i.department, source: i.source, related_risk: i.alertId ? ALERT_BY_ID[i.alertId]?.title ?? "" : "", measure: i.measure, baseline: i.baseline, target: i.target, start: i.startDate, review: i.reviewDate, status: i.status, measured_result: i.actual ?? "" }))); toast.success("Interventions exported"); }}>
              <Download className="size-4" />Export CSV
            </Button>
            <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setCreating(true)}><Plus className="size-4" />New intervention</Button>
          </>
        }
      />
      {interventions.length === 0 ? (
        <EmptyState icon={Wrench} title="No interventions yet" body="Create one here or from a skills gap or risk alert." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {interventions.map((i) => (
            <Section key={i.id}>
              <div className="flex flex-wrap items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{i.title}</p>
                  <p className="text-xs text-muted-foreground">{i.department} · started from {i.source === "ceo" ? "a CEO risk alert" : "Programme Intelligence"}</p>
                  {i.alertId && <p className="text-xs text-muted-foreground">Risk: {ALERT_BY_ID[i.alertId]?.title}</p>}
                </div>
                <StatusBadge status={i.status} label={i.status === "completed" ? "Completed" : "In progress"} />
                {i.sample && <SampleBadge />}
              </div>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div><dt className="text-muted-foreground">Measure</dt><dd className="text-white/90">{i.measure}</dd></div>
                <div><dt className="text-muted-foreground">Baseline → target</dt><dd className="text-white/90">{i.baseline} → {i.target}</dd></div>
                <div><dt className="text-muted-foreground">Dates</dt><dd className="text-white/90">{i.startDate} to {i.reviewDate}</dd></div>
                <div><dt className="text-muted-foreground">Result</dt><dd className={i.actual ? "text-positive" : "text-muted-foreground"}>{i.actual ?? "Not measured yet"}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-white/8 pt-3">
                <Link href="/lab/experiments" className="text-xs font-medium text-brand-soft hover:underline">View linked experiment</Link>
                {i.status !== "completed" && <Button size="sm" variant="outline" onClick={() => setFinishing({ id: i.id, actual: "", note: "" })}><CheckCircle2 className="size-3.5" />Record result</Button>}
              </div>
            </Section>
          ))}
        </div>
      )}
      <PrototypeNotice className="mt-5">Record only what you actually measured. Interventions marked SAMPLE DATA are demonstration examples.</PrototypeNotice>
      {creating && <InterventionForm preset={null} open onOpenChange={setCreating} />}
      <Modal open={!!finishing} onOpenChange={(o) => !o && setFinishing(null)} title="Record the measured result">
        {finishing && (
          <div className="grid gap-3">
            <Field label="Measured result" htmlFor="fin-a"><TextInput id="fin-a" value={finishing.actual} onChange={(e) => setFinishing({ ...finishing, actual: e.target.value })} /></Field>
            <Field label="What did we learn?" htmlFor="fin-n"><TextArea id="fin-n" value={finishing.note} onChange={(e) => setFinishing({ ...finishing, note: e.target.value })} /></Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setFinishing(null)}>Cancel</Button>
              <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => { if (finishing.actual.trim().length < 2) return toast.error("Record the measured result."); complete(finishing.id, finishing.actual.trim(), finishing.note.trim()); setFinishing(null); toast.success("Result recorded"); }}>Save result</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
