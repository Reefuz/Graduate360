"use client";

import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/kit";
import { ProvenanceBadge } from "@/components/dashboard/prototype-notice";
import { useQualityChecks } from "@/hooks/use-quality-checks";
import { useAppStore } from "@/lib/store";
import { OUTCOMES, EMPLOYER_FEEDBACK } from "@/data/cohort";
import { NATIONAL_STATS, PROVENANCE, type Provenance } from "@/data/framework";
import { cn } from "@/lib/utils";

export default function DataGovernance() {
  const s = useAppStore((st) => st);
  const checks = useQualityChecks();
  const interviews = s.graduateInterviews.length + s.employerInterviews.length + s.leadershipInterviews.length;

  const sources: { name: string; kind: Provenance; records: string; owner: string; personal: boolean; retention: string }[] = [
    { name: "Graduate outcome survey", kind: "demo", records: `${OUTCOMES.length} responses`, owner: "Academic Quality Office", personal: true, retention: "Aggregates only on dashboards" },
    { name: "Employer feedback forms", kind: "demo", records: `${EMPLOYER_FEEDBACK.reduce((a, f) => a + f.forms, 0)} forms`, owner: "Career Services", personal: false, retention: "Programme-level counts" },
    { name: "Marketing early-warning storyline", kind: "simulated", records: "1 scenario", owner: "Demo design", personal: false, retention: "Demo only" },
    { name: "Skills Passport projects", kind: "user", records: `${s.projects.length} projects`, owner: "Each graduate", personal: true, retention: "Shared with employers only on opt-in" },
    { name: "Industry requirements", kind: "user", records: `${s.requirements.length} requirements`, owner: "Each employer", personal: false, retention: "Until removed by the employer" },
    { name: "Interviews", kind: "user", records: `${interviews} interviews`, owner: "Living Lab team", personal: true, retention: `Review after ${s.settings.interviewRetentionMonths} months` },
    { name: "Alerts and suggested actions", kind: "generated", records: "Rule-based", owner: "Platform", personal: false, retention: "Recomputed from data" },
    { name: "National statistics (project brief)", kind: "demo", records: `${NATIONAL_STATS.length} figures`, owner: "Team, to cite", personal: false, retention: "Shown with source placeholder" },
  ];

  const icon = { pass: CheckCircle2, warn: AlertTriangle, fail: XCircle };
  const tone = { pass: "text-positive", warn: "text-caution", fail: "text-danger" };

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader eyebrow="Administration" title="Data governance and quality" description="What data the platform holds, where it came from, who owns it, and whether it is fit to report." />

      <Section title="Data sources" description="Each source carries exactly one provenance label.">
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-white/10">
                <th className="px-2 py-2 font-medium">Source</th>
                <th className="px-2 py-2 font-medium">Provenance</th>
                <th className="px-2 py-2 font-medium">Records</th>
                <th className="px-2 py-2 font-medium">Owner</th>
                <th className="px-2 py-2 font-medium">Personal data</th>
                <th className="px-2 py-2 font-medium">Use and retention</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((d) => (
                <tr key={d.name} className="border-b border-white/6">
                  <td className="px-2 py-2.5 font-medium text-white">{d.name}</td>
                  <td className="px-2 py-2.5"><ProvenanceBadge kind={d.kind} /></td>
                  <td className="px-2 py-2.5 font-mono text-xs text-white/85">{d.records}</td>
                  <td className="px-2 py-2.5 text-white/85">{d.owner}</td>
                  <td className="px-2 py-2.5 text-white/85">{d.personal ? "Yes" : "No"}</td>
                  <td className="px-2 py-2.5 text-xs text-muted-foreground">{d.retention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2 xl:grid-cols-5">
          {(Object.keys(PROVENANCE) as Provenance[]).map((k) => (
            <li key={k} className="flex flex-col gap-1"><ProvenanceBadge kind={k} className="self-start" /><span>{PROVENANCE[k].meaning}</span></li>
          ))}
        </ul>
      </Section>

      <Section title="Quality checks" description="Thresholds are set in Configuration.">
        <ul className="grid gap-2">
          {checks.map((c) => {
            const Icon = icon[c.status];
            return (
              <li key={c.id} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/4 p-3">
                <Icon className={cn("mt-0.5 size-4 shrink-0", tone[c.status])} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">{c.title} <span className="ml-1 text-xs font-normal text-muted-foreground">{c.area}</span></p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{c.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Privacy principles">
        <ul className="grid gap-2 text-sm text-white/85 sm:grid-cols-2">
          <li>• Leadership dashboards show programme aggregates, never named graduates.</li>
          <li>• Graduates choose whether employers can see their skills record.</li>
          <li>• Interview quotes need recorded consent; withdrawing consent removes them.</li>
          <li>• Interviews use codes, not names, and are reviewed for deletion after the retention period.</li>
          <li>• CSV exports carry a SAMPLE DATA header and neutralise spreadsheet formulas.</li>
          <li>• Secrets stay in server environment variables. None are sent to the browser.</li>
        </ul>
      </Section>
    </div>
  );
}
