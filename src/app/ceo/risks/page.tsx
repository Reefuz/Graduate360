"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { EmptyState, Section, Segmented } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CeoTopBar } from "@/components/ceo/ceo-parts";
import { AlertListCard, AlertWorkflowModal } from "@/components/ceo/risk-workflow";
import { ActionCentre } from "@/components/ceo/action-centre";
import { useCeo } from "@/hooks/use-ceo";
import type { AlertStatus } from "@/types";

export default function RisksPage() {
  const c = useCeo();
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | AlertStatus>("all");
  const list = c.alerts.filter((a) => filter === "all" || a.state.status === filter);
  const count = (s: AlertStatus) => c.alerts.filter((a) => a.state.status === s).length;
  const open = c.alerts.find((a) => a.alert.id === openId) ?? null;

  return (
    <div className="grid gap-5">
      <CeoTopBar title="Hidden risks and actions" />
      <p className="flex max-w-3xl items-start gap-2 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        Alerts are raised by simple, visible rules on the outcome data. Each one identifies a pattern that needs investigation; it does not prove what caused it.
      </p>

      <Section title="Decision and action centre" description="Current institutional risks, actions, responsible departments, status, review dates and measured outcomes.">
        <ActionCentre items={c.alerts} onOpen={setOpenId} />
      </Section>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All alerts", count: c.alerts.length },
          { value: "new", label: "New", count: count("new") },
          { value: "under_review", label: "Under review", count: count("under_review") },
          { value: "intervention", label: "Intervention", count: count("intervention") },
          { value: "completed", label: "Completed", count: count("completed") },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState title="No alerts in this state" body="Change the programme filter or the status tab." />
      ) : (
        <div className="grid gap-4">
          {list.map((a) => <AlertListCard key={a.alert.id} item={a} onOpen={() => setOpenId(a.alert.id)} />)}
        </div>
      )}
      <PrototypeNotice />
      <AlertWorkflowModal item={open} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}
