"use client";

import { useState } from "react";
import { Inbox, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Segmented } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ProjectRecord } from "@/components/passport/skill-profile";
import { ReviewModal } from "@/components/employer/review-modal";
import { useAppStore, CURRENT_EMPLOYER_ID } from "@/lib/store";
import { EMPLOYER_BY_ID } from "@/data/institution";
import { PERSONAS } from "@/data/personas";

export default function RequestsPage() {
  const { projects, students } = useAppStore((s) => s);
  const [tab, setTab] = useState<"pending" | "reviewed">("pending");
  const [openId, setOpenId] = useState<string | null>(null);
  const mine = projects.filter((p) => p.verifierType === "employer" && p.verifierEmployerId === CURRENT_EMPLOYER_ID);
  const pending = mine.filter((p) => p.status === "pending");
  const reviewed = mine.filter((p) => p.status === "verified" || p.status === "changes_requested");
  const list = tab === "pending" ? pending : reviewed;
  const open = projects.find((p) => p.id === openId) ?? null;
  const name = (id: string) => students.find((s) => s.id === id)?.name ?? "Student";

  return (
    <>
      <PageHeader eyebrow="Employer Verification Portal" title="Verification requests" description="Open the evidence, confirm the student's role, rate five competencies, then verify or request changes. Nothing is verified until you complete a review." />
      <Segmented className="mb-4" value={tab} onChange={setTab} options={[{ value: "pending", label: "Waiting for review", count: pending.length }, { value: "reviewed", label: "Reviewed", count: reviewed.length }]} />
      {list.length === 0 ? (
        <EmptyState icon={Inbox} title={tab === "pending" ? "No requests waiting" : "Nothing reviewed yet"} body={tab === "pending" ? "When a student submits a project naming Nusa Digital Agency as verifier, it appears here." : undefined} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p) => (
            <ProjectRecord
              key={p.id}
              p={p}
              showStudent={name(p.studentId)}
              actions={p.status === "pending" ? <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => setOpenId(p.id)}><Eye className="size-3.5" />Start review</Button> : undefined}
            />
          ))}
        </div>
      )}
      <PrototypeNotice className="mt-5">Prototype verification. Reviews recorded here are demonstration actions, not real employer endorsements.</PrototypeNotice>
      <ReviewModal project={open} studentName={open ? name(open.studentId) : ""} reviewer={PERSONAS.employer.name} organisation={EMPLOYER_BY_ID[CURRENT_EMPLOYER_ID].name} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </>
  );
}
