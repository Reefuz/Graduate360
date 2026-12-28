import { AmbientBackground } from "@/components/layout/ambient-background";
import { LandingNavbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { StatsBand } from "@/components/landing/stats-band";
import { Problems } from "@/components/landing/problems";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Ecosystem } from "@/components/landing/ecosystem";
import { CallToAction, Footer } from "@/components/landing/cta-footer";

export default function LandingPage() {
  return (
    <div className="relative">
      <AmbientBackground intense />
      <LandingNavbar />
      <main>
        <Hero />
        <StatsBand />
        <Problems />
        <HowItWorks />
        <Ecosystem />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
}
