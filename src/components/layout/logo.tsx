import Link from "next/link";
import { cn } from "@/lib/utils";

/** Graduate360 mark: an almost-closed ring (the full view of an outcome) with one accent segment (the early warning). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <rect x="0.5" y="0.5" width="39" height="39" rx="11" fill="#f2f2f0" />
      <circle cx="20" cy="20" r="10.5" fill="none" stroke="#0b0d12" strokeWidth="3.2" strokeDasharray="52 14" strokeDashoffset="-4" strokeLinecap="round" transform="rotate(-90 20 20)" />
      <path d="M26.2 11.6a10.5 10.5 0 0 1 3.9 5.3" fill="none" stroke="#2f6bff" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="20" cy="20" r="2.6" fill="#0b0d12" />
    </svg>
  );
}

export function Logo({ href = "/", className, compact = false }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 rounded-xl outline-offset-4", className)} aria-label="Graduate360 home">
      <LogoMark />
      {!compact && (
        <span className="leading-none">
          <span className="block text-[1.05rem] font-semibold tracking-tight text-white">
            Graduate<span className="text-brand-soft">360</span>
          </span>
          <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Outcome intelligence</span>
        </span>
      )}
    </Link>
  );
}
