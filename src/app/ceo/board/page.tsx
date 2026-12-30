"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Circle } from "lucide-react";
import { Section } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { CeoTopBar, KpiCard, SkillsGapBars, ViewAll } from "@/components/ceo/ceo-parts";
import { AlertSummary, AlertWorkflowModal } from "@/components/ceo/risk-workflow";
import { OwnIdeaPanel } from "@/components/ceo/own-idea";
import { DashboardParts } from "@/components/ceo/dashboard-parts";
import { useCeo } from "@/hooks/use-ceo";
import { skillName } from "@/data/institution";
import { verifiedCoverage } from "@/lib/passport";
import { programmeName } from "@/lib/metrics";

export default function CeoBoard() {
  const c = useCeo();
  const [openId, setOpenId] = useState<string | null>(null);
  const top = c.alerts[0];
  const open = c.alerts.find((a) => a.alert.id === openId) ?? null;
  const scope = c.students.filter((s) => c.programmeId === "all" || s.programmeId === c.programmeId);
  const rows = c.projects
    .filter((p) => scope.some((s) => s.id === p.studentId))
    .sort((a, b) => (a.status === "verified" ? -1 : 1) - (b.status === "verified" ? -1 : 1))
    .slice(0, 5);
  // "Previous" coverage is not tracked per period in this prototype.
  const cov = verifiedCoverage(c.students, c.projects, c.programmeId);

  return (
    <div className="grid grid-cols-1 gap-5">
      <CeoTopBar title="Five-part board" />
      <SampleBadge className="-mt-2 self-start justify-self-start" />

      {/* Row 1 */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard part="A" label="Degree-job alignment" value={c.now.matchRate} previous={c.before?.matchRate} prevYear={c.prev} />
        <KpiCard part="A" label="Feel ready for work" value={c.now.readyRate} previous={c.before?.readyRate} prevYear={c.prev} />
        <KpiCard part="Your measure" label="Verified skills coverage" value={cov.verifiedPct} hint={`${cov.verified} of ${cov.total} claimed skills verified across ${cov.students} Skills Passport${cov.students === 1 ? "" : "s"}. Updates when employers or lecturers verify.`} />
        <KpiCard part="Your measure" label="Graduates reporting degree-to-job mismatch" value={c.now.mismatchRate} previous={c.before?.mismatchRate} prevYear={c.prev} higherIsBetter={false} hint="Share of employed graduates whose job does not use their degree." />
      </div>

      {/* Row 2 */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title={<><span className="font-mono text-sand">B.</span> Skills gap</>} description={programmeName(c.programmeId)} action={<><SampleBadge /><ViewAll href="/ceo/skills">Details</ViewAll></>}>
          <SkillsGapBars rows={c.gap} />
        </Section>
        <Section title={<><span className="font-mono text-sand">C.</span> Hidden risk alert</>} action={<ViewAll href="/ceo/risks">All alerts</ViewAll>}>
          {top ? <AlertSummary item={top} onOpen={() => setOpenId(top.alert.id)} compact /> : <p className="text-sm text-muted-foreground">No alert for this programme.</p>}
        </Section>
      </div>

      {/* Row 3 */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title={<><span className="font-mono text-sand">D.</span> Student skills record</>} description="What can this person really do?" action={<><SampleBadge /><ViewAll href="/employer/candidates">Employer view</ViewAll></>}>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No Skills Passport projects for this programme yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b border-white/8"><th className="py-2 pr-2 font-medium">Project</th><th className="px-2 py-2 font-medium">My role</th><th className="px-2 py-2 font-medium">Skills</th><th className="py-2 pl-2 font-medium">Verified by</th></tr>
                </thead>
                <tbody className="divide-y divide-white/6 align-top">
                  {rows.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-2 text-white">{p.title}<p className="text-[11px] text-muted-foreground">{c.students.find((s) => s.id === p.studentId)?.name}</p></td>
                      <td className="px-2 py-2.5 text-xs text-white/85">{p.role}</td>
                      <td className="px-2 py-2.5 text-xs text-white/85">{p.skills.map(skillName).join(", ")}</td>
                      <td className="py-2.5 pl-2 text-xs">
                        {p.status === "verified" && p.verification ? (
                          <span className="flex items-start gap-1 text-positive"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />{p.verification.reviewer}{p.verification.sample && <span className="text-sand"> (sample)</span>}</span>
                        ) : p.status === "pending" ? (
                          <span className="flex items-center gap-1 text-caution"><Clock className="size-3.5" />Pending: {p.verifierName}</span>
                        ) : (
                          <span className="flex items-center gap-1 text-muted-foreground"><Circle className="size-3.5" />Not verified</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        <Section title={<><span className="font-mono text-sand">E.</span> Your own idea</>} description="Team-defined. Configure it to show your Living Lab experiment.">
          <OwnIdeaPanel />
        </Section>
      </div>

      <Section title="Dashboard parts and stakeholder questions" description="Each part of the dashboard exists to answer one question for one audience.">
        <DashboardParts />
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/ceo/loop" className="text-sm font-medium text-brand-soft hover:underline">See how these parts support the feedback loop</Link>
      </div>
      <AlertWorkflowModal item={open} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}
