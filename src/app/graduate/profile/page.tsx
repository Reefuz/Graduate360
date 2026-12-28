"use client";

import { useRef, useState } from "react";
import { Camera, FileText, Plus, Trash2, Upload, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar, Field, LevelSelect, Meter, Pill, Section, Select, TextArea, TextInput } from "@/components/dashboard/kit";
import { useMe, useReadiness } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { profileCompletion, universityName } from "@/lib/selectors";
import { CATEGORIES, FIELDS, SKILLS, SKILL_BY_ID } from "@/data/catalogue";
import { EDUCATION_LABEL, LOCATIONS, type EducationLevel, type Level, type Location } from "@/types";
import { cn } from "@/lib/utils";

/** Downscale an image to a small square data URL so it fits in localStorage. */
function resizeImage(file: File, size = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        const s = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function GraduateProfilePage() {
  const me = useMe();
  const readiness = useReadiness();
  const universities = useAppStore((s) => s.universities);
  const update = useAppStore((s) => s.updateGraduate);
  const setSkill = useAppStore((s) => s.setSkill);
  const removeSkill = useAppStore((s) => s.removeSkill);
  const completion = profileCompletion(me);

  const [form, setForm] = useState({
    name: me.name,
    location: me.location,
    bio: me.bio ?? "",
    expectedSalary: String(me.expectedSalary),
    level: me.level,
    fieldId: me.fieldId,
    cgpa: String(me.cgpa),
    graduationYear: String(me.graduationYear),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newSkill, setNewSkill] = useState("");
  const [newLevel, setNewLevel] = useState<Level>(3);
  const photoRef = useRef<HTMLInputElement>(null);
  const resumeRef = useRef<HTMLInputElement>(null);

  const save = () => {
    const e: Record<string, string> = {};
    const cgpa = Number(form.cgpa);
    const salary = Number(form.expectedSalary);
    const year = Number(form.graduationYear);
    if (form.name.trim().length < 3) e.name = "Enter your full name.";
    if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 4) e.cgpa = "CGPA must be between 0.00 and 4.00.";
    if (!Number.isFinite(salary) || salary < 1000 || salary > 30000) e.expectedSalary = "Enter a monthly amount between RM 1,000 and RM 30,000.";
    if (!Number.isInteger(year) || year < 2000 || year > 2027) e.graduationYear = "Enter a year between 2000 and 2027.";
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    update({
      name: form.name.trim(),
      location: form.location as Location,
      bio: form.bio.trim(),
      expectedSalary: Math.round(salary),
      level: form.level as EducationLevel,
      fieldId: form.fieldId,
      cgpa: Math.round(cgpa * 100) / 100,
      graduationYear: year,
    });
    toast.success("Profile saved", { description: "Job matches and your readiness score have been recalculated." });
  };

  const toggleInterest = (id: string) => {
    const next = me.interests.includes(id) ? me.interests.filter((x) => x !== id) : [...me.interests, id];
    update({ interests: next });
  };

  const onPhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose a PNG or JPG image.");
    if (file.size > 3 * 1024 * 1024) return toast.error("Image must be 3 MB or smaller.");
    try {
      update({ avatar: await resizeImage(file) });
      toast.success("Profile photo updated");
    } catch {
      toast.error("That image could not be read.");
    }
  };

  const onResume = (file?: File) => {
    if (!file) return;
    const ok = /\.(pdf|docx?)$/i.test(file.name);
    if (!ok) return toast.error("Resume must be a PDF or Word document.");
    if (file.size > 5 * 1024 * 1024) return toast.error("Resume must be 5 MB or smaller.");
    update({ resumeName: file.name });
    toast.success("Resume uploaded", { description: "Prototype: only the file name is stored in this browser." });
  };

  const skillIds = Object.keys(me.skills);
  const available = SKILLS.filter((s) => !skillIds.includes(s.id));
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <PageHeader
        eyebrow="Graduate profile"
        title="Your profile"
        description="One profile powers job matching, skill gap analysis, your readiness score and what employers and your university see."
        actions={
          <Button className="bg-brand text-white hover:bg-brand/90" onClick={save}>
            <Save className="size-4" /> Save changes
          </Button>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="grid gap-5">
          <Section title="Personal details">
            <div className="mb-5 flex items-center gap-4">
              <Avatar name={me.name} src={me.avatar} size={72} />
              <div className="flex flex-wrap gap-2">
                <input ref={photoRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
                <Button variant="outline" size="sm" onClick={() => photoRef.current?.click()}>
                  <Camera className="size-4" /> {me.avatar ? "Change photo" : "Upload photo"}
                </Button>
                {me.avatar && (
                  <Button variant="ghost" size="sm" onClick={() => update({ avatar: undefined })}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="name">
                <TextInput id="name" value={form.name} onChange={set("name")} aria-invalid={!!errors.name} />
                {errors.name && <p className="text-xs text-danger">{errors.name}</p>}
              </Field>
              <Field label="Preferred location" htmlFor="loc">
                <Select id="loc" value={form.location} onChange={set("location")}>
                  {LOCATIONS.map((l) => <option key={l} className="bg-ink-800">{l}</option>)}
                </Select>
              </Field>
              <Field label="Expected monthly salary (RM)" htmlFor="exp">
                <TextInput id="exp" inputMode="numeric" value={form.expectedSalary} onChange={set("expectedSalary")} aria-invalid={!!errors.expectedSalary} />
                {errors.expectedSalary && <p className="text-xs text-danger">{errors.expectedSalary}</p>}
              </Field>
              <Field label="Email" hint="Demo address. Not editable.">
                <TextInput value={me.email} disabled />
              </Field>
              <Field label="About you" htmlFor="bio" className="sm:col-span-2">
                <TextArea id="bio" value={form.bio} onChange={set("bio")} maxLength={400} />
              </Field>
            </div>
          </Section>

          <Section title="Academic qualification" description={universityName({ universities }, me.universityId)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Programme" hint="Set by your university record.">
                <TextInput value={me.programme} disabled />
              </Field>
              <Field label="Qualification level" htmlFor="lvl">
                <Select id="lvl" value={form.level} onChange={set("level")}>
                  {(Object.keys(EDUCATION_LABEL) as EducationLevel[]).map((l) => <option key={l} value={l} className="bg-ink-800">{EDUCATION_LABEL[l]}</option>)}
                </Select>
              </Field>
              <Field label="Field of study" htmlFor="field">
                <Select id="field" value={form.fieldId} onChange={set("fieldId")}>
                  {FIELDS.map((f) => <option key={f.id} value={f.id} className="bg-ink-800">{f.name}</option>)}
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="CGPA" htmlFor="cgpa">
                  <TextInput id="cgpa" inputMode="decimal" value={form.cgpa} onChange={set("cgpa")} aria-invalid={!!errors.cgpa} />
                </Field>
                <Field label="Graduation year" htmlFor="year">
                  <TextInput id="year" inputMode="numeric" value={form.graduationYear} onChange={set("graduationYear")} aria-invalid={!!errors.graduationYear} />
                </Field>
              </div>
              {(errors.cgpa || errors.graduationYear) && <p className="text-xs text-danger sm:col-span-2">{errors.cgpa ?? errors.graduationYear}</p>}
            </div>
          </Section>

          <Section title="Skills" description="Changes save instantly and recalculate matching, skill gaps and readiness across the platform.">
            <div className="grid gap-2">
              {(["technical", "soft"] as const).map((type) => (
                <div key={type}>
                  <p className="mb-2 mt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{type === "technical" ? "Technical skills" : "Soft skills"}</p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {skillIds
                      .filter((id) => SKILL_BY_ID[id]?.type === type)
                      .map((id) => (
                        <li key={id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2">
                          <span className="min-w-0 flex-1 truncate text-sm text-white">{SKILL_BY_ID[id].name}</span>
                          <LevelSelect ariaLabel={`${SKILL_BY_ID[id].name} proficiency`} value={me.skills[id]} onChange={(l) => { setSkill(id, l, "profile"); toast.success(`${SKILL_BY_ID[id].name} set to level ${l}`); }} />
                          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${SKILL_BY_ID[id].name}`} onClick={() => { removeSkill(id); toast(`${SKILL_BY_ID[id].name} removed`); }}>
                            <Trash2 className="size-3.5" />
                          </Button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-white/10 pt-4">
              <Field label="Add a skill" htmlFor="newskill" className="min-w-48 flex-1">
                <Select id="newskill" value={newSkill} onChange={(e) => setNewSkill(e.target.value)}>
                  <option value="" className="bg-ink-800">Choose a skill</option>
                  {available.map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name} ({s.type})</option>)}
                </Select>
              </Field>
              <LevelSelect ariaLabel="New skill proficiency" value={newLevel} onChange={setNewLevel} />
              <Button
                variant="outline"
                disabled={!newSkill}
                onClick={() => {
                  setSkill(newSkill, newLevel, "profile");
                  toast.success(`${SKILL_BY_ID[newSkill].name} added`);
                  setNewSkill("");
                }}
              >
                <Plus className="size-4" /> Add
              </Button>
            </div>
          </Section>
        </div>

        <div className="grid content-start gap-5">
          <Section title="Profile strength">
            <p className="flex justify-between text-sm text-muted-foreground">Completion <span className="font-mono text-white">{completion.percent}%</span></p>
            <Meter value={completion.percent} tone="sand" className="mt-2" label="Profile completion" />
            {completion.missing.length > 0 && (
              <ul className="mt-3 grid gap-1 text-xs text-muted-foreground">
                {completion.missing.map((m) => <li key={m}>• Add {m.toLowerCase()}</li>)}
              </ul>
            )}
            <div className="mt-4 rounded-xl border border-white/10 bg-white/4 p-3">
              <p className="text-xs text-muted-foreground">Readiness score (live)</p>
              <p className="font-mono text-2xl font-semibold text-white">{readiness.overall}<span className="text-sm text-muted-foreground">/100</span></p>
            </div>
          </Section>

          <Section title="Resume" description="PDF or Word, up to 5 MB.">
            <input ref={resumeRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => onResume(e.target.files?.[0])} />
            {me.resumeName ? (
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/4 p-3">
                <FileText className="size-5 shrink-0 text-brand-soft" />
                <span className="min-w-0 flex-1 truncate text-sm text-white">{me.resumeName}</span>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No resume uploaded.</p>
            )}
            <div className="mt-3 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => resumeRef.current?.click()}>
                <Upload className="size-4" /> {me.resumeName ? "Replace" : "Upload"}
              </Button>
              {me.resumeName && (
                <Button variant="ghost" size="sm" onClick={() => { update({ resumeName: undefined }); toast("Resume removed"); }}>
                  Remove
                </Button>
              )}
            </div>
          </Section>

          <Section title="Career interests" description="Used for the 10% interest component of matching.">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const on = me.interests.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleInterest(c.id)}
                    className={cn("rounded-full border px-3 py-1 text-xs transition-colors", on ? "border-sand/40 bg-sand/15 text-sand" : "border-white/12 text-muted-foreground hover:text-white")}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Visibility">
            <label className="flex items-start justify-between gap-3 text-sm">
              <span>
                <span className="block text-white">Visible to employers</span>
                <span className="text-xs text-muted-foreground">Employers can find you in candidate discovery.</span>
              </span>
              <Switch checked={me.discoverable} onCheckedChange={(v) => { update({ discoverable: v }); toast(v ? "Employers can now discover your profile" : "Hidden from candidate discovery"); }} />
            </label>
            <div className="mt-3"><Pill tone={me.discoverable ? "positive" : "neutral"}>{me.discoverable ? "Discoverable" : "Hidden"}</Pill></div>
          </Section>
        </div>
      </div>
    </>
  );
}
