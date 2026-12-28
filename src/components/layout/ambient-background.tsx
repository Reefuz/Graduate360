import { cn } from "@/lib/utils";

/**
 * Quiet, static backdrop. A faint cool light from the top gives the glass
 * something to refract without coloured blobs or motion.
 */
export function AmbientBackground({ className }: { className?: string; intense?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 bg-ink-900", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(1100px_520px_at_50%_-8%,rgb(120_150_210/0.16),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(700px_500px_at_100%_100%,rgb(200_175_130/0.05),transparent_70%)]" />
      <div className="noise absolute inset-0 opacity-[0.035]" />
    </div>
  );
}
