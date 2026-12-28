import Link from "next/link";
import { cn } from "@/lib/utils";

/** Graduate360 mark: a 360° arc around a mortarboard, in flat colours. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <rect x="0.5" y="0.5" width="39" height="39" rx="11" fill="#f2efe8" />
      <path d="M31.5 20a11.5 11.5 0 1 1-4.2-8.9" fill="none" stroke="#3b5bdb" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M27.3 8.2v3.6h-3.6" fill="none" stroke="#3b5bdb" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 13.2 28 17.2 20 21.2 12 17.2Z" fill="#0f1729" />
      <path d="M15.4 19.6v3.3c0 1.3 2.1 2.4 4.6 2.4s4.6-1.1 4.6-2.4v-3.3L20 21.9Z" fill="#0f1729" />
    </svg>
  );
}

export function Logo({ href = "/", className, compact = false }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 rounded-xl outline-offset-4", className)} aria-label="Graduate360 home">
      <LogoMark />
      {!compact && (
        <span className="text-[1.1rem] font-semibold tracking-tight text-white">
          Graduate<span className="text-sand">360</span>
        </span>
      )}
    </Link>
  );
}
