import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Graduate360 mark: a graduation cap resting on a ring, from the brand logo.
 * The cap and ring use `currentColor` so the mark inherits the surrounding text
 * colour (white on the dark app, navy on a light surface). The tassel bob uses
 * the brand blue as the single accent.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-9", className)} fill="none" aria-hidden>
      {/* mortarboard top */}
      <path d="M24 7 44 15 24 23 4 15 24 7Z" fill="currentColor" />
      {/* cap base under the board */}
      <path d="M14 19.2v7.1c0 1 .5 1.6 1.4 2.1 2.3 1.3 5.4 2 8.6 2s6.3-.7 8.6-2c.9-.5 1.4-1.1 1.4-2.1v-7.1L24 23.6 14 19.2Z" fill="currentColor" />
      {/* tassel */}
      <path d="M44 15v8.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="42.4" y="23" width="3.2" height="5" rx="1.2" fill="#2f6bff" />
      {/* ring */}
      <circle cx="24" cy="33" r="8.6" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

export function Logo({ href = "/", className, compact = false }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 rounded-md outline-offset-4", className)} aria-label="Graduate360 home">
      <LogoMark className="size-7 text-white" />
      {!compact && <span className="text-[15px] font-semibold tracking-tight text-white">Graduate360</span>}
    </Link>
  );
}
