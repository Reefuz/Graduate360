"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Info, CheckCircle2, Circle } from "lucide-react";
import { ScoreRing } from "@/components/charts/score-ring";
import { Meter, Section } from "@/components/dashboard/kit";
import { COMPONENT_LABEL, READINESS_WEIGHTS, type Readiness } from "@/lib/readiness";
import { cn } from "@/lib/utils";

const KEYS = ["academic", "skills", "experience", "preparation"] as const;

const FORMULA: Record<(typeof KEYS)[number], string> = {
  academic: "Base by level (Diploma 55, Bachelor 65, Master 75, PhD 80) plus CGPA ÷ 4 × 20, capped at 100.",
  skills: "70% technical, 30% soft. Each is average proficiency ÷ 5, scaled down if you list fewer than 6 technical or 4 soft skills.",
  experience: "Months of work, part-time or internship experience ÷ 24, capped at 100.",
  preparation: "Five checks worth 20 points each: resume, profile 80%+, a completed course, an application, an active milestone with interests.",
};

export function ReadinessPanel({ r, compact = false }: { r: Readiness; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Section
      title="Graduate Readiness Score"
      description="Career guidance indicator, not a prediction or guarantee of employment."
      action={
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-soft hover:bg-white/6"
        >
          <Info className="size-3.5" /> How it is calculated
          <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
        </button>
      }
    >
      <div className={cn("grid items-center gap-6", !compact && "md:grid-cols-[auto_1fr]")}>
        <div className="flex justify-center">
          <ScoreRing value={r.overall} size={compact ? 170 : 200} stroke={13} label="Graduate Readiness Score" />
        </div>
        <div className="grid gap-3.5">
          {KEYS.map((k) => (
            <div key={k}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                <span className="text-white/90">{COMPONENT_LABEL[k]}</span>
                <span className="text-xs text-muted-foreground">
                  <span className="font-mono text-white">{r[k]}%</span> × {READINESS_WEIGHTS[k] * 100}% ={" "}
                  <span className="font-mono text-sand">{(r[k] * READINESS_WEIGHTS[k]).toFixed(1)} pts</span>
                </span>
              </div>
              <Meter value={r[k]} tone={r[k] >= 75 ? "positive" : r[k] >= 50 ? "brand" : "caution"} label={COMPONENT_LABEL[k]} />
            </div>
          ))}
        </div>
      </div>

      {open && (
        <div className="mt-5 grid gap-3 rounded-2xl border border-white/10 bg-white/4 p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="text-white/90">
            Overall = 25% academic + 35% skills + 20% experience + 20% career preparation. Each component is scored 0 to 100 from
            your profile.
          </p>
          {KEYS.map((k) => (
            <p key={k}>
              <span className="font-medium text-white/90">{COMPONENT_LABEL[k]}:</span> {FORMULA[k]}
            </p>
          ))}
          <div className="grid gap-1.5 pt-1">
            {r.checks.map((c) => (
              <Link key={c.label} href={c.href} className="flex items-center gap-2 hover:text-white">
                {c.done ? <CheckCircle2 className="size-3.5 text-positive" /> : <Circle className="size-3.5" />} {c.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Strengths</p>
          {r.strengths.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {r.strengths.map((s) => (
                <li key={s} className="rounded-full border border-positive/25 bg-positive/10 px-2.5 py-1 text-xs text-positive">{s}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">No component above 75 yet.</p>
          )}
          <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Needs improvement</p>
          {r.improvements.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {r.improvements.map((s) => (
                <li key={s} className="rounded-full border border-caution/25 bg-caution/10 px-2.5 py-1 text-xs text-caution">{s}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">Every component is at 70 or above.</p>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Personalised recommendations</p>
          <ul className="grid gap-2">
            {r.suggestions.map((s) => (
              <li key={s.text}>
                <Link href={s.href} className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm hover:border-white/20">
                  <span className="min-w-0 flex-1 text-white/90">{s.text}</span>
                  <span className="shrink-0 font-mono text-xs text-sand">+{s.gain.toFixed(1)}</span>
                  <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground group-hover:text-white" />
                </Link>
              </li>
            ))}
            {r.suggestions.length === 0 && <li className="text-xs text-muted-foreground">You have completed every recommended step.</li>}
          </ul>
          <p className="mt-2 text-[11px] text-muted-foreground">Numbers show the estimated overall points gained.</p>
        </div>
      </div>
    </Section>
  );
}
