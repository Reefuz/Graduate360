"use client";

import Link from "next/link";
import { ArrowRight, GraduationCap, Building2, Landmark, ShieldCheck, Check, type LucideIcon } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { PERSONAS, ROLE_LABEL } from "@/data/personas";
import { ROLES, type Role } from "@/types";
import { useAppStore } from "@/lib/store";

export const ROLE_ICON: Record<Role, LucideIcon> = {
  graduate: GraduationCap,
  employer: Building2,
  university: Landmark,
  admin: ShieldCheck,
};

/** Four role cards used by the Demo Access page. */
export function RoleCards() {
  const setRole = useAppStore((s) => s.setRole);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {ROLES.map((role) => {
        const p = PERSONAS[role];
        const Icon = ROLE_ICON[role];
        return (
          <GlassCard key={role} interactive pad="lg" className="group flex flex-col">
            <div className="mb-5 flex items-start justify-between">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand/15 text-brand-soft">
                <Icon className="size-6" />
              </span>
              <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground">
                Demo account · {p.name}
              </span>
            </div>
            <h2 className="font-display text-3xl text-white">{ROLE_LABEL[role]}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {p.title}, {p.organisation}
            </p>
            <ul className="mt-5 grid gap-2 text-sm text-white/85">
              {p.capabilities.map((c) => (
                <li key={c} className="flex items-center gap-2">
                  <Check className="size-3.5 shrink-0 text-sand" /> {c}
                </li>
              ))}
            </ul>
            <Link
              href={`/${role}/dashboard`}
              onClick={() => setRole(role)}
              className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Enter {ROLE_LABEL[role].toLowerCase()} demo <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </GlassCard>
        );
      })}
    </div>
  );
}
