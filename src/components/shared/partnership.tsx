"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Modal, Select, StatusBadge, TextArea } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { employerName, universityName } from "@/lib/selectors";
import type { Partnership } from "@/types";

export const PARTNERSHIP_TYPES: Partnership["type"][] = ["Internship pipeline", "Training collaboration", "Industry project", "Curriculum advisory"];

export function ProposePartnershipModal({
  open,
  onOpenChange,
  by,
  universityId,
  employerId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  by: "university" | "employer";
  universityId: string;
  employerId: string;
}) {
  const d = useAppStore((s) => s);
  const propose = useAppStore((s) => s.proposePartnership);
  const [type, setType] = useState<Partnership["type"]>("Internship pipeline");
  const [note, setNote] = useState("");
  const other = by === "university" ? employerName(d, employerId) : universityName(d, universityId);
  const duplicate = d.partnerships.some((p) => p.universityId === universityId && p.employerId === employerId && p.type === type && p.status !== "declined");

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={`Express interest: ${other}`} description="The other party is notified and can accept or decline.">
      <div className="grid gap-3">
        <Field label="Partnership type" htmlFor="ptype">
          <Select id="ptype" value={type} onChange={(e) => setType(e.target.value as Partnership["type"])}>
            {PARTNERSHIP_TYPES.map((t) => <option key={t} className="bg-ink-800">{t}</option>)}
          </Select>
        </Field>
        <Field label="Message" htmlFor="pnote">
          <TextArea id="pnote" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="What would you like to do together?" />
        </Field>
        {duplicate && <p className="text-xs text-caution">A {type.toLowerCase()} with {other} is already proposed or active.</p>}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button
          className="bg-brand text-white hover:bg-brand/90"
          disabled={duplicate}
          onClick={() => {
            if (note.trim().length < 10) return toast.error("Add a short message of at least 10 characters.");
            propose({ universityId, employerId, type, note: note.trim(), by });
            toast.success("Partnership interest sent", { description: `${other} will see your proposal.` });
            setNote("");
            onOpenChange(false);
          }}
        >
          Send proposal
        </Button>
      </div>
    </Modal>
  );
}

/** Partnership list with accept and decline for proposals made by the other side. */
export function PartnershipList({ items, viewer }: { items: Partnership[]; viewer: "university" | "employer" }) {
  const d = useAppStore((s) => s);
  const respond = useAppStore((s) => s.respondPartnership);
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No partnerships yet.</p>;
  return (
    <ul className="divide-y divide-white/8">
      {items.map((p) => {
        const incoming = p.status === "proposed" && p.initiatedBy !== viewer;
        return (
          <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white">{viewer === "university" ? employerName(d, p.employerId) : universityName(d, p.universityId)}</p>
              <p className="text-xs text-muted-foreground">
                {p.type} · {p.note} · {incoming ? "Received" : "Sent"} {new Date(p.createdAt).toLocaleDateString("en-MY")}
              </p>
            </div>
            <StatusBadge status={p.status} label={p.status === "proposed" ? (incoming ? "Awaiting your response" : "Awaiting response") : undefined} />
            {incoming && (
              <div className="flex gap-1">
                <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => { respond(p.id, true); toast.success("Partnership accepted"); }}><Check className="size-3.5" />Accept</Button>
                <Button size="sm" variant="ghost" onClick={() => { respond(p.id, false); toast("Partnership declined"); }}><X className="size-3.5" />Decline</Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
