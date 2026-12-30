"use client";

import { useState } from "react";
import { Lock, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Field, Section, TextInput } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";

const LIMITS = {
  minCohortSize: { min: 5, max: 500, label: "Minimum cohort size for reporting a rate", hint: "Cohorts below this are flagged as indicative only." },
  minEmployerForms: { min: 1, max: 200, label: "Minimum employer forms for a gap rate", hint: "Fewer forms than this are flagged, because one form can swing the rate." },
  interviewRetentionMonths: { min: 1, max: 60, label: "Interview retention period (months)", hint: "After this, interview records are flagged for a deletion review." },
} as const;
type Key = keyof typeof LIMITS;

export default function AdminSettings() {
  const settings = useAppStore((s) => s.settings);
  const update = useAppStore((s) => s.updateSettings);
  const [draft, setDraft] = useState<Record<Key, string>>({
    minCohortSize: String(settings.minCohortSize),
    minEmployerForms: String(settings.minEmployerForms),
    interviewRetentionMonths: String(settings.interviewRetentionMonths),
  });

  const save = () => {
    const patch: Partial<Record<Key, number>> = {};
    for (const k of Object.keys(LIMITS) as Key[]) {
      const n = Number(draft[k]);
      const { min, max, label } = LIMITS[k];
      if (!Number.isInteger(n) || n < min || n > max) return toast.error(`${label} must be a whole number from ${min} to ${max}.`);
      if (n !== settings[k]) patch[k] = n;
    }
    if (Object.keys(patch).length === 0) return toast.info("Nothing changed.");
    update(patch);
    toast.success("Configuration saved", { description: "Data quality checks now use the new thresholds." });
  };

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader eyebrow="Administration" title="Configuration" description="Reporting rules used by the data quality checks, and the privacy rules that cannot be switched off." />

      <Section title="Reporting thresholds">
        <div className="grid gap-4 md:grid-cols-3">
          {(Object.keys(LIMITS) as Key[]).map((k) => (
            <Field key={k} label={LIMITS[k].label} htmlFor={`cfg-${k}`} hint={`${LIMITS[k].hint} Allowed: ${LIMITS[k].min} to ${LIMITS[k].max}.`}>
              <TextInput id={`cfg-${k}`} type="number" inputMode="numeric" min={LIMITS[k].min} max={LIMITS[k].max} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </Field>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button className="bg-brand text-white hover:bg-brand/90" onClick={save}><Save className="size-4" />Save configuration</Button>
        </div>
      </Section>

      <Section title="Fixed rules" description="These protect graduates and the integrity of the data, so they are not configurable.">
        <ul className="grid gap-2 text-sm">
          {[
            ["Opt-in sharing", "Employers see a graduate's skills record only if the graduate chose to share it."],
            ["Consent for quotes", "Interview quotes can be used only when consent is recorded."],
            ["SAMPLE DATA labels", "Fictional figures are always labelled, on screen and in every CSV export."],
            ["No self-assigned verified levels", "A verified skill level comes only from an artefact audit or a signed attestation."],
          ].map(([t, d]) => (
            <li key={t} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/4 p-3">
              <Lock className="mt-0.5 size-4 shrink-0 text-sand" />
              <span><span className="font-medium text-white">{t}. </span><span className="text-muted-foreground">{d}</span></span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
