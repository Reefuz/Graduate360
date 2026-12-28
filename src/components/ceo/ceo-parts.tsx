"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend as RLegend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { GlassCard } from "@/components/ui/glass-card";
import { Select, StatusBadge } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useAppStore } from "@/lib/store";
import { PROGRAMMES, YEARS } from "@/data/institution";
import type { GapRow } from "@/lib/metrics";
import { cn } from "@/lib/utils";

/** Top bar: Campus Living Lab / Lebih Cukup Living Lab, with programme and year filters. */
export function CeoTopBar({ title }: { title?: string }) {
  const filters = useAppStore((s) => s.ceoFilters);
  const set = useAppStore((s) => s.setCeoFilters);
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">
          Campus Living Lab <span className="mx-1 text-white/30">/</span> <span className="text-white">Lebih Cukup Living Lab</span>
        </p>
        {title && <h1 className="font-display mt-1 text-3xl text-white sm:text-4xl">{title}</h1>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="f-prog">Programme</label>
        <Select id="f-prog" value={filters.programmeId} onChange={(e) => set({ programmeId: e.target.value })} className="w-full sm:w-56">
          <option value="all" className="bg-ink-800">All programmes</option>
          {PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}
        </Select>
        <label className="sr-only" htmlFor="f-year">Year</label>
        <Select id="f-year" value={filters.year} onChange={(e) => set({ year: Number(e.target.value) })} className="w-full sm:w-36">
          {YEARS.map((y) => <option key={y} value={y} className="bg-ink-800">Cohort {y}</option>)}
        </Select>
      </div>
    </div>
  );
}

/** KPI card with comparison to the previous reporting period. */
export function KpiCard({
  label,
  value,
  previous,
  prevYear,
  hint,
  higherIsBetter = true,
  part,
  unit = "%",
}: {
  label: string;
  value: number;
  previous?: number | null;
  prevYear?: number | null;
  hint?: string;
  higherIsBetter?: boolean;
  part?: string;
  unit?: string;
}) {
  const delta = previous === null || previous === undefined ? null : value - previous;
  const good = delta === null ? null : higherIsBetter ? delta >= 0 : delta <= 0;
  const Icon = delta === null || Math.abs(delta) < 0.5 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <GlassCard pad="sm" className="flex min-w-0 flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">
          {part && <span className="mr-1 font-mono text-sand">{part}.</span>}
          {label}
        </p>
        <SampleBadge />
      </div>
      <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-white">
        {Math.round(value)}
        <span className="text-lg text-muted-foreground">{unit}</span>
      </p>
      {delta !== null && prevYear ? (
        <p className={cn("mt-1 flex items-center gap-1 text-xs", Math.abs(delta) < 0.5 ? "text-muted-foreground" : good ? "text-positive" : "text-danger")}>
          <Icon className="size-3.5" />
          {delta > 0 ? "+" : ""}
          {delta.toFixed(1)} pts vs {prevYear}
        </p>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">No earlier period</p>
      )}
      {hint && <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </GlassCard>
  );
}

/** Horizontal bars: employer-required level against graduate self-reported proficiency. */
export function SkillsGapBars({ rows, limit = 5 }: { rows: GapRow[]; limit?: number }) {
  const shown = rows.filter((r) => r.proficiency !== null).slice(0, limit);
  if (shown.length === 0) return <p className="text-sm text-muted-foreground">No employer requirements apply to this programme yet.</p>;
  return (
    <ul className="grid gap-3.5">
      {shown.map((r) => (
        <li key={r.skillId}>
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium text-white">{r.name}</span>
            <span className="text-muted-foreground">
              gap <span className="font-mono text-white">{r.gap.toFixed(1)}</span> · {Math.round(r.belowPct ?? 0)}% below required
            </span>
          </div>
          <div className="relative h-2.5 rounded-full bg-white/8">
            <div className="absolute inset-y-0 left-0 rounded-full bg-sand/35" style={{ width: `${(r.demandLevel / 5) * 100}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-brand-soft" style={{ width: `${((r.proficiency ?? 0) / 5) * 100}%` }} />
          </div>
        </li>
      ))}
      <li className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand-soft" />Graduate self-reported level</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-sand/50" />Employer-required level</span>
        <span>Scale 1 to 5</span>
      </li>
    </ul>
  );
}

export function SkillsGapChart({ rows }: { rows: GapRow[] }) {
  const data = rows
    .filter((r) => r.proficiency !== null)
    .slice(0, 9)
    .map((r) => ({ name: r.name, "Employer demand": +r.demandLevel.toFixed(1), "Graduate proficiency": +(r.proficiency ?? 0).toFixed(1) }));
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" domain={[0, 5]} {...axisProps} />
          <YAxis type="category" dataKey="name" {...axisProps} width={140} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip format={(v) => v.toFixed(1)} />} />
          <RLegend wrapperStyle={{ fontSize: 12, color: C.axis }} />
          <Bar dataKey="Employer demand" fill={C.sand} radius={[0, 4, 4, 0]} barSize={9} />
          <Bar dataKey="Graduate proficiency" fill={C.brand} radius={[0, 4, 4, 0]} barSize={9} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RiskLevel({ level }: { level: "High" | "Medium" | "Low" }) {
  return <StatusBadge status={level === "High" ? "rejected" : level === "Medium" ? "pending" : "draft"} label={`${level} risk`} />;
}

export function ViewAll({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-xs font-medium text-brand-soft hover:underline">
      {children}
    </Link>
  );
}
