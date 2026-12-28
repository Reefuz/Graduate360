import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowLeft, GraduationCap, Building2, Landmark, ShieldCheck, FlaskConical, type LucideIcon } from "lucide-react";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { Logo } from "@/components/layout/logo";
import { GlassCard } from "@/components/ui/glass-card";
import { PERSONAS, ROLE_LABEL } from "@/data/personas";
import { ROLES, type Role } from "@/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Enter the demo" };

const ICON: Record<Role, LucideIcon> = {
  graduate: GraduationCap,
  employer: Building2,
  university: Landmark,
  admin: ShieldCheck,
};
const TONE: Record<Role, string> = {
  graduate: "text-cyan-glow bg-cyan-glow/15",
  employer: "text-electric bg-electric/20",
  university: "text-violet-glow bg-violet-glow/15",
  admin: "text-emerald-300 bg-emerald-400/15",
};

export default function LoginPage() {
  return (
    <div className="relative min-h-dvh px-4 py-8 sm:py-12">
      <AmbientBackground intense />
      <div className="mx-auto max-w-5xl">
        <div className="mb-10 flex items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
        </div>

        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-glow">Stakeholder demonstration</p>
          <h1 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">Choose a demo environment</h1>
          <p className="mt-3 text-muted-foreground">
            No registration or password. Pick a role to explore the platform as that user. You can switch roles at any time from
            the top bar.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {ROLES.map((role) => {
            const p = PERSONAS[role];
            const Icon = ICON[role];
            return (
              <GlassCard key={role} interactive pad="lg" className="group flex flex-col">
                <div className="mb-5 flex items-start justify-between">
                  <span className={cn("grid size-12 place-items-center rounded-2xl", TONE[role])}>
                    <Icon className="size-6" />
                  </span>
                  <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground">
                    Demo account
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white">{ROLE_LABEL[role]}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>

                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-electric to-violet-glow text-sm font-bold text-white">
                    {p.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.organisation}</p>
                  </div>
                </div>

                <ul className="mt-4 flex flex-wrap gap-2">
                  {p.highlights.map((h) => (
                    <li key={h} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-white/85">
                      {h}
                    </li>
                  ))}
                </ul>

                <Link
                  href={`/${role}/dashboard`}
                  className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-electric px-5 text-sm font-semibold text-white shadow-[0_0_28px_-8px_#3b82ff] transition-colors hover:bg-electric/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Enter demo as {ROLE_LABEL[role].toLowerCase()} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </GlassCard>
            );
          })}
        </div>

        <p className="mx-auto mt-8 flex max-w-xl items-start justify-center gap-2 text-center text-xs text-muted-foreground">
          <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
          All people, companies and figures are fictional. Changes you make are stored only in this browser and can be reset from
          the account menu.
        </p>
      </div>
    </div>
  );
}
