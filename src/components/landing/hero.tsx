"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, PlayCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PlatformPreview } from "@/components/landing/platform-preview";
import { cn } from "@/lib/utils";

const item = (i: number, reduce: boolean | null) => ({
  initial: reduce ? false : { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay: 0.1 + i * 0.1, ease: [0.22, 1, 0.36, 1] as const },
});

export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="relative px-4 pb-20 pt-32 sm:pt-40">
      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <motion.p
            {...item(0, reduce)}
            className="glass mb-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/90"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-cyan-glow opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-cyan-glow" />
            </span>
            Graduate employability ecosystem for Malaysia
          </motion.p>

          <motion.h1
            {...item(1, reduce)}
            className="text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.1rem] xl:text-[3.4rem]"
          >
            Bridging Graduate Potential with <span className="text-gradient-blue">Industry Opportunities.</span>
          </motion.h1>

          <motion.p {...item(2, reduce)} className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            One platform connecting graduates, universities and employers. Match to roles that fit your degree, see what an
            offer really leaves you, close skill gaps and track your career and finances for the long term.
          </motion.p>

          <motion.div {...item(3, reduce)} className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 rounded-full bg-electric px-7 text-base font-semibold text-white shadow-[0_0_36px_-6px_#3b82ff] hover:bg-electric/90",
              )}
            >
              Explore the demo <ArrowRight className="size-4" />
            </Link>
            <a
              href="#how"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "glass h-12 rounded-full border-white/15 px-6 text-base text-white")}
            >
              <PlayCircle className="size-4 text-cyan-glow" /> See how it works
            </a>
          </motion.div>

          <motion.dl {...item(4, reduce)} className="mt-12 grid max-w-md grid-cols-3 gap-4">
            {[
              ["4", "Role environments"],
              ["5", "Connected modules"],
              ["RM", "Malaysia-first"],
            ].map(([n, l]) => (
              <div key={l}>
                <dt className="text-2xl font-bold text-white">{n}</dt>
                <dd className="text-xs text-muted-foreground">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <PlatformPreview />
      </div>
    </section>
  );
}
