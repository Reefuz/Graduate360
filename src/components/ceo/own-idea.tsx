"use client";

import { useState } from "react";
import Link from "next/link";
import { Lightbulb, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Select, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";

/** Panel E: a team-defined Living Lab idea, optionally linked to an experiment. */
export function OwnIdeaPanel() {
  const idea = useAppStore((s) => s.ownIdea);
  const experiments = useAppStore((s) => s.experiments);
  const setIdea = useAppStore((s) => s.setOwnIdea);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(idea);
  const linked = experiments.find((e) => e.id === idea.experimentId);
  const empty = !idea.title && !idea.description;

  if (editing) {
    return (
      <div className="grid gap-3">
        <Field label="Idea title" htmlFor="oi-t"><TextInput id="oi-t" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="What would make the solution memorable and useful?" /></Field>
        <Field label="Description" htmlFor="oi-d"><TextArea id="oi-d" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
        <Field label="What we will measure this semester" htmlFor="oi-m"><TextInput id="oi-m" value={draft.measure} onChange={(e) => setDraft({ ...draft, measure: e.target.value })} /></Field>
        <Field label="Linked experiment (optional)" htmlFor="oi-e">
          <Select id="oi-e" value={draft.experimentId ?? ""} onChange={(e) => setDraft({ ...draft, experimentId: e.target.value || undefined })}>
            <option value="" className="bg-ink-800">None</option>
            {experiments.map((e) => <option key={e.id} value={e.id} className="bg-ink-800">{e.title}</option>)}
          </Select>
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => { setDraft(idea); setEditing(false); }}>Cancel</Button>
          <Button
            className="bg-brand text-white hover:bg-brand/90"
            onClick={() => {
              if (draft.title.trim().length < 3) return toast.error("Give the idea a title.");
              setIdea({ ...draft, title: draft.title.trim(), description: draft.description.trim(), measure: draft.measure.trim() });
              setEditing(false);
              toast.success("Idea saved");
            }}
          >
            Save idea
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {empty ? (
        <div className="rounded-2xl border border-dashed border-white/15 p-5 text-center">
          <Lightbulb className="mx-auto size-6 text-sand" />
          <p className="mt-2 text-sm text-white">This panel is yours to define.</p>
          <p className="mt-1 text-xs text-muted-foreground">Add the idea or experiment that would make the solution memorable and useful.</p>
        </div>
      ) : (
        <div>
          <p className="text-base font-semibold text-white">{idea.title}</p>
          {idea.description && <p className="mt-1 text-sm text-muted-foreground">{idea.description}</p>}
          {idea.measure && <p className="mt-2 text-xs text-white/85"><span className="text-muted-foreground">Measure: </span>{idea.measure}</p>}
          {linked && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              Linked experiment: <span className="text-white">{linked.title}</span> <StatusBadge status={linked.status} />
            </p>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="outline" onClick={() => { setDraft(idea); setEditing(true); }}><Pencil className="size-3.5" />{empty ? "Define your idea" : "Edit"}</Button>
        <Link href="/lab/experiments" className="text-xs font-medium text-brand-soft hover:underline">Open the experiment workspace</Link>
      </div>
    </div>
  );
}
