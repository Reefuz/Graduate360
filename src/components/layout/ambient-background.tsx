import { cn } from "@/lib/utils";

/** Flat page backdrop. No gradients, glow or texture. */
export function AmbientBackground({ className }: { className?: string; intense?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 bg-background", className)} />
  );
}
