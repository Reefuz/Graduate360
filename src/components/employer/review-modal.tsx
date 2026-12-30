"use client";

import { useState } from "react";
import { BadgeCheck, RotateCcw, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Modal, Select, TextArea, TextInput } from "@/components/dashboard/kit";
import { ProjectRecord } from "@/components/passport/skill-profile";
import { useAppStore } from "@/lib/store";
import { COMPETENCY_LABEL, type CompetencyRatings, type Project } from "@/types";

const BLANK: CompetencyRatings = { technical: 0, problemSolving: 0, communication: 0, teamwork: 0, execution: 0 };

/**
 * Verification workflow shared by employers and lecturers:
 * open the evidence, confirm the student's role, rate five competencies, decide.
 */
export function ReviewModal({
  project,
  studentName,
  reviewer,
  organisation,
  open,
  onOpenChange,
}: {
  project: Project | null;
  studentName: string;
  reviewer: string;
  organisation: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const review = useAppStore((s) => s.reviewProject);
  const [ratings, setRatings] = useState<CompetencyRatings>(BLANK);
  const [comment, setComment] = useState("");
  const [name, setName] = useState(reviewer);
  const [checked, setChecked] = useState({ evidence: false, role: false });
  if (!project) return null;

  const complete = Object.values(ratings).every((v) => v > 0);
  const reset = () => { setRatings(BLANK); setComment(""); setChecked({ evidence: false, role: false }); };

  const decide = (decision: "verified" | "changes_requested") => {
    if (decision === "verified") {
      if (!checked.evidence || !checked.role) return toast.error("Confirm you reviewed the evidence and the student's role.");
      if (!complete) return toast.error("Rate all five competencies before verifying.");
    }
    if (comment.trim().length < 10) return toast.error("Add a short comment (10 characters or more).");
    if (name.trim().length < 3) return toast.error("Enter the reviewer's name.");
    review(project.id, decision, { reviewer: name.trim(), organisation, ratings: decision === "verified" ? ratings : BLANK, comment: comment.trim() });
    toast.success(decision === "verified" ? "Skills verified" : "Changes requested", {
      description: decision === "verified" ? `${studentName}'s Skills Passport now shows these skills as verified.` : `${studentName} will see your feedback.`,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }} title={`Review: ${project.title}`} description={`${studentName} · prototype verification by ${organisation}`} wide>
      <div className="grid gap-5">
        <ProjectRecord p={project} />
        <div className="grid gap-2 rounded-2xl border border-white/10 bg-white/4 p-4 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Step 1 · Check the evidence</p>
          {project.evidenceUrl && (
            <a href={project.evidenceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-soft hover:underline"><ExternalLink className="size-3.5" />Open evidence</a>
          )}
          <label className="flex items-center gap-2 text-white/90"><input type="checkbox" className="accent-[#2f6bff]" checked={checked.evidence} onChange={(e) => setChecked({ ...checked, evidence: e.target.checked })} />I reviewed the evidence</label>
          <label className="flex items-center gap-2 text-white/90"><input type="checkbox" className="accent-[#2f6bff]" checked={checked.role} onChange={(e) => setChecked({ ...checked, role: e.target.checked })} />The described role (&quot;{project.role}&quot;) matches what I observed</label>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Step 2 · Competency feedback (1 to 5)</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(COMPETENCY_LABEL) as (keyof CompetencyRatings)[]).map((k) => (
              <Field key={k} label={COMPETENCY_LABEL[k]} htmlFor={`rt-${k}`}>
                <Select id={`rt-${k}`} value={ratings[k]} onChange={(e) => setRatings({ ...ratings, [k]: Number(e.target.value) })}>
                  <option value={0} className="bg-ink-800">Choose a rating</option>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n} className="bg-ink-800">{n} · {["Not yet", "Developing", "Meets expectations", "Strong", "Exceptional"][n - 1]}</option>)}
                </Select>
              </Field>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
          <Field label="Reviewer name" htmlFor="rv-name"><TextInput id="rv-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Comment for the student" htmlFor="rv-c"><TextArea id="rv-c" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What was done well, and what is missing?" /></Field>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
          <Button variant="outline" onClick={() => decide("changes_requested")}><RotateCcw className="size-4" />Request changes</Button>
          <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => decide("verified")}><BadgeCheck className="size-4" />Verify skills</Button>
        </div>
      </div>
    </Modal>
  );
}
