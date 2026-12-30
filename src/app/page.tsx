import { LandingNavbar } from "@/components/landing/navbar";
import { EcosystemChapter, GapChapter, Hero, LandingFooter, LoopChapter, ScopeChapter } from "@/components/landing/editorial";

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh bg-black text-white">
      <LandingNavbar />
      <main>
        <Hero />
        <GapChapter />
        <LoopChapter />
        <EcosystemChapter />
        <ScopeChapter />
      </main>
      <LandingFooter />
    </div>
  );
}
