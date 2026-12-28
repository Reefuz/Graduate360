"use client";

import { useMemo, useState } from "react";
import { UserSearch, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Avatar, EmptyState, Field, MatchPill, Pill, SearchInput, Section, Select, StatusBadge } from "@/components/dashboard/kit";
import { CandidateModal } from "@/components/shared/candidate-modal";
import { useEmployerData } from "@/hooks/use-employer";
import { useAppStore } from "@/lib/store";
import { scoreMatch } from "@/lib/matching";
import { readinessOf, universityShort } from "@/lib/selectors";
import { CATEGORY_BY_ID, SKILLS, SKILL_BY_ID } from "@/data/catalogue";
import { formatDuration } from "@/lib/calculations";
import { EDUCATION_LABEL, EMPLOYMENT_LABEL, type EducationLevel, type Graduate } from "@/types";

export default function CandidatesPage() {
  const { myJobs, talent, applicants } = useEmployerData();
  const d = useAppStore((s) => s);
  const invite = useAppStore((s) => s.inviteCandidate);
  const live = myJobs.filter((j) => j.status === "published");
  const [jobId, setJobId] = useState(live[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const [skill, setSkill] = useState("");
  const [uni, setUni] = useState("");
  const [year, setYear] = useState("");
  const [exp, setExp] = useState(0);
  const [minReady, setMinReady] = useState(0);
  const [view, setView] = useState<Graduate | null>(null);
  const job = myJobs.find((j) => j.id === jobId) ?? null;

  const rows = useMemo(() => {
    return talent
      .map((g) => ({ g, readiness: readinessOf(g, d), match: job ? scoreMatch(g, job).overall : null }))
      .filter(({ g, readiness }) => {
        if (q && !`${g.name} ${g.programme}`.toLowerCase().includes(q.toLowerCase())) return false;
        if (level && g.level !== level) return false;
        if (skill && (g.skills[skill] ?? 0) < 3) return false;
        if (uni && g.universityId !== uni) return false;
        if (year && g.graduationYear !== Number(year)) return false;
        if (g.experienceMonths < exp) return false;
        if (readiness < minReady) return false;
        return true;
      })
      .sort((a, b) => (b.match ?? b.readiness) - (a.match ?? a.readiness));
  }, [talent, d, job, q, level, skill, uni, year, exp, minReady]);

  const years = [...new Set(talent.map((g) => g.graduationYear))].sort();
  const applied = (g: Graduate) => applicants.some((a) => a.graduate.id === g.id);

  return (
    <>
      <PageHeader
        eyebrow="Candidate discovery"
        title="Graduate talent pool"
        description={`${talent.length} graduates have made their profiles discoverable. Choose a vacancy to rank them by compatibility.`}
      />
      <Section className="mb-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Compatibility against" htmlFor="cj">
            <Select id="cj" value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="" className="bg-ink-800">No vacancy (sort by readiness)</option>
              {myJobs.map((j) => <option key={j.id} value={j.id} className="bg-ink-800">{j.title}</option>)}
            </Select>
          </Field>
          <Field label="Search" htmlFor="cq"><SearchInput id="cq" placeholder="Name or programme" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          <Field label="Qualification" htmlFor="cl">
            <Select id="cl" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="" className="bg-ink-800">Any qualification</option>
              {(Object.keys(EDUCATION_LABEL) as EducationLevel[]).map((l) => <option key={l} value={l} className="bg-ink-800">{EDUCATION_LABEL[l]}</option>)}
            </Select>
          </Field>
          <Field label="Has skill (Intermediate or above)" htmlFor="cs">
            <Select id="cs" value={skill} onChange={(e) => setSkill(e.target.value)}>
              <option value="" className="bg-ink-800">Any skill</option>
              {SKILLS.map((s) => <option key={s.id} value={s.id} className="bg-ink-800">{s.name}</option>)}
            </Select>
          </Field>
          <Field label="University" htmlFor="cu">
            <Select id="cu" value={uni} onChange={(e) => setUni(e.target.value)}>
              <option value="" className="bg-ink-800">All universities</option>
              {d.universities.map((u) => <option key={u.id} value={u.id} className="bg-ink-800">{u.name}</option>)}
            </Select>
          </Field>
          <Field label="Graduation year" htmlFor="cy">
            <Select id="cy" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="" className="bg-ink-800">Any year</option>
              {years.map((y) => <option key={y} className="bg-ink-800">{y}</option>)}
            </Select>
          </Field>
          <Field label="Minimum experience" htmlFor="ce">
            <Select id="ce" value={exp} onChange={(e) => setExp(Number(e.target.value))}>
              {[0, 6, 12, 24].map((m) => <option key={m} value={m} className="bg-ink-800">{m ? `${m}+ months` : "Any"}</option>)}
            </Select>
          </Field>
          <Field label="Minimum readiness score" htmlFor="cr">
            <Select id="cr" value={minReady} onChange={(e) => setMinReady(Number(e.target.value))}>
              {[0, 50, 65, 80].map((m) => <option key={m} value={m} className="bg-ink-800">{m ? `${m}+` : "Any"}</option>)}
            </Select>
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{rows.length} graduates match these filters.</p>
      </Section>

      {rows.length === 0 ? (
        <EmptyState icon={UserSearch} title="No graduates match" body="Relax a filter, for example the readiness score or experience." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {rows.slice(0, 30).map(({ g, readiness, match }) => (
            <Section key={g.id} className="flex flex-col">
              <div className="flex items-start gap-3">
                <Avatar name={g.name} src={g.avatar} size={44} />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => setView(g)} className="text-left font-semibold text-white hover:underline">{g.name}</button>
                  <p className="truncate text-xs text-muted-foreground">{EDUCATION_LABEL[g.level]} · {g.programme}</p>
                  <p className="text-xs text-muted-foreground">{universityShort(d, g.universityId)} · {g.graduationYear} · {formatDuration(g.experienceMonths)} exp.</p>
                </div>
                <div className="text-right">
                  {match !== null && <MatchPill score={match} />}
                  <p className="mt-1 text-[10px] text-muted-foreground">Readiness {readiness}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {Object.entries(g.skills).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, l]) => <Pill key={id}>{SKILL_BY_ID[id]?.name} {l}</Pill>)}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <StatusBadge status={g.employmentStatus} label={EMPLOYMENT_LABEL[g.employmentStatus]} />
                {g.interests.map((i) => <Pill key={i} tone="sand">{CATEGORY_BY_ID[i]?.name}</Pill>)}
              </div>
              <div className="mt-auto flex justify-end gap-2 pt-4">
                <Button variant="outline" size="sm" onClick={() => setView(g)}>View profile</Button>
                {job && !applied(g) && (
                  <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => { invite(g.id, job.id); toast.success(`Invitation sent to ${g.name}`, { description: `Invited to apply for ${job.title}.` }); }}>
                    <Send className="size-3.5" /> Invite
                  </Button>
                )}
              </div>
            </Section>
          ))}
        </div>
      )}
      {rows.length > 30 && <p className="mt-4 text-center text-xs text-muted-foreground">Showing the top 30 of {rows.length}. Narrow the filters to see others.</p>}
      <PrototypeNotice className="mt-6">Graduate profiles are fictional. Readiness for other graduates is estimated from their profile data.</PrototypeNotice>
      <CandidateModal graduate={view} job={job} open={!!view} onOpenChange={(o) => !o && setView(null)} showContact={!!view && applied(view)} />
    </>
  );
}
