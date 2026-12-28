"use client";

import { useState } from "react";
import { Plus, Trash2, Eye, EyeOff, Megaphone, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Field, Modal, Pill, Section, Segmented, Select, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { employerName } from "@/lib/selectors";
import { ROLE_LABEL } from "@/data/personas";
import { OPPORTUNITY_LABEL, type Announcement } from "@/types";

export default function ContentPage() {
  const { programmes, opportunities, reports, announcements, jobs, employers, enrolments } = useAppStore((s) => s);
  const a = useAppStore((s) => s);
  const [tab, setTab] = useState<"reports" | "programmes" | "opportunities" | "announcements">("reports");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", body: "", audience: "all" as Announcement["audience"] });

  const targetName = (type: string, id: string) =>
    type === "job" ? jobs.find((j) => j.id === id)?.title ?? "Removed listing" : opportunities.find((o) => o.id === id)?.title ?? "Removed opportunity";

  return (
    <>
      <PageHeader
        eyebrow="Content management"
        title="Platform content"
        description="Review reported content, control which programmes and opportunities are visible, and publish announcements."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setOpen(true)}><Megaphone className="size-4" />New announcement</Button>}
      />
      <Segmented
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "reports", label: "Reported content", count: reports.filter((r) => r.status === "open").length },
          { value: "programmes", label: "Training programmes", count: programmes.length },
          { value: "opportunities", label: "Industry opportunities", count: opportunities.length },
          { value: "announcements", label: "Announcements", count: announcements.length },
        ]}
      />

      {tab === "reports" && (
        reports.length === 0 ? <EmptyState icon={Flag} title="No reports" /> : (
          <div className="grid gap-3">
            {reports.map((r) => (
              <Section key={r.id} pad="sm" className="p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <Flag className="mt-0.5 size-4 shrink-0 text-danger" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white">{targetName(r.targetType, r.targetId)} <span className="text-xs font-normal text-muted-foreground">({r.targetType})</span></p>
                    <p className="text-sm text-muted-foreground">{r.reason}</p>
                    <p className="text-xs text-muted-foreground">Reported by {r.reportedBy} · {new Date(r.createdAt).toLocaleDateString("en-MY")}</p>
                  </div>
                  <StatusBadge status={r.status} />
                  {r.status === "open" && (
                    <div className="flex flex-wrap gap-1">
                      {r.targetType === "job" && (
                        <Button size="sm" variant="outline" onClick={() => { a.moderateJob(r.targetId, "suspended", r.reason); a.resolveReport(r.id, "resolved"); toast.success("Listing suspended and report resolved"); }}>Suspend listing</Button>
                      )}
                      {r.targetType === "opportunity" && (
                        <Button size="sm" variant="outline" onClick={() => { a.setOpportunityVisible(r.targetId, false); a.resolveReport(r.id, "resolved"); toast.success("Opportunity hidden and report resolved"); }}>Hide opportunity</Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => { a.resolveReport(r.id, "dismissed"); toast("Report dismissed"); }}>Dismiss</Button>
                    </div>
                  )}
                </div>
              </Section>
            ))}
          </div>
        )
      )}

      {tab === "programmes" && (
        <Section pad="none">
          <ul className="divide-y divide-white/8">
            {programmes.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">{p.title}</p>
                  <p className="text-xs text-muted-foreground">{p.provider} · {p.providerType} · {enrolments.filter((e) => e.programmeId === p.id).length} enrolments</p>
                </div>
                <Pill tone={p.visible ? "positive" : "neutral"}>{p.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}{p.visible ? "Visible" : "Hidden"}</Pill>
                <Switch aria-label={`Show ${p.title}`} checked={p.visible} onCheckedChange={(v) => { a.setProgrammeVisible(p.id, v); toast(`${p.title} ${v ? "visible to graduates" : "hidden from graduates"}`); }} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tab === "opportunities" && (
        <Section pad="none">
          <ul className="divide-y divide-white/8">
            {opportunities.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">{o.title}</p>
                  <p className="text-xs text-muted-foreground">{employerName({ employers }, o.employerId)} · {OPPORTUNITY_LABEL[o.type]} · {o.status}</p>
                </div>
                <Pill tone={o.visible ? "positive" : "neutral"}>{o.visible ? "Visible" : "Hidden"}</Pill>
                <Switch aria-label={`Show ${o.title}`} checked={o.visible} onCheckedChange={(v) => { a.setOpportunityVisible(o.id, v); toast(`${o.title} ${v ? "visible" : "hidden"}`); }} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tab === "announcements" && (
        announcements.length === 0 ? <EmptyState icon={Megaphone} title="No announcements" action={<Button variant="outline" onClick={() => setOpen(true)}>Create one</Button>} /> : (
          <div className="grid gap-3">
            {announcements.map((x) => (
              <Section key={x.id} pad="sm" className="p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <Megaphone className="mt-0.5 size-4 shrink-0 text-sand" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white">{x.title}</p>
                    <p className="text-sm text-muted-foreground">{x.body}</p>
                    <p className="text-xs text-muted-foreground">Audience: {x.audience === "all" ? "Everyone" : ROLE_LABEL[x.audience]} · {new Date(x.createdAt).toLocaleDateString("en-MY")}</p>
                  </div>
                  <Switch aria-label={`Show ${x.title}`} checked={x.active} onCheckedChange={() => { a.toggleAnnouncement(x.id); toast(x.active ? "Announcement hidden" : "Announcement shown"); }} />
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${x.title}`} onClick={() => { a.deleteAnnouncement(x.id); toast("Announcement deleted"); }}><Trash2 className="size-3.5" /></Button>
                </div>
              </Section>
            ))}
          </div>
        )
      )}

      <Modal open={open} onOpenChange={setOpen} title="New announcement" description="Active announcements appear as a banner at the top of the selected environments.">
        <div className="grid gap-3">
          <Field label="Title" htmlFor="at"><TextInput id="at" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Message" htmlFor="ab"><TextArea id="ab" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={240} /></Field>
          <Field label="Audience" htmlFor="aa">
            <Select id="aa" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as Announcement["audience"] })}>
              <option value="all" className="bg-ink-800">Everyone</option>
              {(["graduate", "employer", "university", "admin"] as const).map((r) => <option key={r} value={r} className="bg-ink-800">{ROLE_LABEL[r]}s</option>)}
            </Select>
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            className="bg-brand text-white hover:bg-brand/90"
            onClick={() => {
              if (f.title.trim().length < 3 || f.body.trim().length < 5) return toast.error("Enter a title and message.");
              a.addAnnouncement({ title: f.title.trim(), body: f.body.trim(), audience: f.audience });
              toast.success("Announcement published");
              setF({ title: "", body: "", audience: "all" });
              setOpen(false);
              setTab("announcements");
            }}
          >
            <Plus className="size-4" />Publish
          </Button>
        </div>
      </Modal>
    </>
  );
}
