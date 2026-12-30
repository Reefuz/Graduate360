"use client";

import type { TooltipContentProps } from "recharts";

/**
 * Chart colours, aligned with the design tokens.
 * brand = the series that matters; neutral/sand/muted = context; positive/caution/danger = status meaning only.
 */
export const C = {
  brand: "#4f83ff",
  brandDeep: "#2f6bff",
  sand: "#a1a1aa",
  positive: "#5cc48a",
  caution: "#e5a94a",
  danger: "#f06a6a",
  neutral: "#e4e4e7",
  muted: "#52525b",
  grid: "rgba(255,255,255,0.06)",
  axis: "#a1a1aa",
};

export const SERIES = [C.brand, C.neutral, C.sand, C.muted, C.positive, C.caution, C.danger, C.brandDeep];

export const axisProps = {
  stroke: C.axis,
  tick: { fill: C.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = { stroke: C.grid, vertical: false } as const;

/** Tooltip styled as a glass panel. */
export function ChartTooltip({
  active,
  payload,
  label,
  format = (v: number) => String(v),
}: Partial<TooltipContentProps<number, string>> & { format?: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/12 bg-ink-800/95 px-3 py-2 text-xs shadow-lg backdrop-blur-md">
      {label !== undefined && label !== "" && <p className="mb-1 font-medium text-white">{label}</p>}
      {payload.map((p) => (
        <p key={String(p.dataKey ?? p.name)} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: (p.color as string) ?? (p.payload as { fill?: string })?.fill }} />
          <span>{p.name}</span>
          <span className="ml-auto font-mono text-white">{format(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
          {i.value && <span className="font-mono text-white">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}
