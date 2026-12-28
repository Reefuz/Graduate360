import Link from "next/link";
import { ArrowRight, BookUser, BadgeCheck, Building, FlaskConical, LayoutDashboard, Quote, ShieldAlert, Wallet, Shuffle, TrendingDown, Factory } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Reveal } from "@/components/ui/reveal";
import { buttonVariants } from "@/components/ui/button";
import { PrototypeNotice, SampleBadge } from "@/components/dashboard/prototype-notice";
import { FeedbackLoop } from "@/components/loop/feedback-loop";
import { BIG_IDEA, CAPABILITIES, CENTRAL_INSIGHT, CORE_PROBLEM, NATIONAL_STATS, NON_NEGOTIABLES, PERSPECTIVES, POSITIONING, PROBLEM_DIMENSIONS } from "@/data/framework";
import { kpis, records } from "@/lib/metrics";
import { cn } from "@/lib/utils";

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-sand">{children}</p>;

export function Hero() {
  const mkt = kpis(records("mkt", 2025));
  return (
    <section className="px-4 pb-20 pt-32 sm:pt-40">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal>
          <Eyebrow>Lebih Cukup Living Lab</Eyebrow>
          <h1 className="font-display text-balance text-[2.6rem] leading-[1.05] text-white sm:text-6xl lg:text-[3.7rem]">
            Graduate employment is not the same as <em className="italic text-brand-soft">graduate success.</em>
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{POSITIONING}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/demo" className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-full bg-brand px-7 text-base font-semibold text-white hover:bg-brand/90")}>Enter the Living Lab <ArrowRight className="size-4" /></Link>
            <Link href="/ceo" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "glass h-12 rounded-full border-white/15 px-6 text-base text-white")}><LayoutDashboard className="size-4 text-brand-soft" />See the CEO dashboard</Link>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <GlassCard strong pad="lg">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Sample University · BBA Marketing · cohort 2025</p>
              <SampleBadge />
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Employment rate</p>
                <p className="font-mono text-5xl font-semibold text-white">{Math.round(mkt.employmentRate)}<span className="text-2xl text-muted-foreground">%</span></p>
                <p className="mt-1 text-xs text-positive">Looks excellent</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Job uses the degree</p>
                <p className="font-mono text-5xl font-semibold text-brand-soft">{Math.round(mkt.matchRate)}<span className="text-2xl text-muted-foreground">%</span></p>
                <p className="mt-1 text-xs text-caution">The hidden story</p>
              </div>
            </div>
            <div className="mt-6 rounded-2xl border border-danger/25 bg-danger/[0.07] p-4">
              <p className="text-xs font-semibold text-danger">Hidden risk alert</p>
              <p className="mt-1 text-sm text-white/90">{Math.round(mkt.hiddenRiskRate)}% of employed graduates are in jobs that do not use their degree and earn below RM3,000.</p>
            </div>
            <p className="mt-4 text-[11px] text-muted-foreground">Fictional institution and figures, used to show how the dashboard works.</p>
          </GlassCard>
        </Reveal>
      </div>
    </section>
  );
}

export function ProblemSection() {
  return (
    <section id="problem" className="scroll-mt-24 px-4 py-20">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
        <Reveal>
          <Eyebrow>The core problem</Eyebrow>
          <h2 className="font-display text-balance text-4xl text-white sm:text-5xl">The gaji cukup makan economy</h2>
          <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">{CORE_PROBLEM}</p>
          <p className="mt-5 border-l-2 border-brand pl-4 text-lg font-medium text-white">{CENTRAL_INSIGHT}</p>
        </Reveal>
        <Reveal delay={0.08}>
          <GlassCard strong pad="lg" className="h-full">
            <Quote className="size-6 text-brand-soft" />
            <p className="font-display mt-3 text-balance text-2xl leading-snug text-white">{BIG_IDEA}</p>
            <p className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">Our big idea, in a university leader&apos;s words</p>
          </GlassCard>
        </Reveal>
      </div>
    </section>
  );
}

const DIM_ICON = [Wallet, Shuffle, TrendingDown, Factory];

export function EvidenceSection() {
  return (
    <section id="evidence" className="scroll-mt-24 px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-12 max-w-2xl text-center">
          <Eyebrow>Problem context</Eyebrow>
          <h2 className="font-display text-balance text-4xl text-white sm:text-5xl">Why employment alone is not enough</h2>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEM_DIMENSIONS.map((d, i) => {
            const Icon = DIM_ICON[i];
            return (
              <Reveal key={d.id} delay={i * 0.05}>
                <GlassCard className="h-full">
                  <Icon className="size-5 text-brand-soft" />
                  <p className="mt-3 font-mono text-xs text-muted-foreground">{d.id}</p>
                  <h3 className="text-lg font-semibold text-white">{d.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d.body}</p>
                </GlassCard>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-10">
          <GlassCard pad="lg">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">National context, as supplied in the project brief</p>
              <span className="rounded-md border border-white/15 px-2 py-0.5 font-mono text-[10px] tracking-wider text-white/80">NATIONAL STATISTICS · NOT PLATFORM DATA</span>
            </div>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {NATIONAL_STATS.map((s) => (
                <li key={s.value} className="rounded-2xl border border-white/10 bg-white/4 p-4">
                  <p className="font-mono text-2xl font-semibold text-white">{s.value}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/85">{s.text}</p>
                  <p className="mt-3 rounded-md border border-dashed border-caution/40 px-2 py-1 text-[11px] text-caution">Source: [to be verified and cited by the team]</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              These figures come from different years, populations and measurement definitions. They should not be compared as if they were one dataset. Verify and cite each original report before any public presentation. Figures shown elsewhere in the prototype are SAMPLE DATA for a fictional institution and are separate from these national statistics.
            </p>
          </GlassCard>
        </Reveal>
      </div>
    </section>
  );
}

export function PerspectivesSection() {
  return (
    <section id="perspectives" className="scroll-mt-24 px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-12 max-w-2xl text-center">
          <Eyebrow>Three perspectives, one problem</Eyebrow>
          <h2 className="font-display text-balance text-4xl text-white sm:text-5xl">Everyone sees part of it</h2>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {PERSPECTIVES.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.06}>
              <GlassCard className="h-full">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sand">{p.title}</p>
                <p className="text-xs text-muted-foreground">{p.who}</p>
                <p className="font-display mt-4 text-xl leading-snug text-white">“{p.quote}”</p>
              </GlassCard>
            </Reveal>
          ))}
        </div>
        <div aria-hidden className="mx-auto hidden h-10 w-[66%] border-x border-b border-white/15 md:block" />
        <div aria-hidden className="mx-auto hidden h-8 w-px bg-white/15 md:block" />
        <Reveal>
          <GlassCard strong pad="lg" className="mx-auto mt-6 max-w-3xl border-brand/40 text-center md:mt-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft">The central problem they share</p>
            <p className="font-display mt-2 text-balance text-2xl text-white">Nobody can see early whether a degree is turning into well-matched, sustainable work, or prove what a graduate can do.</p>
          </GlassCard>
        </Reveal>
        <p className="mt-4 text-center text-xs text-muted-foreground">Perspective statements are framing from the project brief, not interview quotations.</p>
      </div>
    </section>
  );
}

export function LoopSection() {
  return (
    <section id="loop" className="scroll-mt-24 px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-10 max-w-2xl text-center">
          <Eyebrow>Proposed theory of change</Eyebrow>
          <h2 className="font-display text-balance text-4xl text-white sm:text-5xl">The quality education feedback loop</h2>
          <p className="mt-3 text-muted-foreground">Select a stage to see the evidence that could show progress and the module that supports it. This is a hypothesis to test, not a guarantee of enrolment, revenue or profit.</p>
        </Reveal>
        <GlassCard pad="lg"><FeedbackLoop /></GlassCard>
      </div>
    </section>
  );
}

const MODULES = [
  { href: "/ceo", icon: LayoutDashboard, title: "CEO Living Lab Dashboard", body: "The main product. Key measures, hidden risk alerts, skills gaps and the actions taken.", main: true },
  { href: "/student", icon: BookUser, title: "Graduate Skills Passport", body: "Students record projects and evidence, separating self-reported, evidenced and verified skills." },
  { href: "/employer", icon: BadgeCheck, title: "Employer Verification Portal", body: "Employers review real work, verify skills and state the competencies they cannot find." },
  { href: "/university", icon: Building, title: "University Programme Intelligence", body: "Departments see programme outcomes and skills gaps, and track interventions." },
  { href: "/lab", icon: FlaskConical, title: "Living Lab Experiments", body: "Interviews, insights and one-semester experiments that test whether the solution works." },
];

export function ModulesSection() {
  return (
    <section id="modules" className="scroll-mt-24 px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-10 max-w-2xl text-center">
          <Eyebrow>One connected ecosystem</Eyebrow>
          <h2 className="font-display text-balance text-4xl text-white sm:text-5xl">Two capabilities, five connected experiences</h2>
        </Reveal>
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          {CAPABILITIES.map((c, i) => (
            <GlassCard key={c.title} pad="md">
              <p className="font-mono text-xs text-sand">Capability {i + 1}</p>
              <p className="mt-1 text-lg font-semibold text-white">{c.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{c.body}</p>
            </GlassCard>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => (
            <Reveal key={m.href} delay={i * 0.04} className={m.main ? "lg:row-span-2" : undefined}>
              <GlassCard interactive className={cn("group h-full", m.main && "border-brand/45")}>
                <Link href={m.href} className="flex h-full flex-col">
                  <m.icon className="size-6 text-brand-soft" />
                  {m.main && <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-brand-soft">Main product</p>}
                  <p className={cn("mt-3 font-semibold text-white", m.main ? "text-2xl" : "text-lg")}>{m.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.body}</p>
                  <p className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-brand-soft">Open <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></p>
                </Link>
              </GlassCard>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">Not a job portal, internship portal, recruitment platform or salary calculator. A Living Lab for whether education is translating into meaningful, well-matched and sustainable careers.</p>
      </div>
    </section>
  );
}

export function RulesSection() {
  return (
    <section className="px-4 py-16">
      <Reveal>
        <GlassCard strong pad="lg" className="mx-auto max-w-4xl">
          <p className="flex items-center gap-2 text-sm font-semibold text-white"><ShieldAlert className="size-4 text-sand" />Two non-negotiable rules for this prototype</p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {NON_NEGOTIABLES.map((r, i) => <li key={r} className="rounded-2xl border border-sand/25 bg-sand/[0.07] p-4 text-sm text-white/90"><span className="mr-2 font-mono text-sand">{i + 1}.</span>{r}</li>)}
          </ol>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <PrototypeNotice>Interactive prototype. No real accounts, authentication, student data or verification.</PrototypeNotice>
            <Link href="/demo" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand/90")}>Enter the Living Lab <ArrowRight className="size-4" /></Link>
          </div>
        </GlassCard>
      </Reveal>
    </section>
  );
}
