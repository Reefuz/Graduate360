"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Field, Section, Segmented, StatCard, TextInput } from "@/components/dashboard/kit";
import { ChartTooltip, C, Legend, SERIES, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useMe } from "@/hooks/use-demo";
import { useAppStore } from "@/lib/store";
import { calculateBudget } from "@/lib/calculations";
import { SALARY_BY_INDUSTRY, SALARY_BY_QUALIFICATION, SALARY_BY_TITLE } from "@/data/catalogue";
import { formatRM } from "@/lib/format";
import type { Budget } from "@/types";

const FIELDS: { key: keyof Budget; label: string }[] = [
  { key: "income", label: "Monthly income" },
  { key: "rent", label: "Rent" },
  { key: "food", label: "Food" },
  { key: "transport", label: "Transportation" },
  { key: "utilities", label: "Utilities" },
  { key: "other", label: "Other expenses" },
  { key: "savingsCommitment", label: "Savings commitments (e.g. PTPTN, EPF top-up)" },
];

export default function SalaryPage() {
  const me = useMe();
  const career = useAppStore((s) => s.career);
  const setBudget = useAppStore((s) => s.setBudget);
  const setOffered = useAppStore((s) => s.setOfferedSalary);
  const [view, setView] = useState<"industry" | "title" | "qualification">("industry");
  const [draft, setDraft] = useState<Record<keyof Budget, string>>(
    () => Object.fromEntries(Object.entries(career.budget).map(([k, v]) => [k, String(v)])) as Record<keyof Budget, string>,
  );
  const [offerDraft, setOfferDraft] = useState(career.offeredSalary ? String(career.offeredSalary) : "");

  const parsed = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, Number(v)])) as unknown as Budget;
  const invalid = (Object.keys(draft) as (keyof Budget)[]).filter((k) => draft[k] === "" || !Number.isFinite(parsed[k]) || parsed[k] < 0 || parsed[k] > 100000);
  const result = calculateBudget(invalid.length ? career.budget : parsed);
  const offered = Number(offerDraft);
  const offerValid = offerDraft !== "" && Number.isFinite(offered) && offered > 0;
  const offerBudget = offerValid ? calculateBudget({ ...(invalid.length ? career.budget : parsed), income: offered }) : null;

  const data =
    view === "industry"
      ? SALARY_BY_INDUSTRY.map((d) => ({ name: d.industry, Min: d.min, Median: d.median, Max: d.max }))
      : view === "title"
        ? SALARY_BY_TITLE.map((d) => ({ name: d.title, Min: d.min, Median: d.median, Max: d.max }))
        : SALARY_BY_QUALIFICATION.map((d) => ({ name: d.level, Min: d.min, Median: d.median, Max: d.max }));

  const expenses = [
    { name: "Rent", value: parsed.rent },
    { name: "Food", value: parsed.food },
    { name: "Transport", value: parsed.transport },
    { name: "Utilities", value: parsed.utilities },
    { name: "Other", value: parsed.other },
    { name: "Savings commitments", value: parsed.savingsCommitment },
  ].filter((e) => Number.isFinite(e.value) && e.value > 0);

  const compare = [
    { name: "Current", value: me.currentSalary ?? 0 },
    { name: "Expected", value: me.expectedSalary },
    ...(offerValid ? [{ name: "Offered", value: offered }] : []),
    { name: "Bachelor's median", value: SALARY_BY_QUALIFICATION[1].median },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Module 2 · Salary transparency"
        title="Salary insights"
        description="Compare illustrative salary ranges and see what an income leaves you after living costs. Calculations update as you type."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current salary" value={me.currentSalary ? formatRM(me.currentSalary) : "None"} sub={me.currentTitle} />
        <StatCard label="Expected salary" value={formatRM(me.expectedSalary)} tone="sand" />
        <StatCard label="Monthly disposable income" value={formatRM(result.disposable)} tone={result.disposable >= 0 ? "positive" : "danger"} />
        <StatCard label="Estimated monthly savings" value={formatRM(result.estimatedSavings)} tone={result.estimatedSavings >= 0 ? "positive" : "danger"} sub={result.estimatedSavings < 0 ? "Shortfall" : undefined} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.2fr]">
        <Section
          title="Monthly budget calculator"
          description="Total expenses = rent + food + transport + utilities + other. Disposable = income − expenses. Savings = disposable − commitments."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <Field key={f.key} label={`${f.label} (RM)`} htmlFor={f.key} className={f.key === "savingsCommitment" ? "sm:col-span-2" : undefined}>
                <TextInput
                  id={f.key}
                  inputMode="decimal"
                  value={draft[f.key]}
                  aria-invalid={invalid.includes(f.key)}
                  onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                />
                {invalid.includes(f.key) && <p className="text-xs text-danger">Enter an amount from 0 to 100,000.</p>}
              </Field>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/4 p-4 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Total expenses</p>
              <p className="font-mono text-lg font-semibold text-white">{formatRM(result.totalExpenses, true)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Disposable income</p>
              <p className={`font-mono text-lg font-semibold ${result.disposable < 0 ? "text-danger" : "text-white"}`}>{formatRM(result.disposable, true)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Est. savings</p>
              <p className={`font-mono text-lg font-semibold ${result.estimatedSavings < 0 ? "text-danger" : "text-positive"}`}>{formatRM(result.estimatedSavings, true)}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(Object.fromEntries(Object.entries(career.budget).map(([k, v]) => [k, String(v)])) as Record<keyof Budget, string>);
              }}
            >
              Revert
            </Button>
            <Button
              className="bg-brand text-white hover:bg-brand/90"
              disabled={invalid.length > 0}
              onClick={() => {
                setBudget(parsed);
                toast.success("Budget saved", { description: "Your dashboard and career tracker now use these figures." });
              }}
            >
              <Save className="size-4" /> Save budget
            </Button>
          </div>
        </Section>

        <div className="grid content-start gap-5">
          <Section title="Where the money goes">
            <div className="grid items-center gap-4 sm:grid-cols-[13rem_1fr]">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenses} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="90%" paddingAngle={2} stroke="none">
                      {expenses.map((e, i) => <Cell key={e.name} fill={SERIES[i % SERIES.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip format={(v) => formatRM(v)} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="grid gap-2 text-sm">
                {expenses.map((e, i) => (
                  <li key={e.name} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-sm" style={{ background: SERIES[i % SERIES.length] }} />
                    <span className="flex-1 text-muted-foreground">{e.name}</span>
                    <span className="font-mono text-white">{formatRM(e.value)}</span>
                    <span className="w-10 text-right font-mono text-xs text-muted-foreground">{parsed.income > 0 ? Math.round((e.value / parsed.income) * 100) : 0}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Section>

          <Section title="Test a job offer" description="Enter an offered monthly salary, or use “Check this offer” on any vacancy.">
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Offered salary (RM)" htmlFor="offer" className="w-full sm:w-48">
                <TextInput id="offer" inputMode="numeric" value={offerDraft} onChange={(e) => setOfferDraft(e.target.value)} placeholder="e.g. 3800" />
              </Field>
              <Button variant="outline" disabled={!offerValid} onClick={() => { setOffered(offered); toast.success("Offer saved for comparison"); }}>
                Save offer
              </Button>
            </div>
            {offerBudget && (
              <p className="mt-3 text-sm text-muted-foreground">
                With this offer and your current expenses you would keep <span className="font-mono text-white">{formatRM(offerBudget.disposable)}</span> a month and
                save about <span className="font-mono text-positive">{formatRM(offerBudget.estimatedSavings)}</span>, which is{" "}
                <span className="font-mono text-white">{formatRM(offerBudget.estimatedSavings - result.estimatedSavings)}</span> more than now.
              </p>
            )}
            <div className="mt-4 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compare} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid {...gridProps} horizontal={false} vertical />
                  <XAxis type="number" {...axisProps} tickFormatter={(v) => `${v / 1000}k`} />
                  <YAxis type="category" dataKey="name" {...axisProps} width={110} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => formatRM(v)} />} />
                  <Bar dataKey="value" name="Monthly salary" radius={[0, 6, 6, 0]}>
                    {compare.map((c) => <Cell key={c.name} fill={c.name === "Offered" ? C.positive : c.name === "Current" ? C.caution : c.name === "Expected" ? C.sand : C.brand} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Section>
        </div>
      </div>

      <Section
        className="mt-5"
        title="Illustrative salary comparison"
        description="Monthly salary range for fresh graduates (minimum, median, maximum)."
        action={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "industry", label: "By industry" },
              { value: "title", label: "By job title" },
              { value: "qualification", label: "By qualification" },
            ]}
          />
        }
      >
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ left: 0, right: 8 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} interval={0} angle={view === "qualification" ? 0 : -18} textAnchor={view === "qualification" ? "middle" : "end"} height={view === "qualification" ? 30 : 64} />
              <YAxis {...axisProps} width={44} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => formatRM(v)} />} />
              <Bar dataKey="Min" fill={C.muted} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Median" fill={C.brand} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Max" fill={C.sand} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Legend items={[{ label: "Minimum", color: C.muted }, { label: "Median", color: C.brand }, { label: "Maximum", color: C.sand }]} />
          <PrototypeNotice>Fictional prototype salary data. Not verified Malaysian market statistics.</PrototypeNotice>
        </div>
      </Section>
    </>
  );
}
