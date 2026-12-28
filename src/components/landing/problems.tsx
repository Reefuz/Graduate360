import {
  Target,
  Wallet,
  Puzzle,
  Handshake,
  LineChart,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/utils";

interface Problem {
  n: string;
  icon: LucideIcon;
  title: string;
  problem: string;
  solution: string;
  module: string;
  points: string[];
  accent: string;
  visual: "match" | "salary" | "skills" | "collab" | "finance";
}

const PROBLEMS: Problem[] = [
  {
    n: "01",
    icon: Target,
    title: "Graduate underemployment",
    problem: "Graduates accept roles unrelated to their degree because they cannot tell which jobs genuinely fit their qualifications.",
    solution:
      "Smart Job Matching scores every vacancy with a transparent formula, then explains why a role is recommended and which skills are missing.",
    module: "Module 1 · Smart Job Matching",
    points: ["Qualification relevance 30%", "Skills compatibility 40%", "Experience 20% · Interests 10%"],
    accent: "text-cyan-glow bg-cyan-glow/15",
    visual: "match",
  },
  {
    n: "02",
    icon: Wallet,
    title: "Low graduate starting salaries",
    problem: "Offers arrive without context. Graduates cannot easily tell if a salary is fair, or what is left after rent and daily costs.",
    solution:
      "Salary Transparency compares pay by industry, role and qualification, and an interactive calculator shows disposable income and savings.",
    module: "Module 2 · Salary Transparency",
    points: ["Compare by industry and job title", "Rent, food and transport planner", "Instant disposable income"],
    accent: "text-emerald-300 bg-emerald-400/15",
    visual: "salary",
  },
  {
    n: "03",
    icon: Puzzle,
    title: "Graduate skill mismatch",
    problem: "Curricula and employer needs drift apart. Graduates do not know which skills employers want, or how far they are from them.",
    solution:
      "Skill Gap Analysis compares your proficiency with employer requirements, recommends training and updates your readiness as you learn.",
    module: "Module 3 · Skill Gap Analysis",
    points: ["Proficiency vs required level", "Personalised learning paths", "Live skill readiness"],
    accent: "text-violet-glow bg-violet-glow/15",
    visual: "skills",
  },
  {
    n: "04",
    icon: Handshake,
    title: "Weak university-industry collaboration",
    problem: "Universities rarely see what industry needs, and employers struggle to reach and shape the right talent early.",
    solution:
      "The Collaboration Portal lets employers publish internships and projects while universities see demand, skill gaps and graduate outcomes.",
    module: "Module 4 · Collaboration Portal",
    points: ["Internships and trainee programmes", "Industry demand for universities", "Employer partnerships"],
    accent: "text-sky-300 bg-sky-400/15",
    visual: "collab",
  },
  {
    n: "05",
    icon: LineChart,
    title: "Wage stagnation and long-term financial instability",
    problem: "Slow pay growth and rising costs make it hard to build savings. Graduates lack a view of their financial trajectory.",
    solution:
      "The Career and Financial Tracker records salary history, milestones and savings, with a clearly labelled purchasing-power comparison.",
    module: "Module 5 · Career & Financial Tracker",
    points: ["Salary history and growth", "Milestones and savings goals", "Inflation-aware comparison"],
    accent: "text-amber-300 bg-amber-300/15",
    visual: "finance",
  },
];

function Visual({ kind }: { kind: Problem["visual"] }) {
  switch (kind) {
    case "match":
      return (
        <div className="space-y-2.5">
          {[
            ["Data Analyst", 91],
            ["BI Trainee", 84],
            ["Marketing Exec", 52],
          ].map(([t, s]) => (
            <div key={t as string} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <span className="flex-1 text-xs text-white">{t}</span>
              <div className="h-1.5 w-20 rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-electric to-cyan-glow" style={{ width: `${s}%` }} />
              </div>
              <span className="w-9 text-right font-mono text-xs font-bold text-white">{s}%</span>
            </div>
          ))}
        </div>
      );
    case "salary":
      return (
        <div className="flex h-28 items-end gap-2">
          {[
            ["IT", 62],
            ["Fin", 74],
            ["Mfg", 48],
            ["Log", 41],
            ["Edu", 36],
          ].map(([t, h]) => (
            <div key={t as string} className="flex h-full flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full flex-1 items-end">
                <div className="w-full rounded-t-lg bg-gradient-to-t from-emerald-500/40 to-emerald-300/90" style={{ height: `${h}%` }} />
              </div>
              <span className="text-[10px] text-muted-foreground">{t}</span>
            </div>
          ))}
        </div>
      );
    case "skills":
      return (
        <div className="space-y-2.5">
          {[
            ["SQL", 4, 4],
            ["Power BI", 2, 4],
            ["Python", 3, 4],
            ["Communication", 4, 3],
          ].map(([t, have, need]) => (
            <div key={t as string} className="flex items-center gap-3 text-xs">
              <span className="w-24 text-white/90">{t}</span>
              <div className="relative h-1.5 flex-1 rounded-full bg-white/10">
                <div
                  className={cn("h-full rounded-full", (have as number) >= (need as number) ? "bg-emerald-400" : "bg-amber-300")}
                  style={{ width: `${((have as number) / 5) * 100}%` }}
                />
                <span className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded bg-white/70" style={{ left: `${((need as number) / 5) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      );
    case "collab":
      return (
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["24", "Internships"],
            ["9", "Projects"],
            ["15", "Partners"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-xl border border-white/10 bg-white/5 py-3">
              <p className="font-mono text-xl font-bold text-white">{n}</p>
              <p className="text-[10px] text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>
      );
    case "finance":
      return (
        <svg viewBox="0 0 220 90" className="h-28 w-full" role="img" aria-label="Illustrative salary growth line">
          <defs>
            <linearGradient id="fin-line" x1="0" x2="1">
              <stop offset="0" stopColor="#3b82ff" />
              <stop offset="1" stopColor="#4fd8f5" />
            </linearGradient>
            <linearGradient id="fin-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b82ff" stopOpacity="0.35" />
              <stop offset="1" stopColor="#3b82ff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 72 L40 66 L80 60 L120 48 L160 40 L220 18 L220 90 L0 90Z" fill="url(#fin-area)" />
          <path d="M0 72 L40 66 L80 60 L120 48 L160 40 L220 18" fill="none" stroke="url(#fin-line)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M0 72 L220 52" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 4" />
        </svg>
      );
  }
}

export function Problems() {
  return (
    <section id="problems" className="scroll-mt-24 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-16 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-glow">Five problems, one platform</p>
          <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
            What holds Malaysian graduates back, and how Graduate360 responds
          </h2>
          <p className="mt-4 text-muted-foreground">
            Each challenge maps to a dedicated module. All five modules share the same graduate, employer and skill data, so
            progress in one place improves every other view.
          </p>
        </Reveal>

        <div className="space-y-6">
          {PROBLEMS.map((p, i) => {
            const Icon = p.icon;
            return (
              <Reveal key={p.n} delay={0.05}>
                <GlassCard interactive pad="lg" className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
                  <div className={cn(i % 2 === 1 && "lg:order-2")}>
                    <div className="mb-4 flex items-center gap-3">
                      <span className={cn("grid size-11 place-items-center rounded-2xl", p.accent)}>
                        <Icon className="size-5" />
                      </span>
                      <span className="font-mono text-sm text-muted-foreground">Problem {p.n}</span>
                    </div>
                    <h3 className="text-xl font-bold text-white sm:text-2xl">{p.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.problem}</p>
                    <div className="mt-5 rounded-2xl border border-electric/25 bg-electric/[0.08] p-4">
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-glow">
                        <ArrowRight className="size-3.5" /> Graduate360 response
                      </p>
                      <p className="text-sm leading-relaxed text-white/90">{p.solution}</p>
                    </div>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {p.points.map((pt) => (
                        <li key={pt} className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-xs text-white/85">
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={cn("rounded-2xl border border-white/10 bg-navy-900/50 p-5", i % 2 === 1 && "lg:order-1")}>
                    <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{p.module}</p>
                    <Visual kind={p.visual} />
                    <p className="mt-4 text-[11px] text-muted-foreground">Illustrative prototype visual.</p>
                  </div>
                </GlassCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
