const rmFormatter = new Intl.NumberFormat("en-MY", {
  style: "currency",
  currency: "MYR",
  maximumFractionDigits: 0,
});
const rmFormatterExact = new Intl.NumberFormat("en-MY", {
  style: "currency",
  currency: "MYR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** RM 3,200 (no decimals). Intl may output "RM 3,200" or "RM3,200"; normalise to the former. */
export function formatRM(value: number, exact = false): string {
  const out = (exact ? rmFormatterExact : rmFormatter).format(value);
  return out.replace(/^(-?)RM\s?/, "$1RM ").replace(/\u00a0/g, " ");
}

export function formatRMRange(min: number, max: number): string {
  return `${formatRM(min)} - ${formatRM(max).replace("RM ", "")}`;
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

export function timeAgo(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  return `${d}d ago`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
