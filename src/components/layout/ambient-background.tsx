import { cn } from "@/lib/utils";

/** Fixed ambient lighting that the glass surfaces refract. Purely decorative. */
export function AmbientBackground({ className, intense = false }: { className?: string; intense?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night-900", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(1200px_700px_at_50%_-10%,#2a1b66_0%,transparent_65%)]" />
      <div
        className={cn(
          "animate-drift-a absolute -left-32 top-[8%] size-[34rem] rounded-full bg-brand blur-[120px]",
          intense ? "opacity-35" : "opacity-20",
        )}
      />
      <div
        className={cn(
          "animate-drift-b absolute -right-24 top-[28%] size-[30rem] rounded-full bg-bloom blur-[130px]",
          intense ? "opacity-20" : "opacity-10",
        )}
      />
      <div
        className={cn(
          "animate-drift-a absolute bottom-[-10rem] left-[30%] size-[32rem] rounded-full bg-lilac blur-[140px]",
          intense ? "opacity-25" : "opacity-12",
        )}
      />
      <div className="bg-grid absolute inset-0" />
    </div>
  );
}
