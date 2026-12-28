"use client";

import { useState } from "react";
import { Check, X, Building2, Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Field, Modal, Pill, Section, Segmented, StatCard, StatusBadge, TextArea } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import type { Employer } from "@/types";

export default function EmployerManagementPage() {
  const { employers, jobs } = useAppStore((s) => s);
  const decide = useAppStore((s) => s.decideEmployer);
  const [tab, setTab] = useState<Employer["status"]>("pending");
  const [view, setView] = useState<Employer | null>(null);
  const [rejecting, setRejecting] = useState<Employer | null>(null);
  const [reason, setReason] = useState("");
  const list = employers.filter((e) => e.status === tab);
  const count = (s: Employer["status"]) => employers.filter((e) => e.status === s).length;

  /** Simple automated checks shown to the reviewer. */
  const checks = (e: Employer) => [
    { label: "Registration number provided", ok: /\d{6,}/.test(e.registrationNo) },
    { label: "Company website provided", ok: e.website.includes(".") },
    { label: "Named contact person", ok: e.contactName !== "Unknown" },
    { label: "No pay-to-apply listings", ok: !jobs.some((j) => j.employerId === e.id && /fee|payment/i.test(j.description)) },
  ];

  return (
    <>
      <PageHeader eyebrow="Employer management" title="Employer registrations" description="Approved employers can publish vacancies that graduates see. Pending and rejected employers are hidden." />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Awaiting review" value={count("pending")} tone="caution" />
        <StatCard label="Approved" value={count("approved")} tone="positive" />
        <StatCard label="Rejected" value={count("rejected")} tone="danger" />
      </div>
      <Segmented
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "pending", label: "Pending", count: count("pending") },
          { value: "approved", label: "Approved", count: count("approved") },
          { value: "rejected", label: "Rejected", count: count("rejected") },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon={Building2} title={`No ${tab} employers`} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((e) => {
            const c = checks(e);
            return (
              <Section key={e.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{e.name}</p>
                    <p className="text-xs text-muted-foreground">{e.industry} · {e.location} · {e.size} · registered {new Date(e.registeredAt).toLocaleDateString("en-MY")}</p>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{e.description}</p>
                <ul className="mt-3 grid gap-1 text-xs">
                  {c.map((x) => (
                    <li key={x.label} className={x.ok ? "text-positive" : "text-danger"}>{x.ok ? <Check className="mr-1 inline size-3.5" /> : <X className="mr-1 inline size-3.5" />}{x.label}</li>
                  ))}
                </ul>
                {e.statusNote && <p className="mt-2 text-xs text-muted-foreground">Note: {e.statusNote}</p>}
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setView(e)}><Eye className="size-3.5" />Review profile</Button>
                  {e.status !== "rejected" && (
                    <Button variant="outline" size="sm" onClick={() => { setRejecting(e); setReason(""); }}><X className="size-3.5" />Reject</Button>
                  )}
                  {e.status !== "approved" && (
                    <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => { decide(e.id, true); toast.success(`${e.name} approved`, { description: "Its vacancies can now appear in the graduate marketplace once approved." }); }}>
                      <Check className="size-3.5" />Approve
                    </Button>
                  )}
                </div>
              </Section>
            );
          })}
        </div>
      )}

      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} title={view?.name ?? ""} description="Company profile submitted at registration" wide>
        {view && (
          <div className="grid gap-4">
            <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
              <dt className="text-muted-foreground">Registration no.</dt><dd className="font-mono text-white">{view.registrationNo}</dd>
              <dt className="text-muted-foreground">Industry</dt><dd className="text-white">{view.industry}</dd>
              <dt className="text-muted-foreground">Location</dt><dd className="text-white">{view.location}</dd>
              <dt className="text-muted-foreground">Size</dt><dd className="text-white">{view.size}</dd>
              <dt className="text-muted-foreground">Website</dt><dd className="text-white">{view.website}</dd>
              <dt className="text-muted-foreground">Contact</dt><dd className="text-white">{view.contactName} · {view.email}</dd>
            </dl>
            <div>
              <p className="mb-2 text-sm font-semibold text-white">Listings by this employer</p>
              <div className="flex flex-wrap gap-1.5">
                {jobs.filter((j) => j.employerId === view.id).map((j) => <Pill key={j.id} tone={j.moderation === "approved" ? "positive" : "caution"}>{j.title} · {j.moderation}</Pill>)}
                {jobs.filter((j) => j.employerId === view.id).length === 0 && <span className="text-xs text-muted-foreground">None</span>}
              </div>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)} title={`Reject ${rejecting?.name ?? ""}?`} description="The reason is stored with the registration.">
        <Field label="Reason" htmlFor="reason"><TextArea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Registration number could not be verified." /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (!rejecting) return;
              if (reason.trim().length < 5) return toast.error("Give a short reason.");
              decide(rejecting.id, false, reason.trim());
              toast(`${rejecting.name} rejected`);
              setRejecting(null);
            }}
          >
            Reject registration
          </Button>
        </div>
      </Modal>
    </>
  );
}
