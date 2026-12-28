import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Reveal } from "@/components/ui/reveal";
import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { cn } from "@/lib/utils";

export function CallToAction() {
  return (
    <section className="px-4 py-24">
      <Reveal>
        <GlassCard strong pad="lg" className="relative mx-auto max-w-4xl overflow-hidden text-center">
          <div aria-hidden className="absolute -top-24 left-1/2 -z-10 size-72 -translate-x-1/2 rounded-full bg-electric/40 blur-[90px]" />
          <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
            See the platform from every side
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            No sign-up needed. Step into the graduate, employer, university or administrator environment and explore how the
            five modules work together.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 rounded-full bg-electric px-8 text-base font-semibold text-white shadow-[0_0_36px_-6px_#3b82ff] hover:bg-electric/90",
              )}
            >
              Enter the demo <ArrowRight className="size-4" />
            </Link>
          </div>
        </GlassCard>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 px-4 py-12">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">Bridging Graduate Potential with Industry Opportunities.</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/80">Explore</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><a className="hover:text-white" href="#problems">The five problems</a></li>
            <li><a className="hover:text-white" href="#how">How it works</a></li>
            <li><a className="hover:text-white" href="#ecosystem">Ecosystem</a></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/80">Demo environments</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-white" href="/graduate/dashboard">Graduate</Link></li>
            <li><Link className="hover:text-white" href="/employer/dashboard">Employer</Link></li>
            <li><Link className="hover:text-white" href="/university/dashboard">University</Link></li>
            <li><Link className="hover:text-white" href="/admin/dashboard">Administrator</Link></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">© 2026 Graduate360 stakeholder prototype. Not a live service.</p>
        <PrototypeNotice>All names, companies, salaries, scores and statistics are fictional and illustrative.</PrototypeNotice>
      </div>
    </footer>
  );
}
