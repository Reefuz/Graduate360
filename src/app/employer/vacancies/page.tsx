"use client";

import { useState } from "react";
import { Plus, Pencil, Pause, Play, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Modal, Pill, Section, Segmented, StatusBadge } from "@/components/dashboard/kit";
import { VacancyForm } from "@/components/employer/vacancy-form";
import { useEmployerData } from "@/hooks/use-employer";
import { useMyEmployer } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { formatRMRange } from "@/lib/format";
import { skillName } from "@/data/catalogue";
import type { Job } from "@/types";

export default function VacanciesPage() {
  const employer = useMyEmployer();
  const { myJobs, applicants } = useEmployerData();
  const setStatus = useAppStore((s) => s.setJobStatus);
  const del = useAppStore((s) => s.deleteJob);
  const [filter, setFilter] = useState<"all" | Job["status"]>("all");
  const [editing, setEditing] = useState<Job | null | "new">(null);
  const [deleting, setDeleting] = useState<Job | null>(null);

  const list = myJobs.filter((j) => filter === "all" || j.status === filter);
  const count = (s: Job["status"]) => myJobs.filter((j) => j.status === s).length;

  return (
    <>
      <PageHeader
        eyebrow="Job vacancy management"
        title="Vacancies"
        description="Published vacancies appear in the graduate marketplace immediately. Paused or draft vacancies are hidden."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setEditing("new")}><Plus className="size-4" />Create vacancy</Button>}
      />
      <Segmented
        className="mb-4"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: myJobs.length },
          { value: "published", label: "Published", count: count("published") },
          { value: "paused", label: "Paused", count: count("paused") },
          { value: "draft", label: "Drafts", count: count("draft") },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon={FileText} title="No vacancies here" action={<Button variant="outline" onClick={() => setEditing("new")}>Create vacancy</Button>} />
      ) : (
        <Section pad="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-white/8">
                  <th className="px-5 py-3 font-medium">Vacancy</th>
                  <th className="px-3 py-3 font-medium">Location · type</th>
                  <th className="px-3 py-3 font-medium">Salary (RM)</th>
                  <th className="px-3 py-3 font-medium">Key skills</th>
                  <th className="px-3 py-3 font-medium">Applicants</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {list.map((j) => (
                  <tr key={j.id} className="align-top">
                    <td className="px-5 py-3">
                      <p className="font-medium text-white">{j.title}</p>
                      <p className="text-xs text-muted-foreground">{j.department} · posted {new Date(j.postedAt).toLocaleDateString("en-MY")}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{j.location}<br />{j.employmentType}</td>
                    <td className="px-3 py-3 font-mono text-xs text-white">{formatRMRange(j.salaryMin, j.salaryMax)}</td>
                    <td className="px-3 py-3">
                      <div className="flex max-w-56 flex-wrap gap-1">{j.requirements.slice(0, 4).map((r) => <Pill key={r.skillId}>{skillName(r.skillId)} {r.level}</Pill>)}</div>
                    </td>
                    <td className="px-3 py-3 font-mono text-white">{applicants.filter((a) => a.job.id === j.id).length}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={j.status} />
                        {j.moderation !== "approved" && <StatusBadge status={j.moderation} label={`Review: ${j.moderation}`} />}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${j.title}`} onClick={() => setEditing(j)}><Pencil className="size-3.5" /></Button>
                        {j.status === "published" ? (
                          <Button variant="ghost" size="icon-sm" aria-label={`Pause ${j.title}`} onClick={() => { setStatus(j.id, "paused"); toast(`${j.title} paused`, { description: "Hidden from the graduate marketplace." }); }}><Pause className="size-3.5" /></Button>
                        ) : (
                          <Button variant="ghost" size="icon-sm" aria-label={`Publish ${j.title}`} onClick={() => { setStatus(j.id, "published"); toast.success(`${j.title} published`, { description: "Now visible to graduates." }); }}><Play className="size-3.5" /></Button>
                        )}
                        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${j.title}`} onClick={() => setDeleting(j)}><Trash2 className="size-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {editing && (
        <VacancyForm key={editing === "new" ? "new" : editing.id} job={editing === "new" ? null : editing} open onOpenChange={(o) => !o && setEditing(null)} industry={employer.industry} />
      )}
      <Modal open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title={`Delete ${deleting?.title}?`} description="This removes the vacancy and its applications from all environments. Pausing keeps applications instead.">
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { if (deleting) { del(deleting.id); toast(`${deleting.title} deleted`); } setDeleting(null); }}>Delete vacancy</Button>
        </div>
      </Modal>
    </>
  );
}
