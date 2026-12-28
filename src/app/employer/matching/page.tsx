"use client";

import { useMemo, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar, EmptyState, MatchPill, Meter, Pill, Section, Segmented, Select, StatCard } from "@/components/dashboard/kit";
import { CandidateModal } from "@/components/shared/candidate-modal";
import { useEmployerData } from "@/hooks/use-employer";
import { useAppStore } from "@/lib/store";
import { MATCH_WEIGHTS, matchBand, scoreMatch } from "@/lib/matching";
import { universityShort } from "@/lib/selectors";
import { skillName } from "@/data/catalogue";
import type { Graduate } from "@/types";

export default function MatchingPage() {
  const { myJobs, talent, applicants } = useEmployerData();
  const universities = useAppStore((s) => s.universities);
  const invite = useAppStore((s) => s.inviteCandidate);
  const [jobId, setJobId] = useState(myJobs.find((j) => j.status === "published")?.id ?? myJobs[0]?.id ?? "");
  const [band, setBand] = useState<"strong" | "potential" | "all">("strong");
  const [view, setView] = useState<Graduate | null>(null);
  const job = myJobs.find((j) => j.id === jobId) ?? null;

  const ranked = useMemo(() => {
    if (!job) return [];
    const applicantIds = new Set(applicants.filter((a) => a.job.id === job.id).map((a) => a.graduate.id));
    const pool = new Map<string, Graduate>();
    talent.forEach((g) => pool.set(g.id, g));
    applicants.filter((a) => a.job.id === job.id).forEach((a) => pool.set(a.graduate.id, a.graduate));
    return [...pool.values()]
      .map((g) => ({ g, m: scoreMatch(g, job), applied: applicantIds.has(g.id) }))
      .sort((a, b) => b.m.overall - a.m.overall);
  }, [job, talent, applicants]);

  const strong = ranked.filter((r) => matchBand(r.m.overall) === "strong");
  const potential = ranked.filter((r) => matchBand(r.m.overall) === "potential");
  const list = band === "strong" ? strong : band === "potential" ? potential : ranked;

  const commonGaps = useMemo(() => {
    if (!job) return [];
    return job.requirements
      .map((r) => ({ name: skillName(r.skillId), short: ranked.filter((x) => (x.g.skills[r.skillId] ?? 0) < r.level).length }))
      .sort((a, b) => b.short - a.short);
  }, [job, ranked]);

  return (
    <>
      <PageHeader
        eyebrow="Candidate matching"
        title="Matched graduates for each vacancy"
        description="Compatibility uses the same documented formula graduates see: qualification 30%, skills 40%, experience 20%, career interests 10%."
        actions={
          <Select aria-label="Vacancy" value={jobId} onChange={(e) => setJobId(e.target.value)} className="w-full sm:w-72">
            {myJobs.map((j) => <option key={j.id} value={j.id} className="bg-ink-800">{j.title} ({j.status})</option>)}
          </Select>
        }
      />
      {!job ? (
        <EmptyState icon={Sparkles} title="Create a vacancy to see matches" />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Strong matches (75%+)" value={strong.length} tone="positive" />
            <StatCard label="Potential matches (55 to 74%)" value={potential.length} tone="sand" />
            <StatCard label="Candidates assessed" value={ranked.length} sub="Discoverable graduates and applicants" />
            <StatCard label="Most common gap" value={commonGaps[0]?.name ?? "None"} sub={commonGaps[0] ? `${commonGaps[0].short} candidates below required level` : undefined} tone="caution" />
          </div>

          <Segmented
            className="mb-4"
            value={band}
            onChange={setBand}
            options={[
              { value: "strong", label: "Strong", count: strong.length },
              { value: "potential", label: "Potential", count: potential.length },
              { value: "all", label: "All candidates", count: ranked.length },
            ]}
          />

          {list.length === 0 ? (
            <EmptyState title="No candidates in this band" body="Try the potential band, or lower the requirements on the vacancy." />
          ) : (
            <div className="grid gap-3">
              {list.slice(0, 25).map(({ g, m, applied }) => (
                <Section key={g.id} pad="sm" className="p-4">
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,16rem)_1fr_minmax(0,16rem)_auto] lg:items-center">
                    <div className="flex items-center gap-3">
                      <Avatar name={g.name} src={g.avatar} size={40} />
                      <div className="min-w-0">
                        <button type="button" onClick={() => setView(g)} className="truncate text-left font-medium text-white hover:underline">{g.name}</button>
                        <p className="truncate text-xs text-muted-foreground">{g.programme} · {universityShort({ universities }, g.universityId)}</p>
                        {applied && <Pill tone="brand" className="mt-1">Applied</Pill>}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                      {(Object.keys(MATCH_WEIGHTS) as (keyof typeof MATCH_WEIGHTS)[]).map((k) => (
                        <div key={k}>
                          <p className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                            <span className="capitalize">{k === "interest" ? "Interest" : k}</span>
                            <span className="font-mono text-white">{m[k]}</span>
                          </p>
                          <Meter value={m[k]} tone={k === "qualification" ? "sand" : "brand"} />
                        </div>
                      ))}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      <p className="line-clamp-2">{m.reasons.slice(0, 2).join(". ")}.</p>
                      {[...m.missing, ...m.partial].length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {[...m.missing, ...m.partial].slice(0, 3).map((s) => <Pill key={s.skillId} tone={s.current ? "caution" : "danger"}>{s.name} {s.current}/{s.required}</Pill>)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <MatchPill score={m.overall} className="text-sm" />
                      {!applied && job.status === "published" && (
                        <Button size="sm" variant="outline" onClick={() => { invite(g.id, job.id); toast.success(`Invitation sent to ${g.name}`); }}>
                          <Send className="size-3.5" /> Invite
                        </Button>
                      )}
                    </div>
                  </div>
                </Section>
              ))}
            </div>
          )}

          <Section className="mt-5" title="Competency gaps across candidates" description="How many assessed candidates are below the required level for each skill on this vacancy.">
            <div className="grid gap-2.5 md:grid-cols-2">
              {commonGaps.map((c) => (
                <div key={c.name}>
                  <p className="mb-1 flex justify-between text-xs"><span className="text-white/90">{c.name}</span><span className="font-mono text-muted-foreground">{c.short} of {ranked.length}</span></p>
                  <Meter value={ranked.length ? (c.short / ranked.length) * 100 : 0} tone="caution" />
                </div>
              ))}
            </div>
          </Section>
        </>
      )}
      <CandidateModal graduate={view} job={job} open={!!view} onOpenChange={(o) => !o && setView(null)} showContact={!!view && ranked.some((r) => r.g.id === view.id && r.applied)} />
    </>
  );
}
