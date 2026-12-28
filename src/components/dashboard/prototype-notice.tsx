import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Required wherever sample figures, benchmarks or scores appear.
 * All data in this prototype is fictional.
 */
export function PrototypeNotice({
  children = "Illustrative prototype data. Not verified Malaysian market statistics.",
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "inline-flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3 py-1.5 text-xs leading-relaxed text-amber-100/90",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-amber-300" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
