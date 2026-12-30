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

const PAD = { none: "", sm: "p-5", md: "p-6 sm:p-7", lg: "p-7 sm:p-10" } as const;

/** The base card surface used across the product (flat, one border, one radius). */
export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(function GlassCard(
  { className, strong, interactive, pad = "md", ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "glass rounded-2xl",
        strong && "glass-strong",
        interactive && "glass-interactive",
        PAD[pad],
        className,
      )}
      {...props}
    />
  );
});
