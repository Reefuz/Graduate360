"use client";

import { useMemo, useState } from "react";
import { Plus, Quote, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Field, Modal, Pill, Section, Select, StatusBadge, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { PERSPECTIVE_LABEL, type Insight, type Perspective } from "@/types";
import { cn } from "@/lib/utils";

const COLUMNS: { status: Insight["status"]; title: string; hint: string }[] = [
  { status: "assumption", title: "Unvalidated assumptions", hint: "Statements we believe but have not yet tested." },
  { status: "validated", title: "Validated", hint: "Supported by quotes from recorded interviews." },
  { status: "invalidated", title: "Invalidated", hint: "Interviews contradicted these." },
];

export default function InsightsPage() {
  const s = useAppStore((st) => st);
  const [group, setGroup] = useState("");
  const [draft, setDraft] = useState<{ id?: string; title: string; painGroup: string; perspectives: Perspective[] } | null>(null);
  const [quoteFor, setQuoteFor] = useState<string | null>(null);
  const [source, setSource] = useState("");

  /** Quotable excerpts come only from consented, recorded interviews. */
  const excerpts = useMemo(() => {
    const out: { key: string; interviewId: string; label: string; text: string; perspective: Perspective }[] = [];
    s.graduateInterviews.filter((i) => i.consent === "given").forEach((i) => {
      [["answer", "Answer"], ["challenge", "Challenge"], ["observations", "Observation"]].forEach(([k, lab]) => {
        const t = (i as unknown as Record<string, string>)[k];
        if (t?.trim()) out.push({ key: `${i.id}:${k}`, interviewId: i.id, label: `${i.code} · ${lab}`, text: t.trim(), perspective: "client" });
      });
    });
    s.employerInterviews.filter((i) => i.consent === "given").forEach((i) => {
      [["hardToFind", "Hard to find"], ["failReasons", "Why candidates fall short"], ["trustRequirements", "Trust needs"]].forEach(([k, lab]) => {
        const t = (i as unknown as Record<string, string>)[k];
        if (t?.trim()) out.push({ key: `${i.id}:${k}`, interviewId: i.id, label: `${i.code} · ${lab}`, text: t.trim(), perspective: "employer" });
      });
    });
    s.leadershipInterviews.filter((i) => i.consent === "given").forEach((i) => {
      [["hiddenRisks", "Hidden risks"], ["currentMeasurement", "Current measurement"], ["challenges", "Challenges"]].forEach(([k, lab]) => {
        const t = (i as unknown as Record<string, string>)[k];
        if (t?.trim()) out.push({ key: `${i.id}:${k}`, interviewId: i.id, label: `${i.code} · ${lab}`, text: t.trim(), perspective: "ceo" });
      });
    });
    return out;
  }, [s.graduateInterviews, s.employerInterviews, s.leadershipInterviews]);

  const groups = [...new Set(s.insights.map((i) => i.painGroup))];
  const visible = s.insights.filter((i) => !group || i.painGroup === group);
  const codeOf = (id: string) => excerpts.find((e) => e.interviewId === id)?.label.split(" · ")[0] ?? "Interview";

  return (
    <>
      <PageHeader
        eyebrow="Living Lab · Research insights"
        title="Insight board"
        description="Group recurring pain points, link them to stakeholder perspectives and support them with quotes taken word for word from consented interviews."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setDraft({ title: "", painGroup: groups[0] ?? "", perspectives: [] })}><Plus className="size-4" />Add insight or assumption</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select aria-label="Pain point group" value={group} onChange={(e) => setGroup(e.target.value)} className="w-full sm:w-64">
          <option value="" className="bg-ink-800">All pain point groups</option>
          {groups.map((g) => <option key={g} className="bg-ink-800">{g}</option>)}
        </Select>
        <p className="text-xs text-muted-foreground">{excerpts.length} quotable excerpt{excerpts.length === 1 ? "" : "s"} from consented interviews</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <Section key={col.status} title={col.title} description={col.hint}>
            <ul className="grid gap-3">
              {visible.filter((i) => i.status === col.status).map((i) => (
                <li key={i.id} className="rounded-xl border border-white/10 bg-white/4 p-3">
                  <p className="text-sm font-medium text-white">{i.title}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Pill tone="sand">{i.painGroup}</Pill>
                    {i.perspectives.map((p) => <Pill key={p}>{PERSPECTIVE_LABEL[p]}</Pill>)}
                  </div>
                  {i.quotes.length > 0 && (
                    <ul className="mt-2 grid gap-1.5">
                      {i.quotes.map((q, k) => (
                        <li key={k} className="flex items-start gap-1.5 rounded-lg bg-white/4 p-2 text-xs text-white/85">
                          <Quote className="mt-0.5 size-3 shrink-0 text-brand-soft" />
                          <span className="flex-1">“{q.text}” <span className="text-muted-foreground">({codeOf(q.interviewId)})</span></span>
                          <button type="button" aria-label="Remove quote" onClick={() => s.removeQuote(i.id, k)} className="text-muted-foreground hover:text-white"><X className="size-3" /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Select aria-label="Insight status" value={i.status} onChange={(e) => {
                      const st = e.target.value as Insight["status"];
                      if (st === "validated" && i.quotes.length === 0) return toast.error("Link at least one interview quote before marking it validated.");
                      s.saveInsight({ ...i, status: st });
                      toast.success("Status updated");
                    }} className="h-8 w-36 text-xs">
                      <option value="assumption" className="bg-ink-800">Assumption</option>
                      <option value="validated" className="bg-ink-800">Validated</option>
                      <option value="invalidated" className="bg-ink-800">Invalidated</option>
                    </Select>
                    <Button size="sm" variant="ghost" onClick={() => { setQuoteFor(i.id); setSource(""); }}><Quote className="size-3.5" />Add quote</Button>
                    <Button size="sm" variant="ghost" onClick={() => setDraft({ id: i.id, title: i.title, painGroup: i.painGroup, perspectives: [...i.perspectives] })}>Edit</Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Delete insight" onClick={() => { s.deleteInsight(i.id); toast("Insight deleted"); }}><Trash2 className="size-3.5" /></Button>
                  </div>
                </li>
              ))}
              {visible.filter((i) => i.status === col.status).length === 0 && <li className="text-xs text-muted-foreground">Nothing here yet.</li>}
            </ul>
          </Section>
        ))}
      </div>

      <Modal open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title={draft?.id ? "Edit insight" : "Add insight or assumption"} description="New items start as assumptions until interviews support them.">
        {draft && (
          <div className="grid gap-3">
            <Field label="Statement" htmlFor="in-t"><TextInput id="in-t" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></Field>
            <Field label="Pain point group" htmlFor="in-g" hint="Reuse a group name to cluster related points."><TextInput id="in-g" list="pain-groups" value={draft.painGroup} onChange={(e) => setDraft({ ...draft, painGroup: e.target.value })} /></Field>
            <datalist id="pain-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
            <Field label="Stakeholder perspectives">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PERSPECTIVE_LABEL) as Perspective[]).map((p) => {
                  const on = draft.perspectives.includes(p);
                  return <button key={p} type="button" aria-pressed={on} onClick={() => setDraft({ ...draft, perspectives: on ? draft.perspectives.filter((x) => x !== p) : [...draft.perspectives, p] })} className={cn("rounded-full border px-2.5 py-1 text-xs", on ? "border-brand-soft/50 bg-brand/20 text-white" : "border-white/12 text-muted-foreground")}>{PERSPECTIVE_LABEL[p]}</button>;
                })}
              </div>
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => {
                if (draft.title.trim().length < 8) return toast.error("Write the statement in a full sentence.");
                if (draft.painGroup.trim().length < 3) return toast.error("Name the pain point group.");
                if (draft.perspectives.length === 0) return toast.error("Link at least one stakeholder perspective.");
                const existing = s.insights.find((x) => x.id === draft.id);
                s.saveInsight({ id: draft.id, title: draft.title.trim(), painGroup: draft.painGroup.trim(), perspectives: draft.perspectives, status: existing?.status ?? "assumption" });
                toast.success("Saved");
                setDraft(null);
              }}>Save</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!quoteFor} onOpenChange={(o) => !o && setQuoteFor(null)} title="Link a supporting quote" description="Quotes are copied word for word from consented interviews. They cannot be typed in.">
        {excerpts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No consented interview content yet. Record interviews first.</p>
        ) : (
          <div className="grid gap-3">
            <Field label="Interview excerpt" htmlFor="q-src">
              <Select id="q-src" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="" className="bg-ink-800">Choose an excerpt</option>
                {excerpts.map((x) => <option key={x.key} value={x.key} className="bg-ink-800">{x.label}: {x.text.slice(0, 60)}{x.text.length > 60 ? "…" : ""}</option>)}
              </Select>
            </Field>
            {source && <p className="rounded-xl border border-white/10 bg-white/4 p-3 text-sm text-white/90">“{excerpts.find((x) => x.key === source)?.text}”</p>}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setQuoteFor(null)}>Cancel</Button>
              <Button className="bg-brand text-white hover:bg-brand/90" disabled={!source} onClick={() => {
                const ex = excerpts.find((x) => x.key === source)!;
                s.addQuote(quoteFor!, ex.interviewId, ex.text);
                toast.success("Quote linked");
                setQuoteFor(null);
              }}>Link quote</Button>
            </div>
          </div>
        )}
      </Modal>
      <div className="mt-5"><StatusBadge status="assumption" label={`${s.insights.filter((i) => i.status === "assumption").length} assumptions still to test`} /></div>
    </>
  );
}
