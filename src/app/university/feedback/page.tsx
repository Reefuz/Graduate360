"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Legend as RLegend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Field, Modal, Section, Select, TextInput } from "@/components/dashboard/kit";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useAppStore } from "@/lib/store";
import { byProgramme } from "@/lib/metrics";
import { downloadCSV } from "@/lib/csv";
import { EMPLOYERS, EMPLOYER_BY_ID, PROGRAMMES, PROGRAMME_BY_ID } from "@/data/institution";
import { MAIN_INTERVIEW_QUESTION } from "@/data/framework";
import type { CollaborationRecord } from "@/types";

export default function FeedbackPage() {
  const { collaborations, graduateInterviews } = useAppStore((s) => s);
  const save = useAppStore((s) => s.saveCollaboration);
  const [draft, setDraft] = useState<Omit<CollaborationRecord, "id"> | null>(null);
  const year = 2025;
  const rows = byProgramme(year).map((r) => ({ name: r.name, "Would choose us again": Math.round(r.chooseAgainRate), "Satisfaction (x20)": Math.round(r.satisfaction * 20) }));
  const consented = graduateInterviews.filter((i) => i.consent === "given");

  return (
    <>
      <PageHeader eyebrow="Graduate feedback and industry collaboration" title="Feedback and collaboration" description="What graduates say about their degree, and the records of working with industry." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Graduate feedback from the outcome survey" description={`Cohort ${year}. Satisfaction is shown on a 0 to 100 scale (score × 20).`} action={<SampleBadge />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} interval={0} fontSize={10} />
                <YAxis {...axisProps} domain={[0, 100]} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Bar dataKey="Would choose us again" fill={C.brand} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Satisfaction (x20)" fill={C.sand} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Graduate interviews from the Living Lab" description={`Answers to “${MAIN_INTERVIEW_QUESTION}” from consented interviews only.`}>
          {consented.length === 0 ? (
            <p className="text-sm text-muted-foreground">No consented graduate interviews recorded yet. <Link href="/lab/interviews" className="text-brand-soft hover:underline">Record interviews in the Living Lab</Link>.</p>
          ) : (
            <ul className="grid gap-2">
              {consented.slice(0, 6).map((i) => (
                <li key={i.id} className="rounded-xl border border-white/10 bg-white/4 p-3 text-sm">
                  <p className="text-white/90">“{i.answer}”</p>
                  <p className="mt-1 text-xs text-muted-foreground">{i.code} · {PROGRAMME_BY_ID[i.programmeId]?.short} · {i.graduationYear}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section
        className="mt-5"
        title="Industry collaboration records"
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => { downloadCSV("graduate360-collaborations.csv", collaborations.map((c) => ({ employer: EMPLOYER_BY_ID[c.employerId]?.name, programme: PROGRAMME_BY_ID[c.programmeId]?.name, activity: c.activity, date: c.date, status: c.status }))); toast.success("Collaboration records exported"); }}><Download className="size-3.5" />CSV</Button>
            <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => setDraft({ employerId: EMPLOYERS[0].id, programmeId: PROGRAMMES[0].id, activity: "", date: new Date().toISOString().slice(0, 10), status: "proposed" })}><Plus className="size-3.5" />Add record</Button>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr className="border-b border-white/8"><th className="py-2.5 pr-3 font-medium">Employer</th><th className="px-3 py-2.5 font-medium">Programme</th><th className="px-3 py-2.5 font-medium">Activity</th><th className="px-3 py-2.5 font-medium">Date</th><th className="py-2.5 pl-3 font-medium">Status</th></tr></thead>
            <tbody className="divide-y divide-white/6">
              {collaborations.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-3 text-white">{EMPLOYER_BY_ID[c.employerId]?.name}</td>
                  <td className="px-3 py-2.5 text-xs text-white/85">{PROGRAMME_BY_ID[c.programmeId]?.short}</td>
                  <td className="px-3 py-2.5 text-xs text-white/85">{c.activity}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{c.date}</td>
                  <td className="py-2.5 pl-3">
                    <Select aria-label={`Status of ${c.activity}`} value={c.status} onChange={(e) => { save({ ...c, status: e.target.value as CollaborationRecord["status"] }); toast.success("Status updated"); }} className="h-8 w-32 text-xs">
                      <option value="proposed" className="bg-ink-800">Proposed</option>
                      <option value="active" className="bg-ink-800">Active</option>
                      <option value="completed" className="bg-ink-800">Completed</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <PrototypeNotice className="mt-5">Survey figures and seeded collaboration records are SAMPLE DATA. Sample employers are not actual partners.</PrototypeNotice>

      <Modal open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title="Add a collaboration record">
        {draft && (
          <div className="grid gap-3">
            <Field label="Employer" htmlFor="cr-e"><Select id="cr-e" value={draft.employerId} onChange={(e) => setDraft({ ...draft, employerId: e.target.value })}>{EMPLOYERS.map((e) => <option key={e.id} value={e.id} className="bg-ink-800">{e.name}</option>)}</Select></Field>
            <Field label="Programme" htmlFor="cr-p"><Select id="cr-p" value={draft.programmeId} onChange={(e) => setDraft({ ...draft, programmeId: e.target.value })}>{PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}</Select></Field>
            <Field label="Activity" htmlFor="cr-a"><TextInput id="cr-a" value={draft.activity} onChange={(e) => setDraft({ ...draft, activity: e.target.value })} /></Field>
            <Field label="Date" htmlFor="cr-d"><TextInput id="cr-d" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => { if (draft.activity.trim().length < 6) return toast.error("Describe the activity."); save({ ...draft, activity: draft.activity.trim() }); setDraft(null); toast.success("Record added"); }}>Save</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
