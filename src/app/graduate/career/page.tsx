"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Briefcase, CheckCircle2, Clock, Circle, PiggyBank, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { CartesianGrid, Legend as RLegend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { EmptyState, Field, Meter, Modal, Pill, Section, Select, StatCard, StatusBadge, TextInput } from "@/components/dashboard/kit";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useMe } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { formatDuration, monthsBetween, realValue, salarySummary, totalExperienceMonths, calculateBudget } from "@/lib/calculations";
import { skillName } from "@/data/catalogue";
import { formatRM } from "@/lib/format";
import { EMPLOYMENT_LABEL, EMPLOYMENT_TYPES, LEVEL_LABEL, type EmploymentType, type Milestone } from "@/types";

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-MY", { month: "short", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);

export default function CareerPage() {
  const me = useMe();
  const career = useAppStore((s) => s.career);
  const a = useAppStore((s) => s);
  const [modal, setModal] = useState<"job" | "salary" | "milestone" | null>(null);
  const [job, setJob] = useState({ title: "", employer: "", type: "Full-time" as EmploymentType, start: today(), end: "", current: true, fieldRelevant: true });
  const [salary, setSalary] = useState({ amount: "", date: today(), note: "" });
  const [ms, setMs] = useState({ title: "", category: "Career" as Milestone["category"], targetDate: today() });
  const [contribution, setContribution] = useState("");
  const [baseYear, setBaseYear] = useState(2024);

  const sal = salarySummary(career.salaries);
  const current = career.employment.find((e) => !e.end && e.type !== "Internship");
  const totalMonths = totalExperienceMonths(career.employment);
  const budget = calculateBudget(career.budget);

  const years = useMemo(() => {
    const ys = new Set<number>();
    sal.sorted.forEach((s) => ys.add(new Date(s.date).getFullYear()));
    return [...ys].sort();
  }, [sal.sorted]);
  const minYear = years[0] ?? 2024;
  const chart = sal.sorted.map((s) => {
    const y = new Date(s.date).getFullYear();
    const real = realValue(s.amount, y, baseYear, career.inflation);
    return { date: s.date.slice(0, 7), Nominal: s.amount, "Inflation-adjusted": y >= baseYear && real !== null ? Math.round(real) : null };
  });
  const missingYears = years.filter((y) => y > baseYear && career.inflation[String(y)] === undefined);
  const latestReal = sal.current !== null && sal.sorted.length ? realValue(sal.current, new Date(sal.sorted.at(-1)!.date).getFullYear(), baseYear, career.inflation) : null;
  const savingsPct = career.savings.target > 0 ? Math.min(100, (career.savings.saved / career.savings.target) * 100) : 0;
  const monthsToGoal = budget.estimatedSavings > 0 ? Math.ceil((career.savings.target - career.savings.saved) / budget.estimatedSavings) : null;

  const submitJob = () => {
    if (job.title.trim().length < 2 || job.employer.trim().length < 2) return toast.error("Enter a job title and employer.");
    if (!job.current && (!job.end || job.end < job.start)) return toast.error("End date must be after the start date.");
    a.addEmployment({ title: job.title.trim(), employer: job.employer.trim(), type: job.type, start: job.start, end: job.current ? undefined : job.end, fieldRelevant: job.fieldRelevant });
    toast.success("Employment added", { description: "Experience, employment status and job matches have been updated." });
    setModal(null);
    setJob({ title: "", employer: "", type: "Full-time", start: today(), end: "", current: true, fieldRelevant: true });
  };
  const submitSalary = () => {
    const amount = Number(salary.amount);
    if (!Number.isFinite(amount) || amount < 100 || amount > 100000) return toast.error("Enter a monthly salary between RM 100 and RM 100,000.");
    a.addSalary({ amount: Math.round(amount), date: salary.date, note: salary.note.trim() || "Salary update" });
    toast.success("Salary recorded", { description: "Your budget income, salary insights and university analytics now use it." });
    setModal(null);
    setSalary({ amount: "", date: today(), note: "" });
  };
  const submitMilestone = () => {
    if (ms.title.trim().length < 3) return toast.error("Describe the milestone.");
    a.addMilestone({ title: ms.title.trim(), category: ms.category, targetDate: ms.targetDate, status: "planned" });
    toast.success("Milestone added");
    setModal(null);
    setMs({ title: "", category: "Career", targetDate: today() });
  };

  return (
    <>
      <PageHeader
        eyebrow="Module 5 · Career and financial progress"
        title="Career tracker"
        description="Record jobs, salary changes and milestones. Experience feeds your job matches and readiness score."
        actions={
          <>
            <Button variant="outline" onClick={() => setModal("job")}><Briefcase className="size-4" />Add employment</Button>
            <Button className="bg-brand text-white hover:bg-brand/90" onClick={() => setModal("salary")}><Plus className="size-4" />Add salary record</Button>
          </>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Current salary" value={sal.current ? formatRM(sal.current) : "None"} sub={current?.title} />
        <StatCard label="Previous salary" value={sal.previous ? formatRM(sal.previous) : "None"} />
        <StatCard
          label="Salary growth (latest change)"
          value={sal.growth !== null ? `${sal.growth >= 0 ? "+" : ""}${sal.growth.toFixed(1)}%` : "n/a"}
          tone={sal.growth !== null && sal.growth >= 0 ? "positive" : "danger"}
          sub="(current − previous) ÷ previous"
        />
        <StatCard label="Current role duration" value={current ? formatDuration(monthsBetween(current.start)) : "Not employed"} tone="sand" />
        <StatCard label="Total experience" value={formatDuration(totalMonths)} sub={<StatusBadge status={me.employmentStatus} label={EMPLOYMENT_LABEL[me.employmentStatus]} />} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Section
          title="Salary progression and purchasing power"
          description={`Inflation-adjusted values are in ${baseYear} RM using your inflation assumptions.`}
          action={
            <Select aria-label="Base year" value={baseYear} onChange={(e) => setBaseYear(Number(e.target.value))} className="w-full sm:w-36">
              {Array.from(new Set([minYear, ...years])).map((y) => <option key={y} value={y} className="bg-ink-800">Base year {y}</option>)}
            </Select>
          }
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart} margin={{ left: 4, right: 12, top: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} />
                <YAxis {...axisProps} width={48} tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`} />
                <Tooltip content={<ChartTooltip format={(v) => formatRM(v)} />} />
                <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Line type="monotone" dataKey="Nominal" stroke={C.brand} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Inflation-adjusted" stroke={C.sand} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {missingYears.length > 0 && (
            <p className="mt-3 flex items-center gap-2 text-xs text-caution">
              <AlertTriangle className="size-4" /> Add inflation assumptions for {missingYears.join(", ")} to see adjusted values for those years.
            </p>
          )}
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.keys(career.inflation).sort().map((y) => (
                <Field key={y} label={`${y} inflation %`} htmlFor={`inf-${y}`}>
                  <TextInput
                    id={`inf-${y}`}
                    inputMode="decimal"
                    defaultValue={career.inflation[y]}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v < -5 || v > 30) {
                        toast.error("Inflation must be between -5% and 30%.");
                        e.target.value = String(career.inflation[y]);
                        return;
                      }
                      a.setInflation(y, v);
                    }}
                  />
                </Field>
              ))}
            </div>
            {latestReal !== null && sal.current !== null && (
              <div className="rounded-xl border border-white/10 bg-white/4 p-3 text-sm">
                <p className="text-xs text-muted-foreground">Current salary in {baseYear} RM</p>
                <p className="font-mono text-lg font-semibold text-white">{formatRM(latestReal)}</p>
                <p className="text-xs text-muted-foreground">Nominal {formatRM(sal.current)}</p>
              </div>
            )}
          </div>
          <PrototypeNotice className="mt-4">
            Illustrative inflation assumptions, not official CPI. Salary growth does not guarantee improved purchasing power: if prices
            rise faster than pay, real income falls.
          </PrototypeNotice>
        </Section>

        <div className="grid content-start gap-5">
          <Section title="Savings progress" description={career.savings.title}>
            <div className="flex items-end justify-between">
              <p className="font-mono text-2xl font-semibold text-white">{formatRM(career.savings.saved)}</p>
              <p className="text-xs text-muted-foreground">of {formatRM(career.savings.target)}</p>
            </div>
            <Meter value={savingsPct} tone="positive" className="mt-2 h-2" label="Savings progress" />
            <p className="mt-2 text-xs text-muted-foreground">
              {Math.round(savingsPct)}% saved.{" "}
              {monthsToGoal !== null
                ? `At your planned ${formatRM(budget.estimatedSavings)} a month, about ${Math.max(0, monthsToGoal)} months to go.`
                : "Your current budget leaves no monthly savings."}
            </p>
            <div className="mt-4 flex items-end gap-2">
              <Field label="Add contribution (RM)" htmlFor="contrib" className="flex-1">
                <TextInput id="contrib" inputMode="numeric" value={contribution} onChange={(e) => setContribution(e.target.value)} placeholder="e.g. 300" />
              </Field>
              <Button
                variant="outline"
                onClick={() => {
                  const v = Number(contribution);
                  if (!Number.isFinite(v) || v <= 0 || v > 100000) return toast.error("Enter a positive amount.");
                  a.addContribution(Math.round(v));
                  setContribution("");
                  toast.success(`${formatRM(v)} added to ${career.savings.title}`);
                }}
              >
                <PiggyBank className="size-4" /> Add
              </Button>
            </div>
            <ul className="mt-4 grid gap-1 text-xs text-muted-foreground">
              {[...career.savings.contributions].reverse().slice(0, 4).map((c) => (
                <li key={c.id} className="flex justify-between"><span>{new Date(c.at).toLocaleDateString("en-MY")}</span><span className="font-mono text-white">+{formatRM(c.amount)}</span></li>
              ))}
            </ul>
          </Section>

          <Section
            title="Career milestones"
            action={<Button size="sm" variant="outline" onClick={() => setModal("milestone")}><Plus className="size-3.5" />Add</Button>}
          >
            <ul className="grid gap-2">
              {career.milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-2">
                  {m.status === "done" ? <CheckCircle2 className="size-4 shrink-0 text-positive" /> : m.status === "in_progress" ? <Clock className="size-4 shrink-0 text-sand" /> : <Circle className="size-4 shrink-0 text-muted-foreground" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">{m.title}</p>
                    <p className="text-[11px] text-muted-foreground">{m.category} · target {fmtDate(m.targetDate)}</p>
                  </div>
                  <Select
                    aria-label={`Status of ${m.title}`}
                    value={m.status}
                    onChange={(e) => { a.setMilestoneStatus(m.id, e.target.value as Milestone["status"]); toast.success("Milestone updated"); }}
                    className="h-8 w-28 text-xs"
                  >
                    <option value="planned" className="bg-ink-800">Planned</option>
                    <option value="in_progress" className="bg-ink-800">In progress</option>
                    <option value="done" className="bg-ink-800">Done</option>
                  </Select>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${m.title}`} onClick={() => a.removeMilestone(m.id)}><Trash2 className="size-3.5" /></Button>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section title="Employment history" className="xl:col-span-1">
          <ol className="relative grid gap-4 border-l border-white/10 pl-5">
            {[...career.employment].reverse().map((e) => (
              <li key={e.id} className="relative">
                <span className={`absolute -left-[1.6rem] top-1 size-3 rounded-full border-2 border-ink-900 ${!e.end ? "bg-sand" : "bg-white/30"}`} />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">{e.title}</p>
                    <p className="text-xs text-muted-foreground">{e.employer} · {e.type}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(e.start)} to {e.end ? fmtDate(e.end) : "present"} · {formatDuration(monthsBetween(e.start, e.end))}</p>
                    <div className="mt-1"><Pill tone={e.fieldRelevant ? "positive" : "caution"}>{e.fieldRelevant ? "Field-relevant" : "Outside field"}</Pill></div>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${e.title}`} onClick={() => { a.removeEmployment(e.id); toast("Employment removed"); }}><Trash2 className="size-3.5" /></Button>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Salary records">
          {sal.sorted.length === 0 ? (
            <EmptyState title="No salary records" />
          ) : (
            <ul className="divide-y divide-white/8">
              {[...sal.sorted].reverse().map((s, i, arr) => {
                const prev = arr[i + 1];
                const g = prev ? ((s.amount - prev.amount) / prev.amount) * 100 : null;
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-sm text-white">{formatRM(s.amount)}</p>
                      <p className="truncate text-xs text-muted-foreground">{fmtDate(s.date)} · {s.note}</p>
                    </div>
                    {g !== null && <span className={`font-mono text-xs ${g >= 0 ? "text-positive" : "text-danger"}`}>{g >= 0 ? "+" : ""}{g.toFixed(1)}%</span>}
                    <Button variant="ghost" size="icon-sm" aria-label="Delete salary record" onClick={() => a.removeSalary(s.id)}><Trash2 className="size-3.5" /></Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Skills development history">
          {career.skillHistory.length === 0 ? (
            <EmptyState title="No skill changes yet" />
          ) : (
            <ul className="grid gap-2.5">
              {career.skillHistory.slice(0, 8).map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-white">{skillName(h.skillId)}</p>
                    <p className="text-[11px] text-muted-foreground">{new Date(h.at).toLocaleDateString("en-MY")} · {h.source === "course" ? "Course completion" : h.source === "profile" ? "Profile edit" : "Self assessment"}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{h.from ? LEVEL_LABEL[h.from] : "None"} → <span className="text-white">{LEVEL_LABEL[h.to]}</span></span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Modal open={modal === "job"} onOpenChange={(o) => !o && setModal(null)} title="Add employment" description="A current, field-relevant role marks you as employed. A current role outside your field marks you as underemployed.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Job title" htmlFor="jt"><TextInput id="jt" value={job.title} onChange={(e) => setJob({ ...job, title: e.target.value })} /></Field>
          <Field label="Employer" htmlFor="je"><TextInput id="je" value={job.employer} onChange={(e) => setJob({ ...job, employer: e.target.value })} /></Field>
          <Field label="Type" htmlFor="jty">
            <Select id="jty" value={job.type} onChange={(e) => setJob({ ...job, type: e.target.value as EmploymentType })}>
              {EMPLOYMENT_TYPES.map((t) => <option key={t} className="bg-ink-800">{t}</option>)}
            </Select>
          </Field>
          <Field label="Start date" htmlFor="js"><TextInput id="js" type="date" value={job.start} onChange={(e) => setJob({ ...job, start: e.target.value })} /></Field>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm text-white">
            I currently work here <Switch checked={job.current} onCheckedChange={(v) => setJob({ ...job, current: v })} />
          </label>
          {!job.current && <Field label="End date" htmlFor="jend"><TextInput id="jend" type="date" value={job.end} onChange={(e) => setJob({ ...job, end: e.target.value })} /></Field>}
          <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm text-white sm:col-span-2">
            Role is relevant to my field of study <Switch checked={job.fieldRelevant} onCheckedChange={(v) => setJob({ ...job, fieldRelevant: v })} />
          </label>
        </div>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setModal(null)}>Cancel</Button><Button className="bg-brand text-white hover:bg-brand/90" onClick={submitJob}>Add employment</Button></div>
      </Modal>

      <Modal open={modal === "salary"} onOpenChange={(o) => !o && setModal(null)} title="Add salary record" description="Fictional demonstration record. The latest record becomes your current salary.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Monthly salary (RM)" htmlFor="sa"><TextInput id="sa" inputMode="numeric" value={salary.amount} onChange={(e) => setSalary({ ...salary, amount: e.target.value })} placeholder="e.g. 3800" /></Field>
          <Field label="Effective date" htmlFor="sd"><TextInput id="sd" type="date" value={salary.date} onChange={(e) => setSalary({ ...salary, date: e.target.value })} /></Field>
          <Field label="Note" htmlFor="sn" className="sm:col-span-2"><TextInput id="sn" value={salary.note} onChange={(e) => setSalary({ ...salary, note: e.target.value })} placeholder="e.g. Promotion to Data Analyst" /></Field>
        </div>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setModal(null)}>Cancel</Button><Button className="bg-brand text-white hover:bg-brand/90" onClick={submitSalary}>Save record</Button></div>
      </Modal>

      <Modal open={modal === "milestone"} onOpenChange={(o) => !o && setModal(null)} title="Add career milestone">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Milestone" htmlFor="mt" className="sm:col-span-2"><TextInput id="mt" value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} placeholder="e.g. Earn Power BI certification" /></Field>
          <Field label="Category" htmlFor="mc">
            <Select id="mc" value={ms.category} onChange={(e) => setMs({ ...ms, category: e.target.value as Milestone["category"] })}>
              {["Career", "Skills", "Financial", "Education"].map((c) => <option key={c} className="bg-ink-800">{c}</option>)}
            </Select>
          </Field>
          <Field label="Target date" htmlFor="md"><TextInput id="md" type="date" value={ms.targetDate} onChange={(e) => setMs({ ...ms, targetDate: e.target.value })} /></Field>
        </div>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setModal(null)}>Cancel</Button><Button className="bg-brand text-white hover:bg-brand/90" onClick={submitMilestone}>Add milestone</Button></div>
      </Modal>
    </>
  );
}
