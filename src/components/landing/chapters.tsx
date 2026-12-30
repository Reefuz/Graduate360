"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { LOOP_STAGES } from "@/data/framework";
import { cn } from "@/lib/utils";

/* ---------- Chapter 01: one problem, three viewpoints ---------- */

const VIEWS = [
  {
    id: "student",
    label: "Student",
    sees: "I have a job, but it doesn't use my degree, and I can't show employers what I can actually do.",
    gives: "A Skills Passport that separates self-reported, evidenced and verified skills.",
    href: "/student",
    cta: "Open Skills Passport",
  },
  {
    id: "employer",
    label: "Employer",
    sees: "We get plenty of applications. A transcript doesn't tell us who can do the work.",
    gives: "Verification of real project evidence, and a direct line to tell universities which competencies are missing.",
    href: "/employer",
    cta: "Open Employer Verification",
  },
  {
    id: "ceo",
    label: "CEO",
    sees: "Our employment rate looks excellent. We may not notice when a programme starts to slip.",
    gives: "An early warning by programme, the evidence behind it, a recommended action and a before-and-after check.",
    href: "/ceo",
    cta: "Open CEO Dashboard",
  },
] as const;

export function GapViews() {
  const [active, setActive] = useState<(typeof VIEWS)[number]["id"]>("ceo");
  const view = VIEWS.find((v) => v.id === active)!;
  return (
    <div>
      <div role="tablist" aria-label="Viewpoint" className="flex gap-6 border-b border-white/10">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            id={`gap-tab-${v.id}`}
            type="button"
            role="tab"
            aria-selected={active === v.id}
            aria-controls="gap-panel"
            onClick={() => setActive(v.id)}
            className={cn(
              "-mb-px border-b-2 pb-3 text-sm font-medium transition-colors",
              active === v.id ? "border-white text-white" : "border-transparent text-neutral-500 hover:text-neutral-200",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div id="gap-panel" role="tabpanel" aria-labelledby={`gap-tab-${view.id}`} className="grid gap-6 pt-8 md:grid-cols-2 md:gap-12">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">What they see</p>
          <p className="mt-3 text-balance text-2xl leading-snug text-white sm:text-[1.7rem]">“{view.sees}”</p>
        </div>
        <div className="flex flex-col">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">What Graduate360 gives them</p>
          <p className="mt-3 text-pretty text-lg leading-relaxed text-neutral-300">{view.gives}</p>
          <Link href={view.href} className="group mt-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-white">
            <span className="border-b border-white/30 pb-0.5 transition-colors group-hover:border-white">{view.cta}</span>
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
      <p className="mt-8 text-xs text-neutral-600">Viewpoints are framing statements for the demo, not interview quotations.</p>
    </div>
  );
}

/* ---------- Chapter 02: six-stage feedback loop stepper ---------- */

export function LoopStepper() {
  const [i, setI] = useState(0);
  const stage = LOOP_STAGES[i];
  const last = LOOP_STAGES.length - 1;
  return (
    <div>
      <ol className="grid grid-cols-6 gap-1.5" aria-label="Feedback loop stages">
        {LOOP_STAGES.map((s, k) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setI(k)}
              aria-current={k === i ? "step" : undefined}
              aria-label={`Stage ${s.id}: ${s.title}`}
              className="group block w-full text-left"
            >
              <span className={cn("block h-[3px] rounded-full transition-colors", k <= i ? "bg-brand" : "bg-white/12 group-hover:bg-white/30")} />
              <span className={cn("mt-3 hidden font-mono text-[11px] sm:block", k === i ? "text-white" : "text-neutral-500")}>0{s.id}</span>
              <span className={cn("hidden text-sm leading-tight sm:block", k === i ? "text-white" : "text-neutral-500 group-hover:text-neutral-300")}>{s.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14" aria-live="polite">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">Stage 0{stage.id} of 06</p>
          <h3 className="mt-2 text-4xl font-semibold tracking-tight text-white sm:text-5xl">{stage.title}</h3>
          <p className="mt-2 text-lg text-neutral-400">{stage.subtext}</p>
          <p className="mt-5 text-pretty leading-relaxed text-neutral-300">{stage.explanation}</p>
          <div className="mt-8 flex items-center gap-3">
            <button type="button" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Previous stage" className="grid size-10 place-items-center rounded-full border border-white/15 text-white transition-colors hover:bg-white/10 disabled:opacity-30">
              <ArrowLeft className="size-4" />
            </button>
            <button type="button" onClick={() => setI(i === last ? 0 : i + 1)} aria-label={i === last ? "Back to the first stage" : "Next stage"} className="grid size-10 place-items-center rounded-full border border-white/15 text-white transition-colors hover:bg-white/10">
              <ArrowRight className="size-4" />
            </button>
            <Link href={stage.module.href} className="ml-2 text-sm text-neutral-300 underline decoration-white/25 underline-offset-4 hover:text-white">
              {stage.module.name}
            </Link>
          </div>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">Proof we would look for</p>
          <ul className="mt-3 grid gap-2">
            {stage.evidence.map((e, k) => (
              <li key={e} className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <span className="font-mono text-xs text-neutral-500">{String.fromCharCode(97 + k)}</span>
                <span className="text-sm leading-relaxed text-neutral-200">{e}</span>
              </li>
            ))}
          </ul>
          {i >= 4 && <p className="mt-3 text-xs text-neutral-500">Long-term link. Not observable within one semester.</p>}
        </div>
      </div>
    </div>
  );
}
