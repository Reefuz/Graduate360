"use client";

import { Section } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CeoTopBar } from "@/components/ceo/ceo-parts";
import { FeedbackLoop } from "@/components/loop/feedback-loop";
import { DashboardParts } from "@/components/ceo/dashboard-parts";

export default function LoopPage() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <CeoTopBar title="Quality education feedback loop" />
      <Section description="A proposed theory of change, not a guarantee.">
        <FeedbackLoop />
      </Section>
      <Section title="How the parts feed the loop">
        <DashboardParts />
      </Section>
      <PrototypeNotice>Stages 5 and 6 can’t be measured within a semester.</PrototypeNotice>
    </div>
  );
}
