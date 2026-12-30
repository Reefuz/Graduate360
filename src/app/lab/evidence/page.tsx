import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/kit";
import { ProvenanceBadge } from "@/components/dashboard/prototype-notice";
import { CITATION_FIELDS, METRIC_DEFINITIONS, NATIONAL_STATS, PROVENANCE, SAMPLE_CAVEAT, SDG_CAVEAT, SDG_NOTES, VALIDATION_QUESTIONS, type Provenance } from "@/data/framework";

export const metadata: Metadata = { title: "Evidence standards" };

export default function EvidenceStandards() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader
        eyebrow="Living Lab"
        title="Evidence standards"
        description="How Graduate360 labels data, defines its measures and decides when a claim is supported. Use this page before presenting any figure."
      />

      <Section title="Five kinds of data" description="Every figure or record belongs to one of these. The label travels with it.">
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {(Object.keys(PROVENANCE) as Provenance[]).map((k) => (
            <li key={k} className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/4 p-4">
              <ProvenanceBadge kind={k} className="self-start" />
              <p className="text-sm font-semibold text-white">{PROVENANCE[k].label}</p>
              <p className="text-xs leading-relaxed text-white/80">{PROVENANCE[k].meaning}</p>
              <p className="mt-auto text-[11px] leading-relaxed text-muted-foreground">In this prototype: {PROVENANCE[k].examples}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Metric definitions" description="These measures are often reported as if they were one. Report each separately, with its denominator.">
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-white/10">
                <th className="px-2 py-2 font-medium">Measure</th>
                <th className="px-2 py-2 font-medium">Definition</th>
                <th className="px-2 py-2 font-medium">Denominator</th>
                <th className="px-2 py-2 font-medium">Caution</th>
              </tr>
            </thead>
            <tbody>
              {METRIC_DEFINITIONS.map((m) => (
                <tr key={m.term} className="border-b border-white/6 align-top">
                  <td className="px-2 py-2.5 font-medium text-white">{m.term}</td>
                  <td className="px-2 py-2.5 text-white/85">{m.definition}</td>
                  <td className="px-2 py-2.5 text-white/85">{m.denominator}</td>
                  <td className="px-2 py-2.5 text-xs text-muted-foreground">{m.caution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Before a real statistic is shown as verified" description={`${NATIONAL_STATS.length} national figures from the brief are waiting for these fields.`}>
          <ol className="grid gap-1.5 text-sm text-white/90">
            {CITATION_FIELDS.map((f, i) => <li key={f}><span className="mr-2 font-mono text-sand">{i + 1}.</span>{f}</li>)}
          </ol>
          <p className="mt-3 text-xs text-muted-foreground">Figures from different years, populations or definitions are never combined or compared as one dataset.</p>
        </Section>

        <Section title="Interview sample caveat">
          <p className="text-sm leading-relaxed text-white/90">{SAMPLE_CAVEAT}</p>
          <p className="mt-3 text-xs text-muted-foreground">Report interview findings as “n of N people we spoke to said…”, name how they were recruited, and avoid percentages for small groups.</p>
        </Section>
      </div>

      <Section title="Validation questions" description="Ask these of real stakeholders before claiming the problem is proven. Record answers in Interviews.">
        <div className="grid gap-4 md:grid-cols-3">
          {VALIDATION_QUESTIONS.map((g) => (
            <div key={g.group} className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.group}</p>
              <ul className="mt-2 grid gap-2 text-sm text-white/90">{g.questions.map((q) => <li key={q}>• {q}</li>)}</ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Sustainable Development Goals">
        <ul className="grid gap-3 md:grid-cols-2">
          {SDG_NOTES.map((s) => (
            <li key={s.sdg} className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <p className="text-sm font-semibold text-white">{s.sdg} · {s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-white/80">{s.link}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">{SDG_CAVEAT}</p>
      </Section>
    </div>
  );
}
