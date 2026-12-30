"use client";

import * as React from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { GlassCard } from "@/components/ui/glass-card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Level } from "@/types";
import { LEVEL_LABEL } from "@/types";

/* ---------- Layout ---------- */

export function Section({
  title,
  description,
  action,
  children,
  className,
  pad = "md",
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  pad?: "none" | "sm" | "md" | "lg";
}) {
  return (
    <GlassCard pad={pad} className={cn("min-w-0", className)}>
      {(title || action) && (
        <div className={cn("mb-4 flex flex-wrap items-start justify-between gap-3", pad === "none" && "px-5 pt-5")}>
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-white">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </GlassCard>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "brand",
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "brand" | "sand" | "positive" | "caution" | "danger";
}) {
  const toneClass = {
    brand: "text-muted-foreground bg-white/5",
    sand: "text-muted-foreground bg-white/5",
    positive: "text-positive bg-positive/12",
    caution: "text-caution bg-caution/12",
    danger: "text-danger bg-danger/12",
  }[tone];
  return (
    <GlassCard pad="sm" className="min-w-0 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("grid size-7 shrink-0 place-items-center rounded-md", toneClass)}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className={cn("mt-2 font-semibold text-white", typeof value === "string" && /[a-z]{3}/i.test(value) ? "text-lg leading-snug" : "font-mono text-2xl tabular-nums")}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </GlassCard>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 px-6 py-10 text-center">
      <Icon className="mb-3 size-7 text-muted-foreground" />
      <p className="text-sm font-medium text-white">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------- Data display ---------- */

type Tone = "neutral" | "brand" | "positive" | "caution" | "danger" | "sand";
const PILL: Record<Tone, string> = {
  neutral: "border-white/12 bg-white/6 text-white/80",
  brand: "border-brand-soft/25 bg-brand/15 text-brand-soft",
  positive: "border-positive/25 bg-positive/12 text-positive",
  caution: "border-caution/25 bg-caution/12 text-caution",
  danger: "border-danger/25 bg-danger/12 text-danger",
  sand: "border-white/12 bg-white/6 text-white/80",
};

export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium", PILL[tone], className)}>
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  submitted: "neutral",
  review: "brand",
  shortlisted: "sand",
  interview: "brand",
  offered: "positive",
  rejected: "danger",
  employed: "positive",
  underemployed: "caution",
  seeking: "brand",
  unemployed: "danger",
  further_study: "sand",
  published: "positive",
  paused: "caution",
  draft: "neutral",
  approved: "positive",
  pending: "caution",
  suspended: "danger",
  invited: "caution",
  active: "positive",
  inactive: "neutral",
  proposed: "caution",
  declined: "danger",
  open: "positive",
  closed: "neutral",
  resolved: "positive",
  dismissed: "neutral",
  in_progress: "brand",
  completed: "positive",
  planned: "neutral",
  done: "positive",
  new: "danger",
  under_review: "caution",
  intervention: "brand",
  running: "brand",
  verified: "positive",
  changes_requested: "caution",
  assumption: "neutral",
  validated: "positive",
  invalidated: "danger",
  given: "positive",
  withdrawn: "danger",
  not_started: "neutral",
  answered: "positive",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Pill tone={STATUS_TONE[status] ?? "neutral"}>{label ?? status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</Pill>;
}

export function Meter({
  value,
  tone = "brand",
  className,
  label,
}: {
  value: number;
  tone?: "brand" | "positive" | "caution" | "sand" | "danger";
  className?: string;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const color = { brand: "bg-brand-soft", positive: "bg-positive", caution: "bg-caution", sand: "bg-sand", danger: "bg-danger" }[tone];
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-white/8", className)}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
    >
      <motion.div
        className={cn("h-full rounded-full", color)}
        initial={reduce ? false : { width: 0 }}
        animate={{ width: `${v}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

/** Current proficiency versus the required level, on the 1 to 5 scale. */
export function SkillBar({ current, required, className }: { current: number; required?: number; className?: string }) {
  const tone = required === undefined ? "bg-brand-soft" : current >= required ? "bg-positive" : current > 0 ? "bg-caution" : "bg-danger";
  return (
    <div className={cn("relative h-2 rounded-full bg-white/8", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", tone)} style={{ width: `${(current / 5) * 100}%` }} />
      {required !== undefined && (
        <span
          className="absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded bg-white/80"
          style={{ left: `calc(${(required / 5) * 100}% - 1px)` }}
          title={`Required: level ${required}`}
        />
      )}
    </div>
  );
}

export function MatchPill({ score, className }: { score: number; className?: string }) {
  const tone = score >= 75 ? "text-positive bg-positive/12 border-positive/25" : score >= 55 ? "text-sand bg-sand/10 border-sand/25" : "text-muted-foreground bg-white/6 border-white/12";
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums", tone, className)}>
      {score}%
    </span>
  );
}

const AVATAR_TONES = ["bg-brand/35", "bg-sand/30", "bg-positive/25", "bg-white/15", "bg-caution/25"];

export function Avatar({ name, src, size = 40, className }: { name: string; src?: string; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const tone = AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", tone, className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

/* ---------- Forms ---------- */

export function Field({ label, htmlFor, hint, children, className }: { label: string; htmlFor?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-white/85">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

const controlClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-white/5 px-3 text-sm text-white outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50";

export const TextInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function TextInput(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(controlClass, className)} {...props} />;
});

export function TextArea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClass, "h-auto min-h-20 py-2", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlClass, "cursor-pointer appearance-none bg-[length:12px] bg-[right_0.75rem_center] bg-no-repeat pr-8", className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5' fill='none' stroke='%239aa4b6' stroke-width='1.5'/%3E%3C/svg%3E\")" }}
      {...props}
    >
      {children}
    </select>
  );
}

export function LevelSelect({ value, onChange, includeNone = false, id, ariaLabel }: { value: number; onChange: (l: Level) => void; includeNone?: boolean; id?: string; ariaLabel?: string }) {
  return (
    <Select id={id} aria-label={ariaLabel} value={value} onChange={(e) => onChange(Number(e.target.value) as Level)} className="h-8 w-[9.5rem] text-xs">
      {(includeNone ? [0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5]).map((l) => (
        <option key={l} value={l} className="bg-ink-800">
          {l === 0 ? "Not yet" : `${l} · ${LEVEL_LABEL[l as Level]}`}
        </option>
      ))}
    </Select>
  );
}

export function SearchInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative min-w-0 flex-1">
      <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <TextInput type="search" {...props} className={cn("pl-9", props.className)} />
    </div>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[90dvh] overflow-y-auto border border-white/10 bg-ink-800/95 p-5 backdrop-blur-xl sm:p-6",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
        )}
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="text-lg font-semibold text-white">{title}</DialogTitle>
          {description && <DialogDescription className="text-muted-foreground">{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Compact tab switcher (buttons with aria-pressed). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-white/10 bg-white/4 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
            value === o.value ? "bg-white/12 text-white" : "text-muted-foreground hover:text-white",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 text-muted-foreground">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
