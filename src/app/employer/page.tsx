"use client";

import Link from "next/link";
import { Inbox, BadgeCheck, Users, ListChecks, ArrowRight } from "lucide-react";
import { Section, StatCard, StatusBadge } from "@/components/dashboard/kit";
import { PageHeader } from "@/components/dashboard/page-header";
import { useAppStore, CURRENT_EMPLOYER_ID } from "@/lib/store";
import { EMPLOYER_BY_ID, PROGRAMME_BY_ID, skillName } from "@/data/institution";
import { PROJECT_STATUS_LABEL } from "@/types";

export default function EmployerDashboard() {
  const { projects, students, requirements } = useAppStore((s) => s);
  const me = EMPLOYER_BY_ID[CURRENT_EMPLOYER_ID];
  const mine = projects.filter((p) => p.verifierType === "employer" && p.verifierEmployerId === CURRENT_EMPLOYER_ID);
  const pending = mine.filter((p) => p.status === "pending");
  const verifiedByUs = mine.filter((p) => p.status === "verified" && p.verification && !p.verification.sample);
  const myReqs = requirements.filter((r) => r.employerId === CURRENT_EMPLOYER_ID);
  const shared = students.filter((s) => s.shareWithEmployers);
  const name = (id: string) => students.find((s) => s.id === id)?.name ?? "Student";

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader className="mb-0" eyebrow="Employer · Verification" title={me.name} description={`Review real student work, verify the skills it shows, and tell the university which competencies you find hard to hire. ${me.name} is a fictional sample employer, not a partner of any institution.`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Verification requests waiting" value={pending.length} icon={Inbox} tone="caution" />
        <StatCard label="Projects you have verified" value={verifiedByUs.length} icon={BadgeCheck} tone="positive" sub="Made in this prototype session" />
        <StatCard label="Skills records shared with you" value={shared.length} icon={Users} />
        <StatCard label="Your industry requirements" value={myReqs.length} icon={ListChecks} tone="sand" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Verification requests" action={<Link href="/employer/requests" className="text-xs font-medium text-brand-soft hover:underline">Review requests</Link>}>
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">No requests yet.</p>
          ) : (
            <ul className="divide-y divide-white/8">
              {mine.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{p.title}</p>
                    <p className="text-xs text-muted-foreground">{name(p.studentId)} · {p.skills.map(skillName).join(", ")}</p>
                  </div>
                  <StatusBadge status={p.status} label={PROJECT_STATUS_LABEL[p.status]} />
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Industry-required skills you have shared" description="These feed the university's skills gap intelligence." action={<Link href="/employer/requirements" className="text-xs font-medium text-brand-soft hover:underline">Edit requirements</Link>}>
          <ul className="grid gap-2">
            {myReqs.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
                <span className="text-white">{skillName(r.skillId)} <span className="font-mono text-xs text-muted-foreground">level {r.level}</span></span>
                <span className="text-xs text-muted-foreground">{r.programmeIds.map((p) => PROGRAMME_BY_ID[p]?.short).join(", ")}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Transcript or verified skills record?" description="See the difference for the same candidate.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/4 p-4 text-sm">
            <p className="font-semibold text-white">A transcript tells you</p>
            <ul className="mt-2 grid gap-1 text-muted-foreground"><li>• Which courses were taken</li><li>• The grade awarded</li><li>• Nothing about the work produced or who saw it</li></ul>
          </div>
          <div className="rounded-xl border border-brand/40 bg-white/[0.03] p-4 text-sm">
            <p className="font-semibold text-white">A verified skills record tells you</p>
            <ul className="mt-2 grid gap-1 text-muted-foreground"><li>• What the person built and their role</li><li>• Evidence you can open</li><li>• Who verified it, with competency ratings</li></ul>
          </div>
        </div>
        <Link href="/employer/candidates" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-soft hover:underline">Compare on a candidate <ArrowRight className="size-4" /></Link>
      </Section>

    </div>
  );
}
