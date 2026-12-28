"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { GlassCard } from "@/components/ui/glass-card";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { useCountUp } from "@/hooks/use-count-up";

const STATS = [
  { value: 12480, label: "Graduate profiles", suffix: "" },
  { value: 640, label: "Employer partners", suffix: "" },
  { value: 38, label: "Universities", suffix: "" },
  { value: 86, label: "Avg. role-fit score", suffix: "%" },
];

function Stat({ value, label, suffix, run }: { value: number; label: string; suffix: string; run: boolean }) {
  const n = useCountUp(run ? value : 0, 1.8);
  return (
    <div className="text-center">
      <p className="font-mono text-3xl font-bold tabular-nums text-white sm:text-4xl">
        {Math.round(n).toLocaleString("en-MY")}
        {suffix}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function StatsBand() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [run, setRun] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (inView) setRun(true);
  }, [inView]);

  return (
    <section className="px-4 py-10">
      <div ref={ref} className="mx-auto max-w-6xl">
        <GlassCard strong pad="lg">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {STATS.map((s) => (
              <Stat key={s.label} {...s} run={run} />
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <PrototypeNotice>Illustrative prototype figures for demonstration. They are not real platform or market statistics.</PrototypeNotice>
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
