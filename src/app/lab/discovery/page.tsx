"use client";

import { Plus, Trash2, Download, ClipboardPaste } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Meter, Section, Select, TextArea } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { downloadCSV } from "@/lib/csv";
import type { ChecklistStatus, DiscoveryRow } from "@/types";
import { cn } from "@/lib/utils";

const COLS: { key: keyof Omit<DiscoveryRow, "id">; label: string }[] = [
  { key: "perspective", label: "Perspective" },
  { key: "spokeTo", label: "Who we spoke to" },
  { key: "pain", label: "Biggest pain we heard" },
  { key: "feature", label: "Our feature" },
  { key: "proof", label: "How we will prove it works" },
];

const STATUS_LABEL: Record<ChecklistStatus, string> = { not_started: "Not started", in_progress: "In progress", answered: "Answered" };

export default function DiscoveryPage() {
  const s = useAppStore((st) => st);
  const answered = s.checklist.filter((c) => c.status === "answered").length;
  const inProgress = s.checklist.filter((c) => c.status === "in_progress").length;

  /** Interviews recorded for the perspective on each row (only fixed rows map to a type). */
  const interviewsFor = (row: DiscoveryRow) => {
    const p = row.perspective.toLowerCase();
    if (p.includes("client") || p.includes("graduate") || p.includes("student")) return { kind: "graduate", list: s.graduateInterviews.map((i) => ({ code: i.code, consent: i.consent, pain: i.challenge })) };
    if (p.includes("employer")) return { kind: "employer", list: s.employerInterviews.map((i) => ({ code: i.code, consent: i.consent, pain: i.failReasons || i.hardToFind })) };
    if (p.includes("ceo") || p.includes("university") || p.includes("leadership")) return { kind: "leadership", list: s.leadershipInterviews.map((i) => ({ code: i.code, consent: i.consent, pain: i.hiddenRisks })) };
    return null;
  };

  return (
    <>
      <PageHeader eyebrow="Living Lab · Discovery and decisions" title="Stakeholder discovery and team decisions" description="Fill these in from real conversations. They start blank on purpose." />

      <Section
        className="mb-5"
        title="Stakeholder discovery table"
        description="Edits save automatically in this browser."
        action={
          <>
            <Button size="sm" variant="outline" onClick={() => { downloadCSV("graduate360-discovery-table.csv", s.discovery.map((r) => ({ perspective: r.perspective, who_we_spoke_to: r.spokeTo, biggest_pain: r.pain, our_feature: r.feature, how_we_prove_it: r.proof }))); toast.success("Discovery table exported"); }}><Download className="size-3.5" />CSV</Button>
            <Button size="sm" variant="outline" onClick={() => { s.addDiscoveryRow(); toast("Row added"); }}><Plus className="size-3.5" />Add row</Button>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-white/8">
                {COLS.map((c) => <th key={c.key} className="px-2 py-2.5 font-medium">{c.label}</th>)}
                <th className="w-44 px-2 py-2.5 font-medium">Recorded interviews</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 align-top">
              {s.discovery.map((row) => {
                const iv = interviewsFor(row);
                const consented = iv?.list.filter((x) => x.consent === "given") ?? [];
                const latestPain = consented.find((x) => x.pain?.trim())?.pain;
                return (
                  <tr key={row.id}>
                    {COLS.map((c) => (
                      <td key={c.key} className="px-2 py-2">
                        <TextArea
                          aria-label={`${c.label} for ${row.perspective || "new row"}`}
                          value={row[c.key]}
                          onChange={(e) => s.updateDiscovery(row.id, { [c.key]: e.target.value })}
                          className={cn("min-h-16 text-xs", c.key === "perspective" && "font-medium")}
                          placeholder={c.key === "perspective" ? "e.g. Parent" : ""}
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-xs">
                      {iv ? (
                        <>
                          <p className="text-white">{iv.list.length} recorded <span className="text-muted-foreground">({consented.length} with consent)</span></p>
                          {consented.length > 0 && <p className="mt-0.5 text-muted-foreground">{consented.map((x) => x.code).join(", ")}</p>}
                          <div className="mt-1.5 flex flex-col items-start gap-1">
                            <Button size="sm" variant="ghost" disabled={consented.length === 0} onClick={() => { s.updateDiscovery(row.id, { spokeTo: `${consented.length} ${iv.kind} interview${consented.length > 1 ? "s" : ""}: ${consented.map((x) => x.code).join(", ")}` }); toast.success("Who we spoke to updated from interviews"); }}>
                              <ClipboardPaste className="size-3" />Fill &quot;who&quot;
                            </Button>
                            <Button size="sm" variant="ghost" disabled={!latestPain} onClick={() => { s.updateDiscovery(row.id, { pain: latestPain ?? "" }); toast.success("Pain point copied from the latest consented interview"); }}>
                              <ClipboardPaste className="size-3" />Use latest pain
                            </Button>
                          </div>
                        </>
                      ) : (
                        <span className="text-muted-foreground">No interview type for this perspective</span>
                      )}
                    </td>
                    <td className="px-1 py-2">
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove row ${row.perspective}`} onClick={() => { s.removeDiscoveryRow(row.id); toast("Row removed"); }}><Trash2 className="size-3.5" /></Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Team decision checklist" description="Mark progress honestly. An unanswered question is not resolved.">
        <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
          <Meter value={(answered / s.checklist.length) * 100} tone="positive" className="h-2" label="Checklist completion" />
          <p className="text-xs text-muted-foreground"><span className="font-mono text-white">{answered}</span> of {s.checklist.length} answered · {inProgress} in progress · {s.checklist.length - answered - inProgress} not started</p>
        </div>
        <ol className="grid gap-3">
          {s.checklist.map((c, i) => (
            <li key={c.id} className="rounded-xl border border-white/10 bg-white/4 p-3">
              <div className="flex flex-wrap items-start gap-3">
                <span className="font-mono text-sm text-sand">{i + 1}.</span>
                <p className="min-w-0 flex-1 text-sm font-medium text-white">{c.question}</p>
                <Select aria-label={`Status for question ${i + 1}`} value={c.status} onChange={(e) => {
                  const st = e.target.value as ChecklistStatus;
                  if (st === "answered" && c.notes.trim().length < 10) return toast.error("Write down the answer in the notes before marking it answered.");
                  s.updateChecklist(c.id, { status: st });
                }} className="h-8 w-36 text-xs">
                  {(Object.keys(STATUS_LABEL) as ChecklistStatus[]).map((k) => <option key={k} value={k} className="bg-ink-800">{STATUS_LABEL[k]}</option>)}
                </Select>
              </div>
              <TextArea aria-label={`Notes for question ${i + 1}`} value={c.notes} onChange={(e) => s.updateChecklist(c.id, { notes: e.target.value })} placeholder="Notes, evidence and decisions" className="mt-2 min-h-14 text-xs" />
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
