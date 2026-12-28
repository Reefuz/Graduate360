"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Users, Star, UserSearch, Pencil, Plus, MapPin, Building2, Globe } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Avatar, Field, MatchPill, Modal, Section, Select, StatCard, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CandidateModal } from "@/components/shared/candidate-modal";
import { VacancyForm } from "@/components/employer/vacancy-form";
import { useEmployerData } from "@/hooks/use-employer";
import { useMyEmployer } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { scoreMatch } from "@/lib/matching";
import { universityShort } from "@/lib/selectors";
import { skillName } from "@/data/catalogue";
import { APPLICATION_LABEL, EMPLOYER_STATUSES, LOCATIONS, OPPORTUNITY_LABEL, type Graduate, type Job, type Location } from "@/types";

export default function EmployerDashboard() {
  const employer = useMyEmployer();
  const { myJobs, applicants, talent, myOpps, opportunityApplications } = useEmployerData();
  const universities = useAppStore((s) => s.universities);
  const updateEmployer = useAppStore((s) => s.updateEmployer);
  const [editOpen, setEditOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [profile, setProfile] = useState({ description: employer.description, location: employer.location, size: employer.size, website: employer.website });
  const [view, setView] = useState<{ g: Graduate; job: Job } | null>(null);

  const published = myJobs.filter((j) => j.status === "published");
  const shortlisted = applicants.filter((a) => ["shortlisted", "interview", "offered"].includes(a.app.status)).length;
  const pipeline = EMPLOYER_STATUSES.map((s) => ({ name: APPLICATION_LABEL[s], value: applicants.filter((a) => a.app.status === s).length, status: s }));
  const recent = [...applicants].sort((a, b) => b.app.appliedAt.localeCompare(a.app.appliedAt)).slice(0, 5);

  const recommendations = useMemo(() => {
    const appliedIds = new Set(applicants.map((a) => `${a.job.id}:${a.graduate.id}`));
    const best = new Map<string, { g: Graduate; job: Job; score: number }>();
    for (const job of published) {
      for (const g of talent) {
        if (appliedIds.has(`${job.id}:${g.id}`)) continue;
        const score = scoreMatch(g, job).overall;
        const prev = best.get(g.id);
        if (!prev || score > prev.score) best.set(g.id, { g, job, score });
      }
    }
    return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 5);
  }, [published, talent, applicants]);

  const skillAvailability = useMemo(() => {
    const reqs = new Map<string, number>();
    published.forEach((j) => j.requirements.forEach((r) => reqs.set(r.skillId, Math.max(reqs.get(r.skillId) ?? 0, r.level))));
    return [...reqs.entries()]
      .map(([id, level]) => ({
        name: skillName(id),
        meet: talent.filter((g) => (g.skills[id] ?? 0) >= level).length,
        level,
      }))
      .sort((a, b) => a.meet - b.meet)
      .slice(0, 8);
  }, [published, talent]);

  return (
    <div className="grid gap-5">
      <Section>
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand/15 text-brand-soft"><Building2 className="size-7" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-sand">Employer environment</p>
            <h1 className="font-display text-3xl text-white sm:text-4xl">{employer.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{employer.description}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>{employer.industry}</span>
              <span className="flex items-center gap-1"><MapPin className="size-3.5" />{employer.location}</span>
              <span>{employer.size}</span>
              <span className="flex items-center gap-1"><Globe className="size-3.5" />{employer.website}</span>
              <StatusBadge status={employer.status} label="Verified employer" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil className="size-4" />Edit profile</Button>
            <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setNewOpen(true)}><Plus className="size-4" />Post vacancy</Button>
          </div>
        </div>
      </Section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active vacancies" value={published.length} sub={`${myJobs.length} in total`} icon={BriefcaseBusiness} />
        <StatCard label="Total applicants" value={applicants.length} icon={Users} tone="sand" />
        <StatCard label="Shortlisted candidates" value={shortlisted} sub="Shortlisted, interview or offered" icon={Star} tone="positive" />
        <StatCard label="Available graduate talent" value={talent.length} sub="Active and discoverable profiles" icon={UserSearch} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Section title="Recent applicants" action={<Link href="/employer/applicants" className="text-xs font-medium text-brand-soft hover:underline">Manage applicants</Link>}>
          <ul className="divide-y divide-white/8">
            {recent.map(({ app, job, graduate, match }) => (
              <li key={app.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={graduate.name} src={graduate.avatar} size={36} />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => setView({ g: graduate, job })} className="truncate text-left text-sm font-medium text-white hover:underline">{graduate.name}</button>
                  <p className="truncate text-xs text-muted-foreground">{job.title} · {universityShort({ universities }, graduate.universityId)}</p>
                </div>
                <MatchPill score={match.overall} />
                <StatusBadge status={app.status} label={APPLICATION_LABEL[app.status]} />
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Application pipeline">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipeline} margin={{ left: -16, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} interval={0} fontSize={10} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Applicants" radius={[6, 6, 0, 0]}>
                  {pipeline.map((p) => <Cell key={p.status} fill={p.status === "rejected" ? C.muted : p.status === "offered" ? C.positive : p.status === "shortlisted" || p.status === "interview" ? C.sand : C.brand} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Section title="Candidate recommendations" description="Discoverable graduates who have not applied yet, ranked by their best match to your live vacancies." action={<Link href="/employer/matching" className="text-xs font-medium text-brand-soft hover:underline">Open matching</Link>}>
          <ul className="grid gap-2">
            {recommendations.map(({ g, job, score }) => (
              <li key={g.id}>
                <button type="button" onClick={() => setView({ g, job })} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-left hover:border-white/20">
                  <Avatar name={g.name} src={g.avatar} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{g.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{g.programme} · best fit: {job.title}</span>
                  </span>
                  <MatchPill score={score} />
                </button>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Skill availability" description="Talent-pool graduates who meet the level your live vacancies require. Scarcest skills first.">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillAvailability} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid {...gridProps} horizontal={false} vertical />
                <XAxis type="number" {...axisProps} allowDecimals={false} />
                <YAxis type="category" dataKey="name" {...axisProps} width={118} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
                <Bar dataKey="meet" name="Graduates at required level" fill={C.brand} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      </div>

      <Section title="Internship and training opportunities" action={<Link href="/employer/opportunities" className="text-xs font-medium text-brand-soft hover:underline">Manage opportunities</Link>}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {myOpps.map((o) => (
            <div key={o.id} className="rounded-xl border border-white/10 bg-white/4 p-3">
              <p className="text-[11px] text-sand">{OPPORTUNITY_LABEL[o.type]}</p>
              <p className="text-sm font-medium text-white">{o.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{o.positions} positions · {opportunityApplications.filter((a) => a.opportunityId === o.id).length} applicants · <StatusBadge status={o.status} /></p>
            </div>
          ))}
        </div>
        <PrototypeNotice className="mt-4">Candidate data is fictional. Contact details are only shown for graduates who applied.</PrototypeNotice>
      </Section>

      <Modal open={editOpen} onOpenChange={setEditOpen} title="Company profile">
        <div className="grid gap-3">
          <Field label="Description" htmlFor="cd"><TextArea id="cd" value={profile.description} onChange={(e) => setProfile({ ...profile, description: e.target.value })} maxLength={400} /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Location" htmlFor="cl"><Select id="cl" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value as Location })}>{LOCATIONS.map((l) => <option key={l} className="bg-ink-800">{l}</option>)}</Select></Field>
            <Field label="Company size" htmlFor="cs"><TextInput id="cs" value={profile.size} onChange={(e) => setProfile({ ...profile, size: e.target.value })} /></Field>
            <Field label="Website" htmlFor="cw"><TextInput id="cw" value={profile.website} onChange={(e) => setProfile({ ...profile, website: e.target.value })} /></Field>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button
            className="bg-brand text-white hover:bg-brand/90"
            onClick={() => {
              if (profile.description.trim().length < 20) return toast.error("Description should be at least 20 characters.");
              updateEmployer({ ...profile, description: profile.description.trim() });
              setEditOpen(false);
              toast.success("Company profile saved");
            }}
          >
            Save
          </Button>
        </div>
      </Modal>
      {newOpen && <VacancyForm job={null} open={newOpen} onOpenChange={setNewOpen} industry={employer.industry} />}
      <CandidateModal graduate={view?.g ?? null} job={view?.job} open={!!view} onOpenChange={(o) => !o && setView(null)} showContact={!!view && applicants.some((a) => a.graduate.id === view.g.id)} />
    </div>
  );
}
