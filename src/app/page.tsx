import { AmbientBackground } from "@/components/layout/ambient-background";
import { LandingNavbar } from "@/components/landing/navbar";
import { Hero, ProblemSection, EvidenceSection, PerspectivesSection, LoopSection, ModulesSection, RulesSection } from "@/components/landing/sections";
import { Footer } from "@/components/landing/cta-footer";

export default function LandingPage() {
  return (
    <div className="relative">
      <AmbientBackground />
      <LandingNavbar />
      <main>
        <Hero />
        <ProblemSection />
        <EvidenceSection />
        <PerspectivesSection />
        <LoopSection />
        <ModulesSection />
        <RulesSection />
      </main>
      <Footer />
    </div>
  );
}
