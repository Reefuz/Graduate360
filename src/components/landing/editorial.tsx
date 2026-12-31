import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";
import { LogoMark } from "@/components/layout/logo";
import { GapViews, LoopStepper } from "@/components/landing/chapters";
import { NATIONAL_STATS, NON_NEGOTIABLES, PROVENANCE, PRODUCT_TAGLINE, SDG_CAVEAT, SDG_NOTES, type Provenance } from "@/data/framework";
import { kpis, records } from "@/lib/metrics";
import { cn } from "@/lib/utils";

/** Compact label for fictional figures on the landing page. */
function Sample({ className }: { className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full border border-white/20 px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] text-neutral-400", className)}>SAMPLE DATA</span>;
}

function Chapter({ id, n, title, children, className }: { id: string; n: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-16 border-t border-white/10 px-5 py-24 sm:px-8 sm:py-32", className)}>
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[14rem_1fr] lg:gap-16">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-neutral-500">Chapter {n}</p>
          <h2 id={`${id}-title`} className="mt-2 text-sm font-semibold uppercase tracking-[0.2em] text-white">{title}</h2>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export function Hero() {
  return (
    <section className="relative flex min-h-[92svh] flex-col justify-end px-5 pb-16 pt-32 sm:px-8 sm:pb-24">
      <div className="mx-auto w-full max-w-7xl">
        <Reveal>
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-neutral-500">Graduate360 · {PRODUCT_TAGLINE}</p>
          <h1 className="mt-6 max-w-[14ch] text-[clamp(3rem,9vw,8.5rem)] font-semibold leading-[0.92] tracking-[-0.045em] text-white">
            Graduate employment isn&rsquo;t graduate <span className="text-brand">success.</span>
          </h1>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="mt-10 flex flex-col gap-8 border-t border-white/10 pt-8 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-pretty text-lg leading-relaxed text-neutral-300 sm:text-xl">Spot hidden degree-to-job mismatch early, and prove verified skills.</p>
            <div className="flex flex-col items-start gap-4 md:items-end">
              <div className="flex flex-wrap gap-3">
                <Link href="/demo" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black transition-colors hover:bg-neutral-200">
                  Enter Living Lab <ArrowUpRight className="size-4" />
                </Link>
                <Link href="/ceo" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10">
                  CEO Dashboard
                </Link>
              </div>
              <p className="flex items-center gap-2 text-xs text-neutral-500"><Sample />Figures use a fictional Sample University</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function GapChapter() {
  const k = kpis(records("mkt", 2025));
  const employed = Math.round(k.employmentRate);
  const matched = Math.round(k.matchRate);
  return (
    <Chapter id="gap" n="01" title="The gap">
      <Reveal>
        <div className="grid gap-10 sm:grid-cols-2">
          <div>
            <p className="text-[clamp(5rem,14vw,11rem)] font-semibold leading-none tracking-[-0.05em] text-white tabular-nums">{employed}%</p>
            <p className="mt-3 text-lg text-neutral-300">employed</p>
            <div className="mt-5 h-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-white" style={{ width: `${employed}%` }} /></div>
          </div>
          <div>
            <p className="text-[clamp(5rem,14vw,11rem)] font-semibold leading-none tracking-[-0.05em] text-brand tabular-nums">{matched}%</p>
            <p className="mt-3 text-lg text-neutral-300">in a job that uses their degree</p>
            <div className="mt-5 h-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-brand" style={{ width: `${matched}%` }} /></div>
          </div>
        </div>
        <p className="mt-6 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
          <Sample />Sample University, BBA Marketing, 2025 cohort. Alignment is the share of employed graduates.
        </p>
        <p className="mt-10 max-w-3xl text-pretty text-2xl leading-snug text-neutral-200 sm:text-3xl">
          The headline rate says the programme works. The second number says half of its employed graduates are in jobs that don&rsquo;t need the degree.
        </p>
      </Reveal>
      <div className="mt-16">
        <GapViews />
      </div>
    </Chapter>
  );
}

export function LoopChapter() {
  return (
    <Chapter id="loop" n="02" title="The feedback loop">
      <Reveal>
        <p className="mb-12 max-w-3xl text-pretty text-2xl leading-snug text-neutral-200 sm:text-3xl">
          Quality education can pay for itself, starting with well-matched jobs. Six stages, each with the proof that would show it is working.
        </p>
      </Reveal>
      <LoopStepper />
      <p className="mt-10 text-xs text-neutral-500">A proposed theory of change to test. It is not a forecast of enrolment, income or pay.</p>
    </Chapter>
  );
}

/* ---------- Chapter 03 visuals: small, quiet, monochrome with one accent ---------- */

function VisualTrend() {
  return (
    <svg viewBox="0 0 160 80" className="h-full w-full" aria-hidden>
      {[20, 40, 60].map((y) => <line key={y} x1="0" x2="160" y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />)}
      <polyline points="8,22 56,20 104,18 152,16" fill="none" stroke="#e5e5e5" strokeWidth="2" />
      <polyline points="8,30 56,34 104,46 152,58" fill="none" stroke="#2f6bff" strokeWidth="2.5" />
      <circle cx="152" cy="58" r="3.5" fill="#2f6bff" />
    </svg>
  );
}

function VisualPassport() {
  const rows = [
    { label: "Verified", w: 46, accent: true },
    { label: "Evidenced", w: 64, accent: false },
    { label: "Self-reported", w: 88, accent: false },
  ];
  return (
    <div className="grid h-full content-center gap-2.5" aria-hidden>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3">
          <span className="w-20 text-right font-mono text-[10px] text-neutral-500">{r.label}</span>
          <span className={cn("h-2 rounded-full", r.accent ? "bg-brand" : "bg-white/25")} style={{ width: `${r.w}%` }} />
        </div>
      ))}
    </div>
  );
}

function VisualVerify() {
  return (
    <div className="grid h-full content-center gap-2" aria-hidden>
      {["Evidence reviewed", "Matches what I observed", "Competency ratings"].map((t, i) => (
        <div key={t} className="flex items-center gap-2.5 rounded-md border border-white/10 px-2.5 py-1.5">
          <span className={cn("grid size-3.5 place-items-center rounded-sm border", i < 2 ? "border-brand bg-brand" : "border-white/30")}>
            {i < 2 && <svg viewBox="0 0 10 10" className="size-2.5"><path d="M2 5.2 4.2 7.4 8 3" fill="none" stroke="#fff" strokeWidth="1.6" /></svg>}
          </span>
          <span className="text-[11px] text-neutral-300">{t}</span>
        </div>
      ))}
    </div>
  );
}

function VisualProgrammes() {
  const bars = [83, 80, 49, 85, 64, 49];
  return (
    <div className="flex h-full items-end gap-2 pb-1" aria-hidden>
      {bars.map((b, i) => (
        <span key={i} className={cn("flex-1 rounded-t-sm", i === 2 ? "bg-brand" : "bg-white/20")} style={{ height: `${b}%` }} />
      ))}
    </div>
  );
}

function VisualLab() {
  return (
    <div className="flex h-full items-center gap-1.5" aria-hidden>
      {["Hypothesis", "Baseline", "Test", "Result"].map((t, i) => (
        <div key={t} className="flex flex-1 items-center gap-1.5">
          <span className={cn("flex-1 rounded-md border px-1.5 py-2 text-center text-[10px]", i === 3 ? "border-brand text-white" : "border-white/15 text-neutral-400")}>{t}</span>
          {i < 3 && <span className="text-neutral-600">›</span>}
        </div>
      ))}
    </div>
  );
}

const ECOSYSTEM = [
  { n: "01", title: "CEO Dashboard", body: "Where the risk is, why it is happening, what to do and whether it worked, by programme.", href: "/ceo", visual: VisualTrend, flagship: true },
  { n: "02", title: "Skills Passport", body: "Graduates record projects and evidence. Self-reported, evidenced and verified skills stay separate. A Showcase feed plays their project videos.", href: "/student", visual: VisualPassport },
  { n: "03", title: "Employer Verification", body: "Employers review real work, verify skills and name the competencies they cannot find.", href: "/employer", visual: VisualVerify },
  { n: "04", title: "Programme Intelligence", body: "Departments compare programme outcomes, see skills gaps and track their interventions.", href: "/university", visual: VisualProgrammes },
  { n: "05", title: "Living Lab Experiments", body: "Interviews, insights and one-semester experiments, with every record labelled by where it came from.", href: "/lab", visual: VisualLab },
];

export function EcosystemChapter() {
  return (
    <Chapter id="ecosystem" n="03" title="The ecosystem">
      <ul className="border-b border-white/10">
        {ECOSYSTEM.map((m, i) => (
          <li key={m.href}>
            <Reveal delay={i * 0.04}>
              <Link href={m.href} className="group grid items-center gap-6 border-t border-white/10 py-8 sm:grid-cols-[3rem_1fr_12rem_auto] sm:gap-8">
                <span className="font-mono text-xs text-neutral-500">{m.n}</span>
                <span>
                  <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-3xl font-semibold tracking-tight text-white transition-colors group-hover:text-neutral-300 sm:text-4xl">{m.title}</span>
                    {m.flagship && <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">Flagship</span>}
                  </span>
                  <span className="mt-2 block max-w-xl text-pretty text-neutral-400">{m.body}</span>
                </span>
                <span className="hidden h-20 sm:block"><m.visual /></span>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-white">
                  Open <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

export function ScopeChapter() {
  return (
    <Chapter id="scope" n="04" title="Scope and guardrails">
      <p className="max-w-3xl text-pretty text-2xl leading-snug text-neutral-200 sm:text-3xl">
        An intelligence platform for university leadership. Not a job portal, a recruitment tool or a salary calculator.
      </p>
      <details className="group mt-10 border-y border-white/10">
        <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">
          Read the scope, data labels and guardrails
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid gap-12 pb-10 pt-4 lg:grid-cols-2">
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">Two rules for this prototype</h3>
            <ol className="mt-3 grid gap-2 text-neutral-200">
              {NON_NEGOTIABLES.map((r, i) => <li key={r} className="flex gap-3"><span className="font-mono text-neutral-500">{i + 1}</span>{r}</li>)}
            </ol>
            <h3 className="mt-10 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">How every figure is labelled</h3>
            <dl className="mt-3 grid gap-3">
              {(Object.keys(PROVENANCE) as Provenance[]).map((k) => (
                <div key={k} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
                  <dt className="text-sm font-medium text-white">{PROVENANCE[k].label}</dt>
                  <dd className="text-sm text-neutral-400">{PROVENANCE[k].meaning}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-10 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">Relation to the SDGs</h3>
            <ul className="mt-3 grid gap-2 text-sm text-neutral-300">
              {SDG_NOTES.map((s) => <li key={s.sdg}><span className="font-medium text-white">{s.sdg} {s.title}.</span> {s.link}</li>)}
            </ul>
            <p className="mt-2 text-xs text-neutral-500">{SDG_CAVEAT}</p>
          </div>
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">National context from the project brief</h3>
            <ul className="mt-3 divide-y divide-white/10 border-y border-white/10">
              {NATIONAL_STATS.map((s) => (
                <li key={s.value} className="py-3">
                  <p className="text-sm text-neutral-200"><span className="font-semibold text-white">{s.value}</span> {s.text}</p>
                  <p className="mt-1 font-mono text-[10px] tracking-wider text-neutral-500">SOURCE: TO BE VERIFIED AND CITED</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-neutral-500">
              These figures come from different years, populations and definitions and should not be compared as one dataset. None is shown as verified until its source, year, definition, method, population and limitations are recorded. They are separate from the SAMPLE DATA used in the prototype.
            </p>
          </div>
        </div>
      </details>
    </Chapter>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-white/10 px-5 py-14 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-7 text-white" />
            <span className="font-semibold tracking-tight text-white">Graduate360</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-neutral-500">{PRODUCT_TAGLINE}. Interactive prototype with SAMPLE DATA for a fictional university.</p>
        </div>
        <nav aria-label="Environments" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-4">
          <Link href="/ceo" className="text-neutral-400 hover:text-white">University</Link>
          <Link href="/student" className="text-neutral-400 hover:text-white">Graduate</Link>
          <Link href="/employer" className="text-neutral-400 hover:text-white">Employer</Link>
          <Link href="/admin" className="text-neutral-400 hover:text-white">Administration</Link>
        </nav>
      </div>
      <p className="mx-auto mt-10 max-w-7xl text-xs text-neutral-600">© 2026 Graduate360. Not a live service.</p>
    </footer>
  );
}
