import Link from "next/link";
import { cn } from "@/lib/utils";

/** Lebih Cukup mark: a bowl ("cukup makan") with an arrow rising out of it ("lebih"). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <rect x="0.5" y="0.5" width="39" height="39" rx="11" fill="#f2efe8" />
      <path d="M9 21h22a11 11 0 0 1-22 0Z" fill="#0f1729" />
      <path d="M14.5 31.5h11" stroke="#0f1729" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M20 18V7.5" stroke="#2f6bff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M15.8 11.6 20 7.4l4.2 4.2" fill="none" stroke="#2f6bff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/", className, compact = false }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 rounded-xl outline-offset-4", className)} aria-label="Lebih Cukup Living Lab home">
      <LogoMark />
      {!compact && (
        <span className="leading-none">
          <span className="block text-[1.05rem] font-semibold tracking-tight text-white">
            Lebih <span className="text-brand-soft">Cukup</span>
          </span>
          <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Living Lab</span>
        </span>
      )}
    </Link>
  );
}
