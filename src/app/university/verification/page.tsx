"use client";

import { useState } from "react";
import { BadgeCheck, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Segmented } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { ProjectRecord } from "@/components/passport/skill-profile";
import { ReviewModal } from "@/components/employer/review-modal";
import { useAppStore } from "@/lib/store";

export default function LecturerVerificationPage() {
  const { projects, students } = useAppStore((s) => s);
  const [tab, setTab] = useState<"pending" | "reviewed">("pending");
  const [openId, setOpenId] = useState<string | null>(null);
  const lecturer = projects.filter((p) => p.verifierType === "lecturer");
  const pending = lecturer.filter((p) => p.status === "pending");
  const reviewed = lecturer.filter((p) => p.status === "verified" || p.status === "changes_requested");
  const list = tab === "pending" ? pending : reviewed;
  const open = projects.find((p) => p.id === openId) ?? null;
  const name = (id: string) => students.find((s) => s.id === id)?.name ?? "Student";

  return (
    <>
      <PageHeader
        eyebrow="Lecturer verification"
        title="Lecturer verification"
        description="Projects that name a lecturer as verifier."
      />
      <Segmented className="mb-4" value={tab} onChange={setTab} options={[{ value: "pending", label: "Waiting", count: pending.length }, { value: "reviewed", label: "Reviewed", count: reviewed.length }]} />
      {list.length === 0 ? (
        <EmptyState icon={BadgeCheck} title={tab === "pending" ? "No lecturer requests waiting" : "Nothing reviewed yet"} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p) => (
            <ProjectRecord key={p.id} p={p} showStudent={name(p.studentId)} actions={p.status === "pending" ? <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => setOpenId(p.id)}><Eye className="size-3.5" />Review as {p.verifierName}</Button> : undefined} />
          ))}
        </div>
      )}
      <PrototypeNotice className="mt-5">Demo only. No real lecturer reviewed these.</PrototypeNotice>
      <ReviewModal key={open?.id} project={open} studentName={open ? name(open.studentId) : ""} reviewer={open?.verifierName ?? ""} organisation="Sample University (lecturer)" open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </>
  );
}
