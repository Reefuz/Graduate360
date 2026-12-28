"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

/** Animates a number from its previous value to `target`. Respects reduced motion. */
export function useCountUp(target: number, duration = 1.2, decimals = 0): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? target : 0);
  const from = useRef(reduce ? target : 0);

  useEffect(() => {
    if (reduce) {
      from.current = target;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValue(target);
      return;
    }
    const controls = animate(from.current, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setValue(Number(v.toFixed(decimals))),
      onComplete: () => {
        from.current = target;
      },
    });
    return () => {
      from.current = target;
      controls.stop();
    };
  }, [target, duration, decimals, reduce]);

  return value;
}
