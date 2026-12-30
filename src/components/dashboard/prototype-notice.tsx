import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROVENANCE, type Provenance } from "@/data/framework";

const PILL = "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.12em]";

/** Compact label required beside made-up numbers, charts and records. Same style as the landing page. */
export function SampleBadge({ className, children = "SAMPLE DATA" }: { className?: string; children?: React.ReactNode }) {
  return <span className={cn(PILL, "border-white/20 text-muted-foreground", className)}>{children}</span>;
}

/** Colour only where the label carries meaning: verified (approval) and simulated (caution). The rest are neutral. */
const PROVENANCE_TONE: Record<Provenance, string> = {
  verified: "border-positive/40 text-positive",
  user: "border-white/20 text-white/80",
  demo: "border-white/20 text-muted-foreground",
  simulated: "border-caution/40 text-caution",
  generated: "border-dashed border-white/25 text-muted-foreground",
};

/** Label stating where a figure or record came from. See PROVENANCE in framework.ts. */
export function ProvenanceBadge({ kind, className }: { kind: Provenance; className?: string }) {
  return (
    <span title={PROVENANCE[kind].meaning} className={cn(PILL, PROVENANCE_TONE[kind], className)}>
      {PROVENANCE[kind].short}
    </span>
  );
}

/** A specific caveat for this page, as a quiet line of text. */
export function PrototypeNotice({
  children = "SAMPLE DATA: fictional figures for a fictional institution. Not actual university or national performance.",
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("flex items-start gap-2 text-xs leading-relaxed text-muted-foreground", className)}>
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
