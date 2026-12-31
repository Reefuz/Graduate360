"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Modal, Select, TextArea, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { isValidUrl } from "@/lib/passport";
import { EMPLOYERS, SKILLS } from "@/data/institution";
import type { Project } from "@/types";
import { cn } from "@/lib/utils";

interface Draft {
  title: string;
  description: string;
  role: string;
  skills: string[];
  tools: string;
  evidenceUrl: string;
  videoUrl: string;
  verifierType: "lecturer" | "employer";
  verifierEmployerId: string;
  lecturerName: string;
  dateCompleted: string;
}

const fromProject = (p?: Project): Draft => ({
  title: p?.title ?? "",
  description: p?.description ?? "",
  role: p?.role ?? "",
  skills: p ? [...p.skills] : [],
  tools: p?.tools.join(", ") ?? "",
  evidenceUrl: p?.evidenceUrl ?? "",
  videoUrl: p?.videoUrl ?? "",
  verifierType: p?.verifierType ?? "employer",
  verifierEmployerId: p?.verifierEmployerId ?? EMPLOYERS[0].id,
  lecturerName: p?.verifierType === "lecturer" ? p.verifierName : "",
  dateCompleted: p?.dateCompleted ?? new Date().toISOString().slice(0, 10),
});

export function ProjectForm({ project, open, onOpenChange }: { project: Project | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const save = useAppStore((s) => s.saveProject);
  const [d, setD] = useState<Draft>(() => fromProject(project ?? undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const submit = () => {
    const e: Record<string, string> = {};
    if (d.title.trim().length < 4) e.title = "Enter a project title.";
    if (d.description.trim().length < 20) e.description = "Describe the project in at least 20 characters.";
    if (d.role.trim().length < 2) e.role = "Describe your role.";
    if (d.skills.length === 0) e.skills = "Choose at least one skill you demonstrated.";
    if (d.evidenceUrl && !isValidUrl(d.evidenceUrl)) e.evidenceUrl = "Enter a full link starting with https://";
    if (d.videoUrl && !isValidUrl(d.videoUrl)) e.videoUrl = "Enter a full link starting with https://";
    if (d.verifierType === "lecturer" && d.lecturerName.trim().length < 3) e.verifier = "Enter the lecturer's name.";
    if (d.dateCompleted > new Date().toISOString().slice(0, 10)) e.date = "The completion date cannot be in the future.";
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Please fix the highlighted fields.");
    const emp = EMPLOYERS.find((x) => x.id === d.verifierEmployerId);
    save({
      id: project?.id,
      title: d.title.trim(),
      description: d.description.trim(),
      role: d.role.trim(),
      skills: d.skills,
      tools: d.tools.split(",").map((t) => t.trim()).filter(Boolean),
      evidenceUrl: d.evidenceUrl.trim(),
      videoUrl: d.videoUrl.trim() || undefined,
      verifierType: d.verifierType,
      verifierEmployerId: d.verifierType === "employer" ? d.verifierEmployerId : undefined,
      verifierName: d.verifierType === "employer" ? emp?.name ?? "" : d.lecturerName.trim(),
      dateCompleted: d.dateCompleted,
      submittedAt: project?.submittedAt,
      verification: project?.verification,
      feedback: project?.feedback,
    });
    toast.success(project ? "Project updated" : "Project added", {
      description: project?.status === "verified" ? "If you changed the title, skills or evidence, it must be verified again." : "Submit it for verification when ready.",
    });
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={project ? "Edit project" : "Add a project"} description="Describe real work. Skills are verified only after review." wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Project title" htmlFor="pf-t" className="sm:col-span-2"><TextInput id="pf-t" value={d.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!errors.title} />{errors.title && <p className="text-xs text-danger">{errors.title}</p>}</Field>
        <Field label="Project description" htmlFor="pf-d" className="sm:col-span-2"><TextArea id="pf-d" value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={600} aria-invalid={!!errors.description} />{errors.description && <p className="text-xs text-danger">{errors.description}</p>}</Field>
        <Field label="My role" htmlFor="pf-r"><TextInput id="pf-r" value={d.role} onChange={(e) => set("role", e.target.value)} placeholder="e.g. Analyst, team of 4" aria-invalid={!!errors.role} />{errors.role && <p className="text-xs text-danger">{errors.role}</p>}</Field>
        <Field label="Date completed" htmlFor="pf-date"><TextInput id="pf-date" type="date" value={d.dateCompleted} onChange={(e) => set("dateCompleted", e.target.value)} aria-invalid={!!errors.date} />{errors.date && <p className="text-xs text-danger">{errors.date}</p>}</Field>
        <Field label="Skills demonstrated" className="sm:col-span-2">
          <div className="flex flex-wrap gap-1.5">
            {SKILLS.map((s) => {
              const on = d.skills.includes(s.id);
              return (
                <button key={s.id} type="button" aria-pressed={on} onClick={() => set("skills", on ? d.skills.filter((x) => x !== s.id) : [...d.skills, s.id])}
                  className={cn("rounded-full border px-2.5 py-1 text-xs", on ? "border-brand-soft/50 bg-brand/20 text-white" : "border-white/12 text-muted-foreground hover:text-white")}>
                  {s.name}
                </button>
              );
            })}
          </div>
          {errors.skills && <p className="text-xs text-danger">{errors.skills}</p>}
        </Field>
        <Field label="Tools and technologies (comma separated)" htmlFor="pf-tools" className="sm:col-span-2"><TextInput id="pf-tools" value={d.tools} onChange={(e) => set("tools", e.target.value)} placeholder="e.g. Google Analytics, Canva" /></Field>
        <Field label="Evidence or project link" htmlFor="pf-url" hint="Without a link, skills stay self-reported." className="sm:col-span-2"><TextInput id="pf-url" value={d.evidenceUrl} onChange={(e) => set("evidenceUrl", e.target.value)} placeholder="https://" aria-invalid={!!errors.evidenceUrl} />{errors.evidenceUrl && <p className="text-xs text-danger">{errors.evidenceUrl}</p>}</Field>
        <Field label="Video link (optional)" htmlFor="pf-vid" hint="A YouTube, Vimeo or .mp4 clip for the Showcase feed." className="sm:col-span-2"><TextInput id="pf-vid" value={d.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} placeholder="https://" aria-invalid={!!errors.videoUrl} />{errors.videoUrl && <p className="text-xs text-danger">{errors.videoUrl}</p>}</Field>
        <Field label="Verifier type" htmlFor="pf-vt">
          <Select id="pf-vt" value={d.verifierType} onChange={(e) => set("verifierType", e.target.value as Draft["verifierType"])}>
            <option value="employer" className="bg-ink-800">Employer or supervisor</option>
            <option value="lecturer" className="bg-ink-800">Lecturer</option>
          </Select>
        </Field>
        {d.verifierType === "employer" ? (
          <Field label="Employer verifier" htmlFor="pf-emp" hint="Nusa Digital Agency is the demo employer.">
            <Select id="pf-emp" value={d.verifierEmployerId} onChange={(e) => set("verifierEmployerId", e.target.value)}>
              {EMPLOYERS.map((e) => <option key={e.id} value={e.id} className="bg-ink-800">{e.name}</option>)}
            </Select>
          </Field>
        ) : (
          <Field label="Lecturer name" htmlFor="pf-lec"><TextInput id="pf-lec" value={d.lecturerName} onChange={(e) => set("lecturerName", e.target.value)} aria-invalid={!!errors.verifier} />{errors.verifier && <p className="text-xs text-danger">{errors.verifier}</p>}</Field>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button className="bg-brand text-white hover:bg-brand/90" onClick={submit}>{project ? "Save changes" : "Add project"}</Button>
      </div>
    </Modal>
  );
}
