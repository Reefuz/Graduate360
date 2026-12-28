"use client";

import { useState } from "react";
import { Check, X, Ban, Eye, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Modal, Pill, SearchInput, Section, Segmented, StatusBadge } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { employerName, isJobVisible } from "@/lib/selectors";
import { formatRMRange } from "@/lib/format";
import { skillName } from "@/data/catalogue";
import { EDUCATION_LABEL, type Job } from "@/types";

export default function ListingsPage() {
  const { jobs, employers, reports, applications } = useAppStore((s) => s);
  const moderate = useAppStore((s) => s.moderateJob);
  const [tab, setTab] = useState<"all" | Job["moderation"]>("pending");
  const [q, setQ] = useState("");
  const [view, setView] = useState<Job | null>(null);
  const list = jobs.filter((j) => (tab === "all" || j.moderation === tab) && (!q || `${j.title} ${employerName({ employers }, j.employerId)}`.toLowerCase().includes(q.toLowerCase())));
  const count = (m: Job["moderation"]) => jobs.filter((j) => j.moderation === m).length;
  const reported = (id: string) => reports.some((r) => r.targetId === id && r.status === "open");

  const act = (j: Job, m: Job["moderation"]) => {
    moderate(j.id, m);
    const live = isJobVisible({ ...j, moderation: m }, employers);
    toast.success(`${j.title}: ${m}`, { description: live ? "Visible in the graduate marketplace." : "Hidden from graduates." });
  };

  return (
    <>
      <PageHeader eyebrow="Job listing management" title="Job listings" description="A vacancy is visible to graduates only when it is published by the employer, approved here, and the employer account is approved and active." />
      <Segmented
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "pending", label: "Awaiting review", count: count("pending") },
          { value: "approved", label: "Approved", count: count("approved") },
          { value: "suspended", label: "Suspended", count: count("suspended") },
          { value: "rejected", label: "Rejected", count: count("rejected") },
          { value: "all", label: "All", count: jobs.length },
        ]}
      />
      <Section className="mb-4"><SearchInput aria-label="Search listings" placeholder="Search title or employer" value={q} onChange={(e) => setQ(e.target.value)} /></Section>
      {list.length === 0 ? (
        <EmptyState title="No listings here" />
      ) : (
        <Section pad="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-white/8">
                  <th className="px-5 py-3 font-medium">Listing</th>
                  <th className="px-3 py-3 font-medium">Salary (RM)</th>
                  <th className="px-3 py-3 font-medium">Applications</th>
                  <th className="px-3 py-3 font-medium">Employer status</th>
                  <th className="px-3 py-3 font-medium">Review</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {list.map((j) => {
                  const emp = employers.find((e) => e.id === j.employerId);
                  return (
                    <tr key={j.id}>
                      <td className="px-5 py-3">
                        <button type="button" onClick={() => setView(j)} className="text-left font-medium text-white hover:underline">{j.title}</button>
                        <p className="text-xs text-muted-foreground">{emp?.name} · {j.location} · {j.status}</p>
                        {reported(j.id) && <Pill tone="danger" className="mt-1"><Flag className="size-3" />Reported</Pill>}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-white">{formatRMRange(j.salaryMin, j.salaryMax)}</td>
                      <td className="px-3 py-3 font-mono text-white">{applications.filter((a) => a.jobId === j.id).length}</td>
                      <td className="px-3 py-3">{emp && <StatusBadge status={emp.status} />}</td>
                      <td className="px-3 py-3"><StatusBadge status={j.moderation} /></td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" aria-label="Review listing" onClick={() => setView(j)}><Eye className="size-3.5" /></Button>
                          {j.moderation !== "approved" && <Button variant="ghost" size="icon-sm" aria-label="Approve listing" onClick={() => act(j, "approved")}><Check className="size-3.5 text-positive" /></Button>}
                          {j.moderation !== "rejected" && <Button variant="ghost" size="icon-sm" aria-label="Reject listing" onClick={() => act(j, "rejected")}><X className="size-3.5 text-danger" /></Button>}
                          {j.moderation === "approved" && <Button variant="ghost" size="icon-sm" aria-label="Suspend listing" onClick={() => act(j, "suspended")}><Ban className="size-3.5 text-caution" /></Button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} title={view?.title ?? ""} description={view ? employerName({ employers }, view.employerId) : undefined} wide>
        {view && (
          <div className="grid gap-4 text-sm">
            <p className="text-muted-foreground">{view.description}</p>
            <div className="flex flex-wrap gap-1.5">
              <Pill>{view.location}</Pill><Pill>{view.employmentType}</Pill><Pill tone="sand">{formatRMRange(view.salaryMin, view.salaryMax)}</Pill><Pill>{EDUCATION_LABEL[view.minEducation]}+</Pill>
            </div>
            <div className="flex flex-wrap gap-1.5">{view.requirements.map((r) => <Pill key={r.skillId} tone="brand">{skillName(r.skillId)} {r.level}</Pill>)}</div>
            {reports.filter((r) => r.targetId === view.id).map((r) => (
              <p key={r.id} className="rounded-xl border border-danger/25 bg-danger/10 p-3 text-xs text-danger">Report ({r.status}): {r.reason}</p>
            ))}
            <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
              <Button variant="outline" onClick={() => { act(view, "rejected"); setView(null); }}>Reject</Button>
              <Button variant="outline" onClick={() => { act(view, "suspended"); setView(null); }}>Suspend</Button>
              <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => { act(view, "approved"); setView(null); }}>Approve</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
