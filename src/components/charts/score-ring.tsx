"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";

interface ScoreRingProps {
  /** 0 to 100 */
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
  className?: string;
  /** Show "/100" under the number. */
  showMax?: boolean;
}

/** Animated circular score indicator with a glowing gradient arc. */
export function ScoreRing({ value, size = 220, stroke = 14, label, sublabel, className, showMax = true }: ScoreRingProps) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const clamped = Math.min(100, Math.max(0, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const shown = useCountUp(clamped, 1.4);

  return (
    <div
      className={cn("relative inline-grid place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ?? "Score"}: ${Math.round(clamped)} out of 100`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible">
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4fd8f5" />
            <stop offset="55%" stopColor="#3b82ff" />
            <stop offset="100%" stopColor="#9b8cff" />
          </linearGradient>
          <filter id={`glow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.09)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          filter={`url(#glow-${id})`}
          initial={{ strokeDashoffset: reduce ? circ * (1 - clamped / 100) : circ }}
          animate={{ strokeDashoffset: circ * (1 - clamped / 100) }}
          transition={{ duration: reduce ? 0 : 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-mono text-5xl font-bold leading-none tracking-tight text-white tabular-nums" style={{ fontSize: size * 0.24 }}>
          {Math.round(shown)}
        </span>
        {showMax && <span className="mt-1 text-xs font-medium text-muted-foreground">out of 100</span>}
        {sublabel && <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-glow">{sublabel}</span>}
      </div>
    </div>
  );
}
