"use client";

import { useState } from "react";
import { Building2, Handshake, Briefcase, GraduationCap, FolderKanban, BookOpen, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Modal, Pill, Section, Segmented, StatCard, StatusBadge } from "@/components/dashboard/kit";
import { ProposePartnershipModal, PartnershipList } from "@/components/shared/partnership";
import { useUniversityData } from "@/hooks/use-university";
import { useAppStore } from "@/lib/store";
import { isEmployerLive, isJobVisible, isOpportunityVisible } from "@/lib/selectors";
import { skillName } from "@/data/catalogue";
import { formatRMRange, timeAgo } from "@/lib/format";
import { OPPORTUNITY_LABEL, type Employer, type OpportunityType } from "@/types";

export default function CollaborationPage() {
  const { university, graduates, partnerships, employers, jobs, opportunities, opportunityApplications, programmes, enrolments } = useUniversityData();
  const activity = useAppStore((s) => s.activity);
  const [tab, setTab] = useState<"companies" | "opportunities" | "activity">("companies");
  const [propose, setPropose] = useState<string | null>(null);
  const [req, setReq] = useState<Employer | null>(null);
  const [now] = useState(() => Date.now());

  const mine = partnerships.filter((p) => p.universityId === university.id);
  const companies = employers.filter(isEmployerLive);
  const opps = opportunities.filter((o) => isOpportunityVisible(o, employers));
  const gradIds = new Set(graduates.map((g) => g.id));
  const byType = (t: OpportunityType) => opps.filter((o) => o.type === t).length;
  const participation = (oppId: string) => opportunityApplications.filter((a) => a.opportunityId === oppId && gradIds.has(a.graduateId)).length;
  const trainingCollabs = mine.filter((p) => p.status === "active" && p.type === "Training collaboration").length;
  const myProgrammeEnrol = enrolments.filter((e) => programmes.some((p) => p.id === e.programmeId && p.providerId === university.id)).length;
  const feed = activity.filter((a) => a.kind === "partnership" || a.kind === "programme" || a.kind === "enrolment" || (a.kind === "vacancy" && a.role === "employer")).slice(0, 12);

  return (
    <>
      <PageHeader eyebrow="Module 4 · University-industry collaboration" title="Industry collaboration" description="Explore employers and their requirements, express interest in partnerships and monitor graduate participation." />
      <div className="mb-5 grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Participating companies" value={companies.length} icon={Building2} />
        <StatCard label="Active partnerships" value={mine.filter((p) => p.status === "active").length} icon={Handshake} tone="positive" />
        <StatCard label="Internships" value={byType("internship") + byType("industrial_training")} icon={Briefcase} tone="sand" />
        <StatCard label="Graduate trainee programmes" value={byType("trainee")} icon={GraduationCap} />
        <StatCard label="Industry projects" value={byType("project")} icon={FolderKanban} />
        <StatCard label="Training collaborations" value={trainingCollabs} icon={BookOpen} sub={`${myProgrammeEnrol} enrolments in your programmes`} />
      </div>

      <Section className="mb-5" title="Partnerships" description="Accept or decline proposals from employers, and track the proposals you have sent.">
        <PartnershipList items={mine} viewer="university" />
      </Section>

      <Segmented
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "companies", label: "Employers", count: companies.length },
          { value: "opportunities", label: "Opportunities", count: opps.length },
          { value: "activity", label: "Activity monitor" },
        ]}
      />

      {tab === "companies" && (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {companies.map((e) => {
            const live = jobs.filter((j) => j.employerId === e.id && isJobVisible(j, employers));
            const rel = mine.find((p) => p.employerId === e.id && p.status !== "declined");
            const skills = [...new Set(live.flatMap((j) => j.requirements.map((r) => r.skillId)))].slice(0, 5);
            return (
              <Section key={e.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{e.name}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{e.industry} · {e.location}</p>
                  </div>
                  {rel && <StatusBadge status={rel.status} label={rel.status === "active" ? "Partner" : "Proposed"} />}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{e.description}</p>
                <p className="mt-3 text-xs text-muted-foreground">{live.length} live vacancies · {opps.filter((o) => o.employerId === e.id).length} opportunities</p>
                <div className="mt-2 flex flex-wrap gap-1">{skills.map((s) => <Pill key={s}>{skillName(s)}</Pill>)}</div>
                <div className="mt-auto flex justify-end gap-2 pt-4">
                  <Button variant="outline" size="sm" onClick={() => setReq(e)}>Industry requirements</Button>
                  <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => setPropose(e.id)}><Handshake className="size-3.5" />Express interest</Button>
                </div>
              </Section>
            );
          })}
        </div>
      )}

      {tab === "opportunities" && (
        <Section pad="none">
          <ul className="divide-y divide-white/8">
            {opps.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-white">{o.title}</p>
                  <p className="text-xs text-muted-foreground">{employers.find((e) => e.id === o.employerId)?.name} · {o.location} · {o.positions} positions · deadline {new Date(o.deadline).toLocaleDateString("en-MY")}</p>
                </div>
                <Pill tone="sand">{OPPORTUNITY_LABEL[o.type]}</Pill>
                <span className="w-40 text-right text-xs text-muted-foreground"><span className="font-mono text-white">{participation(o.id)}</span> of your graduates applied</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tab === "activity" && (
        <Section title="Collaboration activity" description="Partnership, programme and opportunity events across the platform.">
          <ul className="grid gap-2">
            {feed.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
                <span className="text-white/90">{a.text}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(a.at, now)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <PrototypeNotice className="mt-5">Employers, partnerships and opportunities are fictional.</PrototypeNotice>
      {propose && <ProposePartnershipModal open by="university" universityId={university.id} employerId={propose} onOpenChange={(o) => !o && setPropose(null)} />}
      <Modal open={!!req} onOpenChange={(o) => !o && setReq(null)} title={`${req?.name ?? ""}: industry requirements`} description="Competencies required by this employer's live vacancies." wide>
        {req && (
          <div className="grid gap-3">
            {jobs.filter((j) => j.employerId === req.id && isJobVisible(j, employers)).map((j) => (
              <div key={j.id} className="rounded-xl border border-white/10 bg-white/4 p-3">
                <p className="text-sm font-medium text-white">{j.title} <span className="text-xs font-normal text-muted-foreground">· {formatRMRange(j.salaryMin, j.salaryMax)}</span></p>
                <div className="mt-2 flex flex-wrap gap-1">{j.requirements.map((r) => <Pill key={r.skillId} tone={r.importance === "required" ? "brand" : "neutral"}>{skillName(r.skillId)} level {r.level}</Pill>)}</div>
              </div>
            ))}
            {jobs.filter((j) => j.employerId === req.id && isJobVisible(j, employers)).length === 0 && <p className="text-sm text-muted-foreground">No live vacancies.</p>}
          </div>
        )}
      </Modal>
    </>
  );
}
