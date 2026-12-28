"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookmarkX, ClipboardList, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, MatchPill, Section, Segmented, StatCard, StatusBadge } from "@/components/dashboard/kit";
import { JobDetailModal } from "@/components/graduate/job-detail";
import { useScoredJobs, useMe } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { formatRMRange } from "@/lib/format";
import { scoreMatch } from "@/lib/matching";
import { APPLICATION_LABEL, type ApplicationStatus } from "@/types";
import { cn } from "@/lib/utils";

const PIPELINE: ApplicationStatus[] = ["submitted", "review", "shortlisted", "interview", "offered"];

export default function ApplicationsPage() {
  const me = useMe();
  const scored = useScoredJobs();
  const { applications, jobs, employers, savedJobIds } = useAppStore((s) => s);
  const withdraw = useAppStore((s) => s.withdrawApplication);
  const toggleSave = useAppStore((s) => s.toggleSaveJob);
  const [tab, setTab] = useState<"applications" | "saved">("applications");
  const [openId, setOpenId] = useState<string | null>(null);

  const mine = useMemo(
    () =>
      applications
        .filter((a) => a.graduateId === me.id)
        .map((a) => {
          const job = jobs.find((j) => j.id === a.jobId);
          return job ? { app: a, job, employer: employers.find((e) => e.id === job.employerId)!, score: scoreMatch(me, job).overall } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => b.app.appliedAt.localeCompare(a.app.appliedAt)),
    [applications, jobs, employers, me],
  );
  const saved = scored.filter((s) => savedJobIds.includes(s.job.id));
  const active = mine.filter((m) => !["rejected", "withdrawn"].includes(m.app.status));
  const open = openId ? scored.find((s) => s.job.id === openId) ?? null : null;

  return (
    <>
      <PageHeader eyebrow="Module 1 · Application tracking" title="Applications" description="Status changes made by employers appear here immediately." />
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <StatCard label="Total applications" value={mine.length} />
        <StatCard label="Active" value={active.length} tone="brand" />
        <StatCard label="Shortlisted or interview" value={mine.filter((m) => ["shortlisted", "interview"].includes(m.app.status)).length} tone="sand" />
        <StatCard label="Saved jobs" value={saved.length} tone="positive" />
      </div>
      <Segmented
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "applications", label: "My applications", count: mine.length },
          { value: "saved", label: "Saved jobs", count: saved.length },
        ]}
      />
      {tab === "applications" ? (
        mine.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No applications yet" body="Find a matching role and apply in one step." action={<Link className="text-sm text-brand-soft hover:underline" href="/graduate/jobs">Browse jobs</Link>} />
        ) : (
          <div className="grid gap-4">
            {mine.map(({ app, job, employer, score }) => {
              const step = PIPELINE.indexOf(app.status);
              const ended = app.status === "rejected" || app.status === "withdrawn";
              return (
                <Section key={app.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button type="button" className="text-left text-base font-semibold text-white hover:underline" onClick={() => setOpenId(job.id)}>{job.title}</button>
                      <p className="text-sm text-muted-foreground">{employer.name} · {job.location} · {formatRMRange(job.salaryMin, job.salaryMax)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <MatchPill score={score} />
                      <StatusBadge status={app.status} label={APPLICATION_LABEL[app.status]} />
                    </div>
                  </div>
                  <ol className="mt-5 grid grid-cols-5 gap-1" aria-label="Application progress">
                    {PIPELINE.map((s, i) => {
                      const done = !ended && i <= step;
                      return (
                        <li key={s} className="min-w-0">
                          <div className={cn("h-1.5 rounded-full", done ? "bg-brand-soft" : "bg-white/10")} />
                          <p className={cn("mt-1.5 flex items-center gap-1 truncate text-[11px]", done ? "text-white" : "text-muted-foreground")}>
                            {done && <Check className="size-3 shrink-0" />} {APPLICATION_LABEL[s]}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      Applied {new Date(app.appliedAt).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })} · Last update{" "}
                      {new Date(app.history.at(-1)!.at).toLocaleDateString("en-MY", { day: "numeric", month: "short" })}
                    </span>
                    {!ended && app.status !== "offered" && (
                      <Button variant="ghost" size="sm" onClick={() => { withdraw(app.id); toast("Application withdrawn"); }}>
                        Withdraw
                      </Button>
                    )}
                  </div>
                </Section>
              );
            })}
          </div>
        )
      ) : saved.length === 0 ? (
        <EmptyState icon={BookmarkX} title="No saved jobs" body="Use the bookmark on any vacancy to keep it here." />
      ) : (
        <Section pad="none">
          <ul className="divide-y divide-white/8">
            {saved.map(({ job, employer, match }) => (
              <li key={job.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <button type="button" className="text-left font-medium text-white hover:underline" onClick={() => setOpenId(job.id)}>{job.title}</button>
                  <p className="text-xs text-muted-foreground">{employer.name} · {job.location} · {formatRMRange(job.salaryMin, job.salaryMax)}</p>
                </div>
                <MatchPill score={match.overall} />
                <Button variant="outline" size="sm" onClick={() => setOpenId(job.id)}>View</Button>
                <Button variant="ghost" size="sm" onClick={() => { toggleSave(job.id); toast("Removed from saved jobs"); }}>Remove</Button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <JobDetailModal item={open} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </>
  );
}
