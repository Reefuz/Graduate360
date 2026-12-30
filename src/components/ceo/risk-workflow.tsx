"use client";

import { useState } from "react";
import { Siren, UserCheck, Eye, Wrench, CheckCircle2, Info, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Field, Modal, Select, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { RiskLevel } from "@/components/ceo/ceo-parts";
import { useAppStore } from "@/lib/store";
import { DEPARTMENTS, YEARS } from "@/data/institution";
import { kpis, records, type DetectedAlert } from "@/lib/metrics";
import { ALERT_STATUS_LABEL, type AlertState, type Intervention } from "@/types";

export interface AlertItem {
  alert: DetectedAlert;
  state: AlertState;
  intervention?: Intervention;
}

const fmt = (d: string) => new Date(d).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
const inMonths = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
};

/** The four core fields of a hidden risk alert, used on the dashboard. */
export function AlertSummary({ item, onOpen, compact = false }: { item: AlertItem; onOpen: () => void; compact?: boolean }) {
  const { alert, state } = item;
  const fields = [
    ["What changed?", alert.whatChanged],
    ["Why it matters?", alert.whyMatters],
    ["Suggested action", alert.suggestedAction],
    ["Who decides?", alert.whoDecides],
  ];
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Siren className="size-4 text-danger" />
        <p className="min-w-0 flex-1 text-sm font-semibold text-white">{alert.title}</p>
        <RiskLevel level={alert.level} />
        <StatusBadge status={state.status} label={ALERT_STATUS_LABEL[state.status]} />
        <SampleBadge />
      </div>
      <dl className={compact ? "grid gap-2.5" : "grid gap-3 sm:grid-cols-2"}>
        {fields.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-white/4 p-3">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-white/90">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {state.owner ? <>Owner: <span className="text-white">{state.owner}</span></> : "No action owner yet"}
          {item.intervention && <> · Intervention: <span className="text-white">{item.intervention.title}</span></>}
        </p>
        <Button size="sm" variant="outline" onClick={onOpen}>
          <Eye className="size-3.5" /> View details and act
        </Button>
      </div>
    </div>
  );
}

/** Full alert workflow: details, owner, review, intervention, completion and outcome. */
export function AlertWorkflowModal({ item, open, onOpenChange }: { item: AlertItem | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const assign = useAppStore((s) => s.assignAlertOwner);
  const setStatus = useAppStore((s) => s.setAlertStatus);
  const record = useAppStore((s) => s.recordIntervention);
  const complete = useAppStore((s) => s.completeIntervention);
  const addNote = useAppStore((s) => s.addAlertNote);
  const [owner, setOwner] = useState("");
  const [form, setForm] = useState<null | { title: string; department: string; measure: string; baseline: string; target: string; startDate: string; reviewDate: string }>(null);
  const [done, setDone] = useState<null | { actual: string; note: string }>(null);
  const [note, setNote] = useState("");

  if (!item) return null;
  const { alert, state, intervention } = item;

  const startForm = () =>
    setForm({
      title: "Programme-level employer alignment and graduate skills review",
      department: state.owner ?? DEPARTMENTS[4],
      measure: "Degree-job alignment reported by the next graduate cohort",
      baseline: `${Math.round(kpis(records(alert.programmeId, YEARS[YEARS.length - 1])).matchRate)}% degree-job alignment (SAMPLE DATA)`,
      target: "",
      startDate: new Date().toISOString().slice(0, 10),
      reviewDate: inMonths(4),
    });

  return (
    <Modal open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) { setForm(null); setDone(null); } }} title={alert.title} description={`Detected ${fmt(alert.detectedAt)} · SAMPLE DATA`} wide>
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <RiskLevel level={alert.level} />
          <StatusBadge status={state.status} label={ALERT_STATUS_LABEL[state.status]} />
          <SampleBadge />
        </div>

        <AlertSummary item={item} onOpen={() => undefined} compact={false} />

        <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Evidence supporting the alert</p>
          <ul className="grid gap-1.5 text-sm text-white/85">
            {alert.evidence.map((e) => <li key={e}>• {e}</li>)}
          </ul>
          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Detection rule: {alert.rule} An alert identifies a pattern that needs investigation. It does not show what caused the change.
          </p>
        </div>

        {/* Step 1 and 2: owner and review */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-white"><UserCheck className="size-4 text-brand-soft" />Action owner</p>
            <p className="mb-2 text-xs text-muted-foreground">Current: {state.owner ?? "not assigned"}</p>
            <div className="flex gap-2">
              <Select aria-label="Assign owner" value={owner} onChange={(e) => setOwner(e.target.value)}>
                <option value="" className="bg-ink-800">Choose a department</option>
                {DEPARTMENTS.map((d) => <option key={d} className="bg-ink-800">{d}</option>)}
              </Select>
              <Button variant="outline" disabled={!owner} onClick={() => { assign(alert.id, owner); toast.success(`${owner} is now the action owner`); setOwner(""); }}>Assign</Button>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-white"><Eye className="size-4 text-brand-soft" />Review</p>
            <p className="mb-2 text-xs text-muted-foreground">Mark the alert as under review while the owner investigates.</p>
            <Button variant="outline" disabled={state.status !== "new"} onClick={() => { setStatus(alert.id, "under_review"); toast.success("Alert marked as under review"); }}>
              {state.status === "new" ? "Mark as under review" : "Already past review"}
            </Button>
          </div>
        </div>

        {/* Step 3: record an intervention */}
        {!intervention && !form && (
          <Button className="justify-self-start bg-brand text-white hover:bg-brand/90" onClick={startForm}><Wrench className="size-4" />Record an intervention</Button>
        )}
        {form && (
          <div className="grid gap-3 rounded-2xl border border-brand-soft/25 bg-brand/[0.06] p-4">
            <p className="text-sm font-semibold text-white">Record an intervention</p>
            <p className="text-xs text-muted-foreground">Choose something you can measure within one semester. It is added to the Living Lab experiment tracker automatically.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Intervention" htmlFor="iv-t" className="sm:col-span-2"><TextInput id="iv-t" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Responsible department" htmlFor="iv-d">
                <Select id="iv-d" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>{DEPARTMENTS.map((d) => <option key={d} className="bg-ink-800">{d}</option>)}</Select>
              </Field>
              <Field label="What will be measured" htmlFor="iv-m"><TextInput id="iv-m" value={form.measure} onChange={(e) => setForm({ ...form, measure: e.target.value })} /></Field>
              <Field label="Baseline" htmlFor="iv-b"><TextInput id="iv-b" value={form.baseline} onChange={(e) => setForm({ ...form, baseline: e.target.value })} /></Field>
              <Field label="Target" htmlFor="iv-g"><TextInput id="iv-g" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} placeholder="e.g. 12 of 40 graduates reviewed with employers" /></Field>
              <Field label="Start date" htmlFor="iv-s"><TextInput id="iv-s" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
              <Field label="Review date" htmlFor="iv-r"><TextInput id="iv-r" type="date" value={form.reviewDate} onChange={(e) => setForm({ ...form, reviewDate: e.target.value })} /></Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
              <Button
                className="bg-brand text-white hover:bg-brand/90"
                onClick={() => {
                  if (form.title.trim().length < 5 || form.measure.trim().length < 5) return toast.error("Describe the intervention and what will be measured.");
                  if (!form.baseline.trim() || !form.target.trim()) return toast.error("Add a baseline and a target.");
                  if (form.reviewDate <= form.startDate) return toast.error("The review date must be after the start date.");
                  record(alert.id, { ...form, title: form.title.trim() });
                  setForm(null);
                  toast.success("Intervention recorded", { description: "It now appears in the Decision and Action Centre and the Living Lab experiment tracker." });
                }}
              >
                Save intervention
              </Button>
            </div>
          </div>
        )}

        {/* Step 4 and 5: complete and view outcome */}
        {intervention && (
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 flex-1 text-sm font-semibold text-white">{intervention.title}</p>
              <StatusBadge status={intervention.status} label={intervention.status === "completed" ? "Completed" : "In progress"} />
              {intervention.sample && <SampleBadge />}
            </div>
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Responsible</dt><dd className="text-white">{intervention.department}</dd></div>
              <div><dt className="text-muted-foreground">Measure</dt><dd className="text-white">{intervention.measure}</dd></div>
              <div><dt className="text-muted-foreground">Baseline → target</dt><dd className="text-white">{intervention.baseline} → {intervention.target}</dd></div>
              <div><dt className="flex items-center gap-1 text-muted-foreground"><CalendarDays className="size-3" />Review date</dt><dd className="text-white">{fmt(intervention.reviewDate)}</dd></div>
            </dl>
            {intervention.status === "completed" ? (
              <div className="mt-3 rounded-xl border border-positive/25 bg-positive/10 p-3 text-sm">
                <p className="flex items-center gap-1.5 font-semibold text-positive"><CheckCircle2 className="size-4" />Outcome</p>
                <p className="mt-1 text-white/90">Measured result: {intervention.actual}</p>
                {intervention.outcomeNote && <p className="mt-1 text-muted-foreground">{intervention.outcomeNote}</p>}
              </div>
            ) : done ? (
              <div className="mt-3 grid gap-3">
                <Field label="Measured result" htmlFor="iv-a"><TextInput id="iv-a" value={done.actual} onChange={(e) => setDone({ ...done, actual: e.target.value })} placeholder="What was measured at the review date?" /></Field>
                <Field label="What did we learn?" htmlFor="iv-n"><TextArea id="iv-n" value={done.note} onChange={(e) => setDone({ ...done, note: e.target.value })} /></Field>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setDone(null)}>Cancel</Button>
                  <Button
                    className="bg-brand text-white hover:bg-brand/90"
                    onClick={() => {
                      if (done.actual.trim().length < 2) return toast.error("Record the measured result.");
                      complete(intervention.id, done.actual.trim(), done.note.trim());
                      setDone(null);
                      toast.success("Intervention marked completed", { description: "The outcome is visible on the dashboard and in the experiment tracker." });
                    }}
                  >
                    Mark completed
                  </Button>
                </div>
              </div>
            ) : (
              <Button className="mt-3" variant="outline" onClick={() => setDone({ actual: "", note: "" })}><CheckCircle2 className="size-4" />Mark intervention completed</Button>
            )}
          </div>
        )}

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Decision log</p>
          {state.notes.length === 0 ? (
            <p className="text-xs text-muted-foreground">No decisions recorded yet.</p>
          ) : (
            <ul className="grid gap-1 text-xs text-muted-foreground">
              {state.notes.map((n, i) => <li key={i}><span className="font-mono">{n.at}</span> · {n.text}</li>)}
            </ul>
          )}
          <div className="mt-2 flex gap-2">
            <TextInput aria-label="Add a note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note to the decision log" />
            <Button variant="outline" disabled={note.trim().length < 3} onClick={() => { addNote(alert.id, note.trim()); setNote(""); }}>Add</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** Small card used in lists. */
export function AlertListCard({ item, onOpen }: { item: AlertItem; onOpen: () => void }) {
  return (
    <GlassCard pad="md">
      <AlertSummary item={item} onOpen={onOpen} />
    </GlassCard>
  );
}
