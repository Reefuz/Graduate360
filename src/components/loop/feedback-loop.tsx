"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, RotateCcw, Search, Info } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { LOOP_STAGES, LOOP_TITLE, type LoopStage } from "@/data/framework";
import { useAppStore } from "@/lib/store";
import { kpis, records } from "@/lib/metrics";
import { verifiedCoverage } from "@/lib/passport";
import { cn } from "@/lib/utils";

const R = 37; // node radius as % of the diagram
const pos = (i: number) => {
  const a = ((-90 + i * 60) * Math.PI) / 180;
  return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a), a };
};

function arcPath(i: number) {
  const gap = (25 * Math.PI) / 180;
  const a1 = ((-90 + i * 60) * Math.PI) / 180 + gap;
  const a2 = ((-90 + (i + 1) * 60) * Math.PI) / 180 - gap;
  const r = R;
  const p1 = { x: 50 + r * Math.cos(a1), y: 50 + r * Math.sin(a1) };
  const p2 = { x: 50 + r * Math.cos(a2), y: 50 + r * Math.sin(a2) };
  return `M ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y}`;
}

/** SAMPLE indicator per stage, used only to prompt discussion about the weakest link. */
function useIndicators() {
  const { students, projects, filters } = useAppStore(useShallow((s) => ({ students: s.students, projects: s.projects, filters: s.ceoFilters })));
  return useMemo(() => {
    const k = kpis(records(filters.programmeId, filters.year));
    const cov = verifiedCoverage(students, projects);
    const withVerified = students.filter((s) => s.shareWithEmployers && projects.some((p) => p.studentId === s.id && p.status === "verified")).length;
    const values: Record<NonNullable<LoopStage["indicator"]>, { value: number; label: string } | null> = {
      verified: { value: cov.verifiedPct, label: "of claimed skills are verified (Skills Passport)" },
      match: { value: k.matchRate, label: "degree-job alignment (outcome survey)" },
      chooseAgain: { value: k.chooseAgainRate, label: "would choose the university again (outcome survey)" },
      recommend: { value: students.length ? (withVerified / students.length) * 100 : 0, label: "of students share a verified record with employers" },
      enrolment: null,
    };
    return values;
  }, [students, projects, filters]);
}

export function FeedbackLoop({ className }: { className?: string }) {
  const [selected, setSelected] = useState(2);
  const [weakMode, setWeakMode] = useState(false);
  const ind = useIndicators();
  const measured = LOOP_STAGES.filter((s) => s.indicator && ind[s.indicator]);
  const weakest = measured.reduce<LoopStage | null>((min, s) => (!min || ind[s.indicator!]!.value < ind[min.indicator!]!.value ? s : min), null);
  const stage = LOOP_STAGES.find((s) => s.id === selected)!;
  const value = stage.indicator ? ind[stage.indicator] : null;

  const nodeClass = (s: LoopStage) =>
    cn(
      "rounded-2xl border px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      s.id === 2 ? "border-2 border-brand bg-[#1d2c4f]" : "border-white/14 bg-ink-800",
      selected === s.id && "ring-2 ring-white/60",
      weakMode && weakest?.id === s.id && "ring-2 ring-caution",
      "hover:-translate-y-0.5 hover:border-white/30",
    );

  return (
    <div className={cn("grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]", className)}>
      {/* Circular diagram (tablet and up) */}
      <div className="relative mx-auto hidden aspect-square w-full max-w-[600px] sm:block">
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <marker id="loop-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10Z" fill="#8db4ff" />
            </marker>
          </defs>
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgb(255 255 255 / 0.05)" strokeWidth="6" />
          {LOOP_STAGES.map((_, i) => (
            <path key={i} d={arcPath(i)} fill="none" stroke="#8db4ff" strokeOpacity={i === 5 ? 0.9 : 0.55} strokeWidth="0.6" strokeDasharray={i === 5 ? "1.4 1" : undefined} markerEnd="url(#loop-arrow)" />
          ))}
        </svg>
        <div className="absolute left-1/2 top-1/2 w-[38%] -translate-x-1/2 -translate-y-1/2 text-center">
          <p className="text-balance text-lg font-medium leading-snug text-white md:text-xl">{LOOP_TITLE}</p>
          <p className="mt-2 text-[11px] text-muted-foreground">Proposed theory of change. Not a guarantee of income or profit.</p>
        </div>
        {LOOP_STAGES.map((s, i) => {
          const p = pos(i);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelected(s.id)}
              onMouseEnter={() => setSelected(s.id)}
              onFocus={() => setSelected(s.id)}
              aria-pressed={selected === s.id}
              className={cn("absolute z-10 w-[27%] -translate-x-1/2 -translate-y-1/2", nodeClass(s))}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
            >
              <span className="block font-mono text-[10px] text-muted-foreground">{s.id}</span>
              <span className="block text-sm font-semibold leading-tight text-white">{s.title}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{s.subtext}</span>
            </button>
          );
        })}
      </div>

      {/* Linear version (mobile) */}
      <div className="sm:hidden">
        <p className="font-display mb-4 text-balance text-2xl text-white">{LOOP_TITLE}</p>
        <ol className="grid gap-1">
          {LOOP_STAGES.map((s, i) => (
            <li key={s.id} className="grid justify-items-center gap-1">
              <button type="button" onClick={() => setSelected(s.id)} aria-pressed={selected === s.id} className={cn("w-full", nodeClass(s))}>
                <span className="text-sm font-semibold text-white">{s.id}. {s.title}</span>
                <span className="block text-xs text-muted-foreground">{s.subtext}</span>
              </button>
              {i < LOOP_STAGES.length - 1 ? <ArrowDown className="size-4 text-brand-soft" aria-hidden /> : <p className="flex items-center gap-1 text-xs text-brand-soft"><RotateCcw className="size-3.5" /> back to Quality education</p>}
            </li>
          ))}
        </ol>
      </div>

      {/* Stage details */}
      <div className="glass rounded-3xl p-5" aria-live="polite">
        <p className="font-mono text-xs text-muted-foreground">Stage {stage.id} of 6</p>
        <h3 className="mt-1 text-lg font-semibold text-white">{stage.title}</h3>
        <p className="text-sm text-brand-soft">{stage.subtext}</p>
        <p className="mt-3 text-sm leading-relaxed text-white/85">{stage.explanation}</p>
        <p className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Evidence that could show progress</p>
        <ul className="grid gap-1 text-sm text-muted-foreground">
          {stage.evidence.map((e) => <li key={e}>• {e}</li>)}
        </ul>
        <div className="mt-4 rounded-xl border border-white/10 bg-white/4 p-3">
          <p className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Current indicator {value && <SampleBadge />}
          </p>
          {value ? (
            <p className="mt-1 text-sm text-white"><span className="font-mono text-xl font-semibold">{Math.round(value.value)}%</span> {value.label}</p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">Not measurable within one semester. Treat as a long-term hypothesis.</p>
          )}
        </div>
        <Link href={stage.module.href} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-soft hover:underline">
          Supported by {stage.module.name} <ArrowUpRight className="size-3.5" />
        </Link>
        <div className="mt-5 border-t border-white/10 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setWeakMode(true);
              if (weakest) setSelected(weakest.id);
            }}
          >
            <Search className="size-3.5" /> Explore the weakest link
          </Button>
          {weakMode && weakest && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              On SAMPLE DATA the lowest measurable indicator is {weakest.title}. Indicators use different measures, so treat this as a prompt for which arrow to test first, not a ranking.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
