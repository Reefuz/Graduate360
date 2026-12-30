"use client";

import { Section } from "@/components/dashboard/kit";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CeoTopBar } from "@/components/ceo/ceo-parts";
import { FeedbackLoop } from "@/components/loop/feedback-loop";
import { DashboardParts } from "@/components/ceo/dashboard-parts";

export default function LoopPage() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <CeoTopBar title="Quality education feedback loop" />
      <Section description="A proposed theory of change. Hover or select a stage to see what evidence could show progress and which module supports it. Improved outcomes do not automatically guarantee enrolment, revenue or profit.">
        <FeedbackLoop />
      </Section>
      <Section title="How the dashboard parts feed the loop">
        <DashboardParts />
      </Section>
      <PrototypeNotice>Stage indicators use SAMPLE DATA from the prototype. Stages 5 and 6 cannot be measured within one semester.</PrototypeNotice>
    </div>
  );
}
