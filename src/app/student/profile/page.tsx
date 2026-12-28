"use client";

import { Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CandidateRecord } from "@/components/passport/candidate-record";
import { useStudent } from "@/hooks/use-student";
import { useAppStore } from "@/lib/store";

export default function ShareProfilePage() {
  const { student } = useStudent();
  const update = useAppStore((s) => s.updateStudent);
  const link = typeof window !== "undefined" ? `${window.location.origin}/employer/candidates#${student.id}` : `/employer/candidates#${student.id}`;

  return (
    <>
      <PageHeader eyebrow="Graduate Skills Passport" title="Shareable profile" description="This is what an employer sees: verified skills first, then evidenced, then self-reported, each clearly labelled." />
      <Section className="mb-5">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex flex-1 items-center gap-3 text-sm">
            <Switch checked={student.shareWithEmployers} onCheckedChange={(v) => { update({ shareWithEmployers: v }); toast(v ? "Profile shared with employers" : "Profile hidden from employers"); }} />
            <span>
              <span className="flex items-center gap-1.5 text-white">{student.shareWithEmployers ? <Eye className="size-4" /> : <EyeOff className="size-4" />}{student.shareWithEmployers ? "Visible to employers in the portal" : "Hidden from employers"}</span>
              <span className="text-xs text-muted-foreground">You decide who sees your record. Consent can be withdrawn at any time.</span>
            </span>
          </label>
          <Button
            variant="outline"
            disabled={!student.shareWithEmployers}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                toast.success("Profile link copied", { description: "Prototype link to the employer portal view." });
              } catch {
                toast.error("Could not copy. Select and copy the link manually.");
              }
            }}
          >
            <Copy className="size-4" />Copy profile link
          </Button>
        </div>
        {student.shareWithEmployers && <p className="mt-3 break-all font-mono text-xs text-muted-foreground">{link}</p>}
      </Section>
      <CandidateRecord studentId={student.id} />
      <PrototypeNotice className="mt-5">Prototype preview. No data leaves this browser.</PrototypeNotice>
    </>
  );
}
