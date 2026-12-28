"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Briefcase, MapPin, TrendingUp, Sparkles, BadgeCheck } from "lucide-react";
import { ScoreRing } from "@/components/charts/score-ring";

const SKILLS = [
  { name: "SQL", have: 4, need: 4 },
  { name: "Power BI", have: 2, need: 4 },
  { name: "Python", have: 3, need: 4 },
];

const BARS = [38, 52, 46, 64, 58, 76, 88];

/** Animated product mock-up built from the same visual language as the app. */
export function PlatformPreview() {
  const reduce = useReducedMotion();
  const float = (d: number, dur = 6) =>
    reduce ? {} : { animate: { y: [0, -10, 0] }, transition: { duration: dur, repeat: Infinity, ease: "easeInOut" as const, delay: d } };

  return (
    <div className="relative mx-auto w-full max-w-[34rem]" aria-hidden>
      <div className="absolute -inset-10 -z-10 rounded-full bg-electric/25 blur-[90px]" />

      {/* Main window */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 40, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="glass glass-strong rounded-[2rem] p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-rose-400/80" />
          <span className="size-2.5 rounded-full bg-amber-300/80" />
          <span className="size-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-3 h-2 w-28 rounded-full bg-white/10" />
        </div>

        <div className="grid grid-cols-[auto_1fr] items-center gap-5">
          <ScoreRing value={78} size={132} stroke={11} showMax={false} sublabel="Ready" />
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-glow">Graduate Readiness</p>
            {[
              ["Academic", 85],
              ["Skills", 72],
              ["Experience", 65],
              ["Preparation", 90],
            ].map(([k, v]) => (
              <div key={k as string}>
                <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                  <span>{k}</span>
                  <span className="font-mono text-white">{v}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-electric to-cyan-glow"
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${v}%` }}
                    transition={{ duration: 1.2, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 items-end gap-2 rounded-2xl border border-white/10 bg-white/5 p-3">
          <div className="col-span-2 flex h-16 items-end gap-1.5">
            {BARS.map((h, i) => (
              <motion.div
                key={i}
                className="flex-1 rounded-t-md bg-gradient-to-t from-electric/40 to-cyan-glow/90"
                initial={reduce ? false : { height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ duration: 0.9, delay: 0.9 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              />
            ))}
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Salary trend</p>
            <p className="flex items-center justify-end gap-1 font-mono text-lg font-bold text-emerald-300">
              <TrendingUp className="size-4" /> +18%
            </p>
          </div>
        </div>
      </motion.div>

      {/* Floating job card */}
      <motion.div {...float(0.4, 7)} className="absolute -left-4 -top-6 hidden w-56 sm:block sm:-left-10">
        <div className="glass glass-strong rounded-2xl p-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-electric/25">
              <Briefcase className="size-4 text-cyan-glow" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">Junior Data Analyst</p>
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <MapPin className="size-3" /> Kuala Lumpur
              </p>
            </div>
            <span className="ml-auto rounded-full bg-emerald-400/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">91%</span>
          </div>
        </div>
      </motion.div>

      {/* Floating skill gap card */}
      <motion.div {...float(1.2, 8)} className="absolute -bottom-10 -right-2 hidden w-60 sm:-right-8 sm:block">
        <div className="glass glass-strong rounded-2xl p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-glow">
            <Sparkles className="size-3" /> Skill gap
          </p>
          <div className="space-y-2">
            {SKILLS.map((s) => (
              <div key={s.name} className="flex items-center gap-2 text-[11px]">
                <span className="w-14 shrink-0 text-white/90">{s.name}</span>
                <div className="relative h-1.5 flex-1 rounded-full bg-white/10">
                  <div
                    className={s.have >= s.need ? "h-full rounded-full bg-emerald-400" : "h-full rounded-full bg-amber-300"}
                    style={{ width: `${(s.have / 5) * 100}%` }}
                  />
                  <span className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-white/60" style={{ left: `${(s.need / 5) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <motion.div {...float(0.8, 6)} className="absolute -right-3 top-10 hidden sm:block">
        <div className="glass glass-strong flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-semibold text-white">
          <BadgeCheck className="size-4 text-cyan-glow" /> Shortlisted
        </div>
      </motion.div>
    </div>
  );
}
