"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, LevelSelect, Modal, Select, TextArea, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { CATEGORIES, FIELDS, SKILLS, SKILL_BY_ID } from "@/data/catalogue";
import { EDUCATION_LABEL, EMPLOYMENT_TYPES, INDUSTRIES, LOCATIONS, type EducationLevel, type EmploymentType, type Industry, type Job, type Level, type Location, type Requirement } from "@/types";

interface FormState {
  title: string;
  department: string;
  industry: Industry;
  categoryId: string;
  location: Location;
  employmentType: EmploymentType;
  salaryMin: string;
  salaryMax: string;
  minEducation: EducationLevel;
  fieldIds: string[];
  minExperienceMonths: string;
  description: string;
  requirements: Requirement[];
  status: Job["status"];
}

const blank = (industry: Industry): FormState => ({
  title: "",
  department: "",
  industry,
  categoryId: "data",
  location: "Kuala Lumpur",
  employmentType: "Full-time",
  salaryMin: "3500",
  salaryMax: "4500",
  minEducation: "bachelor",
  fieldIds: [],
  minExperienceMonths: "0",
  description: "",
  requirements: [],
  status: "published",
});

/** Data Analyst template so stakeholders can publish a realistic vacancy in one click. */
const TEMPLATE: Partial<FormState> = {
  title: "Data Analyst",
  department: "Data & Insights",
  categoryId: "data",
  salaryMin: "3800",
  salaryMax: "4800",
  fieldIds: ["data-science", "business-analytics", "it"],
  minExperienceMonths: "0",
  description: "Build SQL queries and Power BI dashboards that help our clients track sales and operations.",
  requirements: [
    { skillId: "sql", level: 4, importance: "required" },
    { skillId: "powerbi", level: 4, importance: "required" },
    { skillId: "excel", level: 3, importance: "required" },
    { skillId: "communication", level: 3, importance: "required" },
    { skillId: "python", level: 2, importance: "preferred" },
  ],
};

export function VacancyForm({ job, open, onOpenChange, industry }: { job: Job | null; open: boolean; onOpenChange: (o: boolean) => void; industry: Industry }) {
  const saveJob = useAppStore((s) => s.saveJob);
  const [f, setF] = useState<FormState>(() =>
    job
      ? {
          ...job,
          salaryMin: String(job.salaryMin),
          salaryMax: String(job.salaryMax),
          minExperienceMonths: String(job.minExperienceMonths),
          requirements: job.requirements.map((r) => ({ ...r })),
          fieldIds: [...job.fieldIds],
        }
      : blank(industry),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [addSkill, setAddSkill] = useState("");

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((x) => ({ ...x, [k]: v }));
  const used = f.requirements.map((r) => r.skillId);

  const submit = (status: Job["status"]) => {
    const e: Record<string, string> = {};
    const min = Number(f.salaryMin);
    const max = Number(f.salaryMax);
    const exp = Number(f.minExperienceMonths);
    if (f.title.trim().length < 3) e.title = "Enter a job title.";
    if (f.department.trim().length < 2) e.department = "Enter a department.";
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 1000 || max > 50000) e.salary = "Enter a monthly range between RM 1,000 and RM 50,000.";
    else if (min > max) e.salary = "Minimum salary cannot exceed maximum.";
    if (!Number.isInteger(exp) || exp < 0 || exp > 120) e.exp = "Enter 0 to 120 months.";
    if (f.requirements.filter((r) => SKILL_BY_ID[r.skillId]?.type === "technical").length === 0) e.skills = "Add at least one required technical skill.";
    if (f.description.trim().length < 20) e.description = "Describe the role in at least 20 characters.";
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Please fix the highlighted fields.");
    saveJob({
      id: job?.id,
      title: f.title.trim(),
      department: f.department.trim(),
      industry: f.industry,
      categoryId: f.categoryId,
      location: f.location,
      employmentType: f.employmentType,
      salaryMin: Math.round(min),
      salaryMax: Math.round(max),
      minEducation: f.minEducation,
      fieldIds: f.fieldIds,
      minExperienceMonths: exp,
      description: f.description.trim(),
      requirements: f.requirements,
      status,
    });
    toast.success(job ? "Vacancy updated" : status === "published" ? "Vacancy published" : "Draft saved", {
      description: status === "published" ? "It is live in the graduate marketplace and in university demand analytics." : undefined,
    });
    onOpenChange(false);
  };

  const skillRows = (type: "technical" | "soft") => (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Required {type} skills</p>
      <ul className="grid gap-2">
        {f.requirements
          .filter((r) => SKILL_BY_ID[r.skillId]?.type === type)
          .map((r) => (
            <li key={r.skillId} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2">
              <span className="min-w-28 flex-1 text-sm text-white">{SKILL_BY_ID[r.skillId].name}</span>
              <LevelSelect ariaLabel={`${SKILL_BY_ID[r.skillId].name} required level`} value={r.level} onChange={(l: Level) => set("requirements", f.requirements.map((x) => (x.skillId === r.skillId ? { ...x, level: l } : x)))} />
              <Select aria-label="Importance" value={r.importance} onChange={(e) => set("requirements", f.requirements.map((x) => (x.skillId === r.skillId ? { ...x, importance: e.target.value as Requirement["importance"] } : x)))} className="h-8 w-28 text-xs">
                <option value="required" className="bg-ink-800">Required</option>
                <option value="preferred" className="bg-ink-800">Preferred</option>
              </Select>
              <Button variant="ghost" size="icon-sm" aria-label={`Remove ${SKILL_BY_ID[r.skillId].name}`} onClick={() => set("requirements", f.requirements.filter((x) => x.skillId !== r.skillId))}><Trash2 className="size-3.5" /></Button>
            </li>
          ))}
      </ul>
    </div>
  );

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={job ? `Edit ${job.title}` : "Create vacancy"} description="Published vacancies appear in the graduate marketplace and update university industry-demand analytics." wide>
      <div className="grid gap-4">
        {!job && (
          <button type="button" onClick={() => setF((x) => ({ ...x, ...TEMPLATE }))} className="justify-self-start text-xs font-medium text-brand-soft hover:underline">
            Fill with a Data Analyst example
          </button>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Job title" htmlFor="vt"><TextInput id="vt" value={f.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!errors.title} />{errors.title && <p className="text-xs text-danger">{errors.title}</p>}</Field>
          <Field label="Department" htmlFor="vd"><TextInput id="vd" value={f.department} onChange={(e) => set("department", e.target.value)} aria-invalid={!!errors.department} />{errors.department && <p className="text-xs text-danger">{errors.department}</p>}</Field>
          <Field label="Location" htmlFor="vl"><Select id="vl" value={f.location} onChange={(e) => set("location", e.target.value as Location)}>{LOCATIONS.map((l) => <option key={l} className="bg-ink-800">{l}</option>)}</Select></Field>
          <Field label="Employment type" htmlFor="ve"><Select id="ve" value={f.employmentType} onChange={(e) => set("employmentType", e.target.value as EmploymentType)}>{EMPLOYMENT_TYPES.map((t) => <option key={t} className="bg-ink-800">{t}</option>)}</Select></Field>
          <Field label="Industry" htmlFor="vi"><Select id="vi" value={f.industry} onChange={(e) => set("industry", e.target.value as Industry)}>{INDUSTRIES.map((t) => <option key={t} className="bg-ink-800">{t}</option>)}</Select></Field>
          <Field label="Career category" htmlFor="vc"><Select id="vc" value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}>{CATEGORIES.map((c) => <option key={c.id} value={c.id} className="bg-ink-800">{c.name}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Salary min (RM)" htmlFor="vmin"><TextInput id="vmin" inputMode="numeric" value={f.salaryMin} onChange={(e) => set("salaryMin", e.target.value)} aria-invalid={!!errors.salary} /></Field>
            <Field label="Salary max (RM)" htmlFor="vmax"><TextInput id="vmax" inputMode="numeric" value={f.salaryMax} onChange={(e) => set("salaryMax", e.target.value)} aria-invalid={!!errors.salary} /></Field>
            {errors.salary && <p className="col-span-2 text-xs text-danger">{errors.salary}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minimum education" htmlFor="vedu"><Select id="vedu" value={f.minEducation} onChange={(e) => set("minEducation", e.target.value as EducationLevel)}>{(Object.keys(EDUCATION_LABEL) as EducationLevel[]).map((l) => <option key={l} value={l} className="bg-ink-800">{EDUCATION_LABEL[l]}</option>)}</Select></Field>
            <Field label="Experience (months)" htmlFor="vexp"><TextInput id="vexp" inputMode="numeric" value={f.minExperienceMonths} onChange={(e) => set("minExperienceMonths", e.target.value)} aria-invalid={!!errors.exp} /></Field>
            {errors.exp && <p className="col-span-2 text-xs text-danger">{errors.exp}</p>}
          </div>
        </div>

        <Field label="Academic requirements: relevant fields of study" hint="Leave empty to accept any field.">
          <div className="flex flex-wrap gap-1.5">
            {FIELDS.map((fl) => {
              const on = f.fieldIds.includes(fl.id);
              return (
                <button key={fl.id} type="button" aria-pressed={on} onClick={() => set("fieldIds", on ? f.fieldIds.filter((x) => x !== fl.id) : [...f.fieldIds, fl.id])}
                  className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-sand/40 bg-sand/15 text-sand" : "border-white/12 text-muted-foreground hover:text-white"}`}>
                  {fl.name}
                </button>
              );
            })}
          </div>
        </Field>

        {skillRows("technical")}
        {skillRows("soft")}
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Add skill requirement" htmlFor="vaddskill" className="min-w-48 flex-1">
            <Select id="vaddskill" value={addSkill} onChange={(e) => setAddSkill(e.target.value)}>
              <option value="" className="bg-ink-800">Choose a skill</option>
              {SKILLS.filter((s) => !used.includes(s.id)).map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name} ({s.type})</option>)}
            </Select>
          </Field>
          <Button variant="outline" disabled={!addSkill} onClick={() => { set("requirements", [...f.requirements, { skillId: addSkill, level: 3, importance: "required" }]); setAddSkill(""); }}>
            <Plus className="size-4" /> Add
          </Button>
        </div>
        {errors.skills && <p className="text-xs text-danger">{errors.skills}</p>}

        <Field label="Job description" htmlFor="vdesc">
          <TextArea id="vdesc" value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={1200} aria-invalid={!!errors.description} />
          {errors.description && <p className="text-xs text-danger">{errors.description}</p>}
        </Field>

        <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="outline" onClick={() => submit("draft")}>Save as draft</Button>
          <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => submit(job?.status === "paused" ? "paused" : "published")}>
            {job ? "Save changes" : "Publish vacancy"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
