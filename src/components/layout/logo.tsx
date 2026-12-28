import Link from "next/link";
import { cn } from "@/lib/utils";

/** Graduate360 mark: an orbit ring around a graduation-cap diamond. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id="g360-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a897ff" />
          <stop offset="1" stopColor="#ff9ecb" />
        </linearGradient>
        <linearGradient id="g360-b" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#7c6bff" />
          <stop offset="1" stopColor="#c4b0ff" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="12" fill="url(#g360-b)" opacity="0.25" />
      <rect x="1" y="1" width="38" height="38" rx="12" fill="none" stroke="rgb(255 255 255 / 0.3)" />
      <ellipse cx="20" cy="20" rx="15" ry="6.5" fill="none" stroke="url(#g360-a)" strokeWidth="1.6" transform="rotate(-25 20 20)" />
      <path d="M20 10.5 31 16 20 21.5 9 16Z" fill="url(#g360-a)" />
      <path d="M14 19.5v4.2c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.2l-6 2.9z" fill="#ffffff" opacity="0.92" />
    </svg>
  );
}

export function Logo({ href = "/", className, compact = false }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 rounded-xl outline-offset-4", className)} aria-label="Graduate360 home">
      <LogoMark />
      {!compact && (
        <span className="text-[1.15rem] font-bold tracking-tight text-white">
          Graduate<span className="text-gradient-brand">360</span>
        </span>
      )}
    </Link>
  );
}
