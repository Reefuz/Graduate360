import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROVENANCE, type Provenance } from "@/data/framework";

/** Compact label required beside every made-up number, chart or record. */
export function SampleBadge({ className, children = "SAMPLE DATA" }: { className?: string; children?: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-sand/35 bg-sand/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-sand",
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden />
      {children}
    </span>
  );
}

const PROVENANCE_TONE: Record<Provenance, string> = {
  verified: "border-positive/35 bg-positive/12 text-positive",
  user: "border-brand-soft/35 bg-brand/15 text-brand-soft",
  demo: "border-sand/35 bg-sand/12 text-sand",
  simulated: "border-caution/35 bg-caution/12 text-caution",
  generated: "border-white/20 bg-white/8 text-white/80",
};

/** Label stating where a figure or record came from. See PROVENANCE in framework.ts. */
export function ProvenanceBadge({ kind, className }: { kind: Provenance; className?: string }) {
  return (
    <span
      title={PROVENANCE[kind].meaning}
      className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider", PROVENANCE_TONE[kind], className)}
    >
      {PROVENANCE[kind].short}
    </span>
  );
}

/** Longer notice explaining what the sample data is (and is not). */
export function PrototypeNotice({
  children = "SAMPLE DATA: fictional prototype figures for a fictional institution. Not actual university or national performance.",
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("inline-flex items-start gap-2 rounded-xl border border-sand/25 bg-sand/[0.07] px-3 py-1.5 text-xs leading-relaxed text-sand/90", className)}>
      <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-sand" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
