import * as React from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Stronger blur and brighter fill, for floating or overlapping elements. */
  strong?: boolean;
  /** Lift and glow on hover. Use only for clickable cards. */
  interactive?: boolean;
  /** Padding preset. */
  pad?: "none" | "sm" | "md" | "lg";
}

const PAD = { none: "", sm: "p-4", md: "p-5 sm:p-6", lg: "p-6 sm:p-8" } as const;

/** The base card surface used across the product (flat, one border, one radius). */
export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(function GlassCard(
  { className, strong, interactive, pad = "md", ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "glass rounded-xl",
        strong && "glass-strong",
        interactive && "glass-interactive",
        PAD[pad],
        className,
      )}
      {...props}
    />
  );
});
