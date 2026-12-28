import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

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
