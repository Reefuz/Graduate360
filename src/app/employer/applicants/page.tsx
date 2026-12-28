"use client";

import { useMemo, useState } from "react";
import { Inbox } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar, EmptyState, MatchPill, SearchInput, Section, Select, StatusBadge } from "@/components/dashboard/kit";
import { CandidateModal } from "@/components/shared/candidate-modal";
import { useEmployerData } from "@/hooks/use-employer";
import { useAppStore } from "@/lib/store";
import { readinessOf, universityShort } from "@/lib/selectors";
import { APPLICATION_LABEL, EMPLOYER_STATUSES, type ApplicationStatus, type Graduate, type Job } from "@/types";

export default function ApplicantsPage() {
  const { myJobs, applicants } = useEmployerData();
  const d = useAppStore((s) => s);
  const setStatus = useAppStore((s) => s.setApplicationStatus);
  const [jobId, setJobId] = useState("");
  const [status, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"match" | "date">("match");
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState<ApplicationStatus>("review");
  const [view, setView] = useState<{ g: Graduate; job: Job } | null>(null);

  const rows = useMemo(
    () =>
      applicants
        .filter((a) => (!jobId || a.job.id === jobId) && (!status || a.app.status === status) && (!q || a.graduate.name.toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => (sort === "match" ? b.match.overall - a.match.overall : b.app.appliedAt.localeCompare(a.app.appliedAt))),
    [applicants, jobId, status, q, sort],
  );
  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.app.id));

  const update = (ids: string[], s: ApplicationStatus) => {
    setStatus(ids, s);
    const aisyah = rows.some((r) => ids.includes(r.app.id) && r.graduate.id === "g-aisyah");
    toast.success(`${ids.length} application${ids.length > 1 ? "s" : ""} moved to ${APPLICATION_LABEL[s]}`, {
      description: aisyah ? "Aisyah will see this update in her graduate dashboard." : "Graduates see status changes in their applications.",
    });
  };

  return (
    <>
      <PageHeader eyebrow="Application management" title="Applicants" description="Status changes are reflected in each graduate's application tracker and in the platform activity feed." />
      <Section className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1"><SearchInput aria-label="Search applicants" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select aria-label="Vacancy filter" value={jobId} onChange={(e) => setJobId(e.target.value)} className="w-full sm:w-60">
            <option value="" className="bg-ink-800">All vacancies</option>
            {myJobs.map((j) => <option key={j.id} value={j.id} className="bg-ink-800">{j.title}</option>)}
          </Select>
          <Select aria-label="Status filter" value={status} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-44">
            <option value="" className="bg-ink-800">All statuses</option>
            {EMPLOYER_STATUSES.map((s) => <option key={s} value={s} className="bg-ink-800">{APPLICATION_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="w-full sm:w-40">
            <option value="match" className="bg-ink-800">Best match</option>
            <option value="date" className="bg-ink-800">Most recent</option>
          </Select>
        </div>
        {selected.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm">
            <span className="text-white">{selected.length} selected</span>
            <Select aria-label="Bulk status" value={bulk} onChange={(e) => setBulk(e.target.value as ApplicationStatus)} className="h-8 w-40 text-xs">
              {EMPLOYER_STATUSES.map((s) => <option key={s} value={s} className="bg-ink-800">{APPLICATION_LABEL[s]}</option>)}
            </Select>
            <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => { update(selected, bulk); setSelected([]); }}>Apply to selected</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Clear</Button>
          </div>
        )}
      </Section>

      {rows.length === 0 ? (
        <EmptyState icon={Inbox} title="No applicants match" />
      ) : (
        <Section pad="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-white/8">
                  <th className="w-10 px-5 py-3"><input type="checkbox" aria-label="Select all" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.app.id) : [])} className="accent-[#3b5bdb]" /></th>
                  <th className="px-3 py-3 font-medium">Candidate</th>
                  <th className="px-3 py-3 font-medium">Vacancy</th>
                  <th className="px-3 py-3 font-medium">Match</th>
                  <th className="px-3 py-3 font-medium">Readiness</th>
                  <th className="px-3 py-3 font-medium">Applied</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {rows.map(({ app, job, graduate, match }) => (
                  <tr key={app.id} className={graduate.id === "g-aisyah" ? "bg-sand/[0.04]" : undefined}>
                    <td className="px-5 py-3"><input type="checkbox" aria-label={`Select ${graduate.name}`} checked={selected.includes(app.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, app.id] : s.filter((x) => x !== app.id)))} className="accent-[#3b5bdb]" /></td>
                    <td className="px-3 py-3">
                      <button type="button" onClick={() => setView({ g: graduate, job })} className="flex items-center gap-2.5 text-left">
                        <Avatar name={graduate.name} src={graduate.avatar} size={32} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-white hover:underline">{graduate.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{graduate.programme} · {universityShort(d, graduate.universityId)}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3 text-xs text-white/85">{job.title}</td>
                    <td className="px-3 py-3"><MatchPill score={match.overall} /></td>
                    <td className="px-3 py-3 font-mono text-xs text-white">{readinessOf(graduate, d)}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{new Date(app.appliedAt).toLocaleDateString("en-MY", { day: "numeric", month: "short" })}</td>
                    <td className="px-3 py-3"><StatusBadge status={app.status} label={APPLICATION_LABEL[app.status]} /></td>
                    <td className="px-5 py-3 text-right">
                      <Select aria-label={`Status for ${graduate.name}`} value={app.status} onChange={(e) => update([app.id], e.target.value as ApplicationStatus)} className="h-8 w-36 text-xs">
                        {EMPLOYER_STATUSES.map((s) => <option key={s} value={s} className="bg-ink-800">{APPLICATION_LABEL[s]}</option>)}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <CandidateModal
        graduate={view?.g ?? null}
        job={view?.job}
        open={!!view}
        onOpenChange={(o) => !o && setView(null)}
        showContact
        footer={
          view && (
            <>
              {(["shortlisted", "interview", "offered", "rejected"] as ApplicationStatus[]).map((s) => {
                const app = applicants.find((a) => a.graduate.id === view.g.id && a.job.id === view.job.id);
                return (
                  <Button key={s} variant={s === "rejected" ? "ghost" : "outline"} size="sm" disabled={!app || app.app.status === s} onClick={() => app && update([app.app.id], s)}>
                    {APPLICATION_LABEL[s]}
                  </Button>
                );
              })}
            </>
          )
        }
      />
    </>
  );
}
