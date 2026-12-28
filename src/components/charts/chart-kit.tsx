"use client";

import type { TooltipContentProps } from "recharts";

/** Chart colours, aligned with the design tokens. */
export const C = {
  brand: "#8db4ff",
  brandDeep: "#2f6bff",
  sand: "#d9c3a0",
  positive: "#7fc4a0",
  caution: "#e0b46e",
  danger: "#e57f7f",
  neutral: "#c9d1df",
  muted: "#5b6577",
  grid: "rgba(255,255,255,0.07)",
  axis: "#9aa4b6",
};

export const SERIES = [C.brand, C.sand, C.positive, C.caution, C.neutral, C.danger, C.brandDeep, C.muted];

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
