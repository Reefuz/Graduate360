"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, FlaskConical } from "lucide-react";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { Logo } from "@/components/layout/logo";
import { GlassCard } from "@/components/ui/glass-card";
import { ENVIRONMENTS, PERSONAS } from "@/data/personas";
import { NON_NEGOTIABLES } from "@/data/framework";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function DemoAccessPage() {
  const setRole = useAppStore((s) => s.setRole);
  return (
    <div className="relative min-h-dvh px-4 py-8 sm:py-12">
      <AmbientBackground />
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white"><ArrowLeft className="size-4" />Back to home</Link>
        </div>
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-sand">Demo Access</p>
          <h1 className="font-display text-balance text-4xl text-white sm:text-5xl">Choose an environment</h1>
          <p className="mt-3 text-muted-foreground">Four environments share one dataset. What a graduate submits, an employer can verify, the university sees in its gaps and the CEO sees in the dashboard. Administration governs the accounts and the data. Switch at any time from the top bar.</p>
        </div>
        {ENVIRONMENTS.map((env) => (
        <section key={env.id} className="mb-10" aria-labelledby={`env-${env.id}`}>
          <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-white/10 pb-2">
            <h2 id={`env-${env.id}`} className="text-sm font-semibold uppercase tracking-[0.16em] text-white">{env.label}</h2>
            <p className="text-xs text-muted-foreground">{env.description}</p>
          </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {env.roles.map((r) => {
            const p = PERSONAS[r];
            const main = r === "ceo";
            return (
              <GlassCard key={r} interactive pad="lg" className={cn("group flex flex-col", main && "border-brand/45 xl:row-span-1")}>
                <div className="mb-4 flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-brand/15 text-brand-soft"><p.icon className="size-6" /></span>
                  {main && <span className="rounded-full border border-brand/40 bg-brand/15 px-2.5 py-1 text-[11px] font-semibold text-brand-soft">Main product</span>}
                </div>
                <h3 className="font-display text-2xl text-white">{p.experience}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                <p className="mt-2 text-xs text-muted-foreground">Demo persona: {p.name}, {p.title}</p>
                <ul className="mt-4 grid gap-1.5 text-sm text-white/85">
                  {p.capabilities.map((c) => <li key={c} className="flex items-center gap-2"><Check className="size-3.5 shrink-0 text-sand" />{c}</li>)}
                </ul>
                <Link href={`/${r}`} onClick={() => setRole(r)} className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand px-5 pt-0 text-sm font-semibold text-white transition-colors hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [margin-top:max(1.5rem,auto)]">
                  Enter <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </GlassCard>
            );
          })}
        </div>
        </section>
        ))}
        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-sand/25 bg-sand/[0.06] p-4 text-sm text-white/90">
          <p className="mb-2 flex items-center gap-2 font-semibold"><FlaskConical className="size-4 text-sand" />Before you present</p>
          <ol className="grid gap-1 text-muted-foreground">{NON_NEGOTIABLES.map((r, i) => <li key={r}><span className="font-mono text-sand">{i + 1}.</span> {r}</li>)}</ol>
          <p className="mt-2 text-xs text-muted-foreground">This is an interactive prototype. The demo has no real login; the role switcher is for walkthroughs only. Changes stay in this browser and can be reset from the account menu. The separate verification API enforces real sign-in and role checks when a backend is configured.</p>
        </div>
      </div>
    </div>
  );
}
