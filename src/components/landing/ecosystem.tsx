import Link from "next/link";
import { GraduationCap, Building2, Landmark, ShieldCheck, ArrowUpRight, type LucideIcon } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Reveal } from "@/components/ui/reveal";
import { LogoMark } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

interface RoleCard {
  href: string;
  icon: LucideIcon;
  title: string;
  benefit: string;
  items: string[];
  tone: string;
}

const ROLES: RoleCard[] = [
  {
    href: "/graduate/dashboard",
    icon: GraduationCap,
    title: "Graduates",
    benefit: "Know where you stand and what to do next.",
    items: ["Readiness Score", "Matched jobs with reasons", "Skill gap coaching", "Salary and savings planner"],
    tone: "text-cyan-glow bg-cyan-glow/15",
  },
  {
    href: "/employer/dashboard",
    icon: Building2,
    title: "Employers",
    benefit: "Hire for fit and build the pipeline early.",
    items: ["Post jobs with required skills", "Ranked applicants", "Internships and trainee programmes", "University partnerships"],
    tone: "text-electric bg-electric/20",
  },
  {
    href: "/university/dashboard",
    icon: Landmark,
    title: "Universities",
    benefit: "See outcomes, gaps and industry demand.",
    items: ["Employment analytics", "Common skill gaps", "Industry requirements", "Employer connections"],
    tone: "text-violet-glow bg-violet-glow/15",
  },
  {
    href: "/admin/dashboard",
    icon: ShieldCheck,
    title: "Administrators",
    benefit: "Keep the ecosystem trusted and healthy.",
    items: ["Approve employers", "Moderate listings", "Platform analytics", "User management"],
    tone: "text-emerald-300 bg-emerald-400/15",
  },
];

function Card({ r }: { r: RoleCard }) {
  const Icon = r.icon;
  return (
    <GlassCard interactive className="group h-full">
      <Link href={r.href} className="block outline-offset-8">
        <div className="mb-4 flex items-center justify-between">
          <span className={cn("grid size-11 place-items-center rounded-2xl", r.tone)}>
            <Icon className="size-5" />
          </span>
          <ArrowUpRight className="size-5 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
        </div>
        <h3 className="text-lg font-semibold text-white">{r.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{r.benefit}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-white/85">
          {r.items.map((it) => (
            <li key={it} className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-electric" />
              {it}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs font-semibold text-cyan-glow">Open {r.title.toLowerCase()} demo</p>
      </Link>
    </GlassCard>
  );
}

export function Ecosystem() {
  return (
    <section id="ecosystem" className="scroll-mt-24 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-glow">The platform ecosystem</p>
          <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Four communities, one shared data layer
          </h2>
          <p className="mt-4 text-muted-foreground">
            When a graduate adds a skill, matching, skill gaps, readiness and university analytics all update. When an employer
            posts a job, graduates see it with a fit score. Choose a role below to explore.
          </p>
        </Reveal>

        <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_auto_1fr]">
          <div className="grid gap-5">
            <Reveal><Card r={ROLES[0]} /></Reveal>
            <Reveal delay={0.08}><Card r={ROLES[1]} /></Reveal>
          </div>

          <Reveal className="hidden items-center justify-center lg:flex">
            <div className="relative grid size-56 place-items-center">
              <div className="absolute inset-0 animate-[spin_40s_linear_infinite] rounded-full border border-dashed border-electric/40" />
              <div className="absolute inset-6 animate-[spin_28s_linear_infinite_reverse] rounded-full border border-dashed border-cyan-glow/30" />
              <div className="glass glass-strong grid size-32 place-items-center rounded-full shadow-[0_0_60px_-10px_#3b82ff]">
                <LogoMark className="size-14" />
              </div>
              <span className="glass absolute -top-1 rounded-full px-3 py-1 text-[11px] font-medium text-white">Skills</span>
              <span className="glass absolute -bottom-1 rounded-full px-3 py-1 text-[11px] font-medium text-white">Jobs</span>
              <span className="glass absolute -left-8 top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-[11px] font-medium text-white">Profiles</span>
              <span className="glass absolute -right-8 top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-[11px] font-medium text-white">Salaries</span>
            </div>
          </Reveal>

          <div className="grid gap-5">
            <Reveal><Card r={ROLES[2]} /></Reveal>
            <Reveal delay={0.08}><Card r={ROLES[3]} /></Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
