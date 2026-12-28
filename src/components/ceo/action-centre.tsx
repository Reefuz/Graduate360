"use client";

import { EmptyState, StatusBadge } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { RiskLevel } from "@/components/ceo/ceo-parts";
import type { AlertItem } from "@/components/ceo/risk-workflow";
import { useAppStore } from "@/lib/store";
import { ALERT_STATUS_LABEL } from "@/types";

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" }) : "Not set");

/**
 * Decision and Action Centre: institutional risks, suggested actions, owners,
 * status, review dates and measured outcomes in one table. Also lists
 * programme interventions started from Programme Intelligence.
 */
export function ActionCentre({ items, onOpen }: { items: AlertItem[]; onOpen: (id: string) => void }) {
  const interventions = useAppStore((s) => s.interventions);
  const programmeActions = interventions.filter((iv) => !iv.alertId);
  if (items.length === 0 && programmeActions.length === 0) return <EmptyState title="No risks or actions for this programme" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[56rem] text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b border-white/8">
            <th className="py-2.5 pr-3 font-medium">Institutional risk</th>
            <th className="px-3 py-2.5 font-medium">Suggested or chosen action</th>
            <th className="px-3 py-2.5 font-medium">Responsible</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-3 py-2.5 font-medium">Review date</th>
            <th className="py-2.5 pl-3 font-medium">Measured outcome</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/6 align-top">
          {items.map(({ alert, state, intervention }) => (
            <tr key={alert.id} className="cursor-pointer hover:bg-white/3" onClick={() => onOpen(alert.id)}>
              <td className="py-3 pr-3">
                <button type="button" className="text-left font-medium text-white hover:underline" onClick={(e) => { e.stopPropagation(); onOpen(alert.id); }}>{alert.title}</button>
                <div className="mt-1 flex flex-wrap gap-1"><RiskLevel level={alert.level} /><SampleBadge /></div>
              </td>
              <td className="px-3 py-3 text-xs text-white/85">{intervention?.title ?? alert.suggestedAction}</td>
              <td className="px-3 py-3 text-xs text-white/85">{intervention?.department ?? state.owner ?? <span className="text-muted-foreground">Unassigned · {alert.whoDecides}</span>}</td>
              <td className="px-3 py-3"><StatusBadge status={state.status} label={ALERT_STATUS_LABEL[state.status]} /></td>
              <td className="px-3 py-3 text-xs text-muted-foreground">{fmt(intervention?.reviewDate)}</td>
              <td className="py-3 pl-3 text-xs">
                {intervention?.status === "completed" ? (
                  <span className="text-positive">{intervention.actual}</span>
                ) : intervention ? (
                  <span className="text-muted-foreground">Target: {intervention.target}</span>
                ) : (
                  <span className="text-muted-foreground">No measure yet</span>
                )}
              </td>
            </tr>
          ))}
          {programmeActions.map((iv) => (
            <tr key={iv.id}>
              <td className="py-3 pr-3 text-xs text-muted-foreground">Programme skills gap (from Programme Intelligence)</td>
              <td className="px-3 py-3 text-xs text-white/85">{iv.title}</td>
              <td className="px-3 py-3 text-xs text-white/85">{iv.department}</td>
              <td className="px-3 py-3"><StatusBadge status={iv.status} label={iv.status === "completed" ? "Completed" : "In progress"} /></td>
              <td className="px-3 py-3 text-xs text-muted-foreground">{fmt(iv.reviewDate)}</td>
              <td className="py-3 pl-3 text-xs">{iv.status === "completed" ? <span className="text-positive">{iv.actual}</span> : <span className="text-muted-foreground">Target: {iv.target}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
