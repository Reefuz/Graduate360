"use client";

import { useState } from "react";
import { Mic, Trash2, ShieldCheck, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProvenanceBadge } from "@/components/dashboard/prototype-notice";
import { EmptyState, Field, Meter, Section, Segmented, Select, StatusBadge, TextArea, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { PROGRAMMES, PROGRAMME_BY_ID } from "@/data/institution";
import { INTERVIEW_TARGETS, MAIN_INTERVIEW_QUESTION, SAMPLE_CAVEAT } from "@/data/framework";
import { SALARY_BANDS, type ConsentStatus, type EmployerInterview, type GraduateInterview, type LeadershipInterview } from "@/types";

type Kind = "graduate" | "employer" | "leadership";
const CONSENT_LABEL: Record<ConsentStatus, string> = { given: "Consent given", pending: "Consent pending", withdrawn: "Consent withdrawn" };

const blankGrad = (): Omit<GraduateInterview, "id" | "recordedAt"> => ({ code: "", programmeId: PROGRAMMES[0].id, graduationYear: "", employmentStatus: "employed", jobUsesDegree: "yes", salaryBand: "", answer: "", challenge: "", observations: "", consent: "pending" });
const blankEmp = (): Omit<EmployerInterview, "id" | "recordedAt"> => ({ code: "", sector: "", hardToFind: "", failReasons: "", trustRequirements: "", verificationInterest: "unsure", collaboration: "", consent: "pending" });
const blankLead = (): Omit<LeadershipInterview, "id" | "recordedAt"> => ({ code: "", roleTitle: "", currentMeasurement: "", hiddenRisks: "", challenges: "", willingness: "maybe", proposedInterventions: "", consent: "pending" });

function ConsentSelect({ value, onChange, id }: { value: ConsentStatus; onChange: (c: ConsentStatus) => void; id?: string }) {
  return (
    <Select id={id} aria-label="Consent status" value={value} onChange={(e) => onChange(e.target.value as ConsentStatus)} className="h-8 w-44 text-xs">
      <option value="given" className="bg-ink-800">Consent given</option>
      <option value="pending" className="bg-ink-800">Consent pending</option>
      <option value="withdrawn" className="bg-ink-800">Consent withdrawn</option>
    </Select>
  );
}

function Progress({ n, target, label }: { n: number; target: number; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
      <p className="flex justify-between text-xs text-muted-foreground">{label}<span className="font-mono text-white">{n} / {target}</span></p>
      <Meter value={(n / target) * 100} tone={n >= target ? "positive" : "brand"} className="mt-2" label={label} />
    </div>
  );
}

export default function InterviewsPage() {
  const s = useAppStore((st) => st);
  const [kind, setKind] = useState<Kind>("graduate");
  const [g, setG] = useState(blankGrad);
  const [e, setE] = useState(blankEmp);
  const [l, setL] = useState(blankLead);
  const codeTaken = (code: string) => [...s.graduateInterviews, ...s.employerInterviews, ...s.leadershipInterviews].some((x) => x.code.toLowerCase() === code.trim().toLowerCase());

  const save = () => {
    const rec = kind === "graduate" ? g : kind === "employer" ? e : l;
    if (!/^[A-Za-z0-9-]{2,12}$/.test(rec.code.trim())) return toast.error("Use an anonymised code such as G-01 (letters, numbers and dashes only, no names).");
    if (codeTaken(rec.code)) return toast.error("That participant code is already used.");
    if (rec.consent === "withdrawn") return toast.error("Do not record an interview without consent.");
    if (kind === "graduate" && (g.answer.trim().length < 5 || !/^\d{4}$/.test(g.graduationYear))) return toast.error("Record their answer to the main question and a four-digit graduation year.");
    if (kind === "employer" && (e.sector.trim().length < 2 || e.hardToFind.trim().length < 3)) return toast.error("Record the sector and the hard-to-find competencies.");
    if (kind === "leadership" && (l.roleTitle.trim().length < 2 || l.hiddenRisks.trim().length < 3)) return toast.error("Record the role and the hidden risks they described.");
    s.addInterview(kind, { ...rec, code: rec.code.trim().toUpperCase() } as never);
    toast.success("Interview recorded", { description: "Research progress and the stakeholder discovery table now include it." });
    if (kind === "graduate") setG(blankGrad());
    if (kind === "employer") setE(blankEmp());
    if (kind === "leadership") setL(blankLead());
  };

  const list = kind === "graduate" ? s.graduateInterviews : kind === "employer" ? s.employerInterviews : s.leadershipInterviews;

  return (
    <>
      <PageHeader eyebrow="Living Lab · Stakeholder validation" title="Interviews" description="Record real conversations to prove the problem instead of repeating assumptions. Use anonymised codes, never names. Nothing here is pre-filled." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Progress n={s.graduateInterviews.length} target={INTERVIEW_TARGETS.graduate} label="Graduate interviews" />
        <Progress n={s.employerInterviews.length} target={INTERVIEW_TARGETS.employer} label="Employer interviews" />
        <Progress n={s.leadershipInterviews.length} target={INTERVIEW_TARGETS.leadership} label="Leadership and department interviews" />
      </div>
      <p className="mb-5 flex items-start gap-2 rounded-2xl border border-caution/25 bg-caution/[0.07] px-4 py-2.5 text-xs leading-relaxed text-caution">
        <ProvenanceBadge kind="user" className="mt-px" />
        <span>{SAMPLE_CAVEAT} <Link href="/lab/evidence" className="underline underline-offset-2">Evidence standards</Link></span>
      </p>      <Segmented className="mb-4" value={kind} onChange={setKind} options={[{ value: "graduate", label: "Graduates", count: s.graduateInterviews.length }, { value: "employer", label: "Employers", count: s.employerInterviews.length }, { value: "leadership", label: "Leadership and departments", count: s.leadershipInterviews.length }]} />

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Section title="Record an interview" description="Only record interviews you have actually conducted.">
          {kind === "graduate" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-brand-soft/30 bg-brand/[0.08] p-3 sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Central question</p>
                <p className="mt-1 text-base font-medium text-white">“{MAIN_INTERVIEW_QUESTION}”</p>
              </div>
              <Field label="Participant code" htmlFor="g-code"><TextInput id="g-code" value={g.code} onChange={(x) => setG({ ...g, code: x.target.value })} placeholder="e.g. G-01" /></Field>
              <Field label="Programme" htmlFor="g-prog"><Select id="g-prog" value={g.programmeId} onChange={(x) => setG({ ...g, programmeId: x.target.value })}>{PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}</Select></Field>
              <Field label="Graduation year" htmlFor="g-year"><TextInput id="g-year" inputMode="numeric" value={g.graduationYear} onChange={(x) => setG({ ...g, graduationYear: x.target.value })} /></Field>
              <Field label="Employment status" htmlFor="g-emp">
                <Select id="g-emp" value={g.employmentStatus} onChange={(x) => setG({ ...g, employmentStatus: x.target.value as GraduateInterview["employmentStatus"] })}>
                  <option value="employed" className="bg-ink-800">Employed</option><option value="self_employed" className="bg-ink-800">Self-employed</option><option value="unemployed" className="bg-ink-800">Not employed</option><option value="further_study" className="bg-ink-800">Further study</option>
                </Select>
              </Field>
              <Field label="Does the current job use their degree?" htmlFor="g-use">
                <Select id="g-use" value={g.jobUsesDegree} onChange={(x) => setG({ ...g, jobUsesDegree: x.target.value as GraduateInterview["jobUsesDegree"] })}>
                  <option value="yes" className="bg-ink-800">Yes</option><option value="partly" className="bg-ink-800">Partly</option><option value="no" className="bg-ink-800">No</option><option value="na" className="bg-ink-800">Not applicable</option>
                </Select>
              </Field>
              <Field label="Salary band (optional)" htmlFor="g-sal">
                <Select id="g-sal" value={g.salaryBand} onChange={(x) => setG({ ...g, salaryBand: x.target.value as GraduateInterview["salaryBand"] })}>
                  <option value="" className="bg-ink-800">Prefer not to say</option>
                  {SALARY_BANDS.map((b) => <option key={b} className="bg-ink-800">{b}</option>)}
                </Select>
              </Field>
              <Field label="Their answer to the main question" htmlFor="g-ans" className="sm:col-span-2"><TextArea id="g-ans" value={g.answer} onChange={(x) => setG({ ...g, answer: x.target.value })} /></Field>
              <Field label="Biggest challenge" htmlFor="g-ch" className="sm:col-span-2"><TextArea id="g-ch" value={g.challenge} onChange={(x) => setG({ ...g, challenge: x.target.value })} /></Field>
              <Field label="Additional observations" htmlFor="g-ob" className="sm:col-span-2"><TextArea id="g-ob" value={g.observations} onChange={(x) => setG({ ...g, observations: x.target.value })} /></Field>
              <Field label="Consent" htmlFor="g-con"><ConsentSelect id="g-con" value={g.consent} onChange={(c) => setG({ ...g, consent: c })} /></Field>
            </div>
          )}
          {kind === "employer" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Participant code" htmlFor="e-code"><TextInput id="e-code" value={e.code} onChange={(x) => setE({ ...e, code: x.target.value })} placeholder="e.g. E-01" /></Field>
              <Field label="Employer sector" htmlFor="e-sec"><TextInput id="e-sec" value={e.sector} onChange={(x) => setE({ ...e, sector: x.target.value })} /></Field>
              <Field label="Difficult-to-find competencies" htmlFor="e-hard" className="sm:col-span-2"><TextArea id="e-hard" value={e.hardToFind} onChange={(x) => setE({ ...e, hardToFind: x.target.value })} /></Field>
              <Field label="Why candidates fail to meet expectations" htmlFor="e-fail" className="sm:col-span-2"><TextArea id="e-fail" value={e.failReasons} onChange={(x) => setE({ ...e, failReasons: x.target.value })} /></Field>
              <Field label="What they need to trust student skills evidence" htmlFor="e-trust" className="sm:col-span-2"><TextArea id="e-trust" value={e.trustRequirements} onChange={(x) => setE({ ...e, trustRequirements: x.target.value })} /></Field>
              <Field label="Interest in skills verification" htmlFor="e-int">
                <Select id="e-int" value={e.verificationInterest} onChange={(x) => setE({ ...e, verificationInterest: x.target.value as EmployerInterview["verificationInterest"] })}>
                  <option value="high" className="bg-ink-800">High</option><option value="medium" className="bg-ink-800">Medium</option><option value="low" className="bg-ink-800">Low</option><option value="unsure" className="bg-ink-800">Unsure</option>
                </Select>
              </Field>
              <Field label="Potential collaboration" htmlFor="e-col"><TextInput id="e-col" value={e.collaboration} onChange={(x) => setE({ ...e, collaboration: x.target.value })} /></Field>
              <Field label="Consent" htmlFor="e-con"><ConsentSelect id="e-con" value={e.consent} onChange={(c) => setE({ ...e, consent: c })} /></Field>
            </div>
          )}
          {kind === "leadership" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Participant code" htmlFor="l-code"><TextInput id="l-code" value={l.code} onChange={(x) => setL({ ...l, code: x.target.value })} placeholder="e.g. L-01" /></Field>
              <Field label="Role or department" htmlFor="l-role"><TextInput id="l-role" value={l.roleTitle} onChange={(x) => setL({ ...l, roleTitle: x.target.value })} /></Field>
              <Field label="How graduate outcomes are measured today" htmlFor="l-meas" className="sm:col-span-2"><TextArea id="l-meas" value={l.currentMeasurement} onChange={(x) => setL({ ...l, currentMeasurement: x.target.value })} /></Field>
              <Field label="Hidden risks not captured by employment rates" htmlFor="l-risk" className="sm:col-span-2"><TextArea id="l-risk" value={l.hiddenRisks} onChange={(x) => setL({ ...l, hiddenRisks: x.target.value })} /></Field>
              <Field label="Departmental challenges" htmlFor="l-ch" className="sm:col-span-2"><TextArea id="l-ch" value={l.challenges} onChange={(x) => setL({ ...l, challenges: x.target.value })} /></Field>
              <Field label="Willing to participate?" htmlFor="l-will">
                <Select id="l-will" value={l.willingness} onChange={(x) => setL({ ...l, willingness: x.target.value as LeadershipInterview["willingness"] })}>
                  <option value="yes" className="bg-ink-800">Yes</option><option value="maybe" className="bg-ink-800">Maybe</option><option value="no" className="bg-ink-800">No</option>
                </Select>
              </Field>
              <Field label="Proposed interventions" htmlFor="l-int"><TextInput id="l-int" value={l.proposedInterventions} onChange={(x) => setL({ ...l, proposedInterventions: x.target.value })} /></Field>
              <Field label="Consent" htmlFor="l-con"><ConsentSelect id="l-con" value={l.consent} onChange={(c) => setL({ ...l, consent: c })} /></Field>
            </div>
          )}
          <div className="mt-4 flex justify-end"><Button className="bg-brand text-white hover:bg-brand/90" onClick={save}><Mic className="size-4" />Save interview</Button></div>
        </Section>

        <Section title="Recorded interviews" description="Content from interviews without consent is hidden and cannot be quoted.">
          {list.length === 0 ? (
            <EmptyState icon={Mic} title="No interviews recorded" body="Progress starts at zero. Interviews are never fabricated in this prototype." />
          ) : (
            <ul className="grid gap-3">
              {list.map((x) => {
                const hidden = x.consent !== "given";
                return (
                  <li key={x.id} className="rounded-xl border border-white/10 bg-white/4 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-semibold text-white">{x.code}</p>
                      <StatusBadge status={x.consent} label={CONSENT_LABEL[x.consent]} />
                      <span className="flex-1" />
                      <ConsentSelect value={x.consent} onChange={(c) => { s.setInterviewConsent(kind, x.id, c); toast(CONSENT_LABEL[c]); }} />
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete interview ${x.code}`} onClick={() => { s.deleteInterview(kind, x.id); toast("Interview deleted"); }}><Trash2 className="size-3.5" /></Button>
                    </div>
                    {hidden ? (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" />Content hidden until consent is given.</p>
                    ) : "answer" in x ? (
                      <div className="mt-2 grid gap-1 text-sm">
                        <p className="text-xs text-muted-foreground">{PROGRAMME_BY_ID[x.programmeId]?.short} · {x.graduationYear} · {x.employmentStatus.replace("_", " ")} · job uses degree: {x.jobUsesDegree}{x.salaryBand && ` · ${x.salaryBand}`}</p>
                        <p className="text-white/90">“{x.answer}”</p>
                        {x.challenge && <p className="text-xs text-muted-foreground">Challenge: {x.challenge}</p>}
                      </div>
                    ) : "sector" in x ? (
                      <div className="mt-2 grid gap-1 text-xs text-muted-foreground"><p className="text-white/90">{x.sector} · verification interest: {x.verificationInterest}</p><p>Hard to find: {x.hardToFind}</p>{x.trustRequirements && <p>Trust needs: {x.trustRequirements}</p>}</div>
                    ) : (
                      <div className="mt-2 grid gap-1 text-xs text-muted-foreground"><p className="text-white/90">{x.roleTitle} · willing: {x.willingness}</p><p>Hidden risks: {x.hiddenRisks}</p></div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" />Prototype storage is this browser only. For real research, follow your institution&apos;s ethics and data-protection process.</p>
        </Section>
      </div>
    </>
  );
}
