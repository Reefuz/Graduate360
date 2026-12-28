import { UserRoundPen, Radar, GraduationCap, TrendingUp } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Reveal } from "@/components/ui/reveal";

const STEPS = [
  {
    icon: UserRoundPen,
    title: "Build your profile",
    body: "Add your qualification, skills with proficiency levels, experience and career interests. This single profile powers every module.",
  },
  {
    icon: Radar,
    title: "Get matched and informed",
    body: "See compatibility scores with reasons, compare salaries and test what an offer leaves you after living costs.",
  },
  {
    icon: GraduationCap,
    title: "Close the gaps",
    body: "Compare your skills to employer requirements, follow recommended training and watch your readiness score rise.",
  },
  {
    icon: TrendingUp,
    title: "Track your growth",
    body: "Record salary changes, milestones and savings so you can see your career and financial progress over time.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-glow">How Graduate360 works</p>
          <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">From profile to progress in four steps</h2>
        </Reveal>
        <div className="relative grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div aria-hidden className="absolute left-0 right-0 top-[3.1rem] hidden h-px bg-gradient-to-r from-transparent via-electric/50 to-transparent lg:block" />
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.title} delay={i * 0.08}>
                <GlassCard interactive className="h-full">
                  <div className="relative mb-5 flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-electric/40 to-cyan-glow/25 shadow-[0_0_24px_-6px_#3b82ff]">
                      <Icon className="size-5 text-white" />
                    </span>
                    <span className="font-mono text-3xl font-bold text-white/15">0{i + 1}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </GlassCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
