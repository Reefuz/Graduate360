"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Send, FolderKanban } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Modal } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ProjectForm } from "@/components/passport/project-form";
import { ProjectRecord } from "@/components/passport/skill-profile";
import { useStudent } from "@/hooks/use-student";
import { useAppStore, CURRENT_EMPLOYER_ID } from "@/lib/store";
import type { Project } from "@/types";

export default function ProjectsPage() {
  const { projects } = useStudent();
  const submit = useAppStore((s) => s.submitProject);
  const del = useAppStore((s) => s.deleteProject);
  const [editing, setEditing] = useState<Project | null | "new">(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const sorted = [...projects].sort((a, b) => b.dateCompleted.localeCompare(a.dateCompleted));

  return (
    <>
      <PageHeader
        eyebrow="Graduate Skills Passport"
        title="Projects and evidence"
        description="Record practical work with your role, the skills you used and a link to the evidence. Then ask a lecturer or employer to verify it."
        actions={<Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setEditing("new")}><Plus className="size-4" />Add project</Button>}
      />
      {sorted.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No projects yet" body="Add a class project, internship task or competition entry." action={<Button variant="outline" onClick={() => setEditing("new")}>Add project</Button>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sorted.map((p) => (
            <ProjectRecord
              key={p.id}
              p={p}
              actions={
                <>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(p)}><Pencil className="size-3.5" />Edit</Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleting(p)}><Trash2 className="size-3.5" />Delete</Button>
                  {(p.status === "draft" || p.status === "changes_requested") && (
                    <Button
                      size="sm"
                      className="bg-brand text-white hover:bg-brand/90"
                      onClick={() => {
                        if (!p.evidenceUrl) return toast.error("Add an evidence link before requesting verification.");
                        submit(p.id);
                        const where = p.verifierType === "lecturer" ? "University Programme Intelligence (lecturer verification)" : p.verifierEmployerId === CURRENT_EMPLOYER_ID ? "the Employer Verification Portal" : `${p.verifierName}. Only Nusa Digital Agency has a demo login`;
                        toast.success("Submitted for verification", { description: `The request is now visible in ${where}.` });
                      }}
                    >
                      <Send className="size-3.5" />Submit for verification
                    </Button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}
      <PrototypeNotice className="mt-5">Evidence links in sample projects point to placeholder addresses. Verification here is a prototype action, not a real endorsement.</PrototypeNotice>
      {editing && <ProjectForm key={editing === "new" ? "new" : editing.id} project={editing === "new" ? null : editing} open onOpenChange={(o) => !o && setEditing(null)} />}
      <Modal open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title={`Delete "${deleting?.title}"?`} description="This removes the project and any verification attached to it.">
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { if (deleting) { del(deleting.id); toast("Project deleted"); } setDeleting(null); }}>Delete</Button>
        </div>
      </Modal>
    </>
  );
}
