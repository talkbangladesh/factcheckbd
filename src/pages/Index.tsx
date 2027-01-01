import Navbar from "@/components/factcheck/Navbar";
import Hero from "@/components/factcheck/Hero";
import ObservatoryCTA from "@/components/factcheck/ObservatoryCTA";
import WhatWeDo from "@/components/factcheck/WhatWeDo";
import LatestFacts from "@/components/factcheck/LatestFacts";
import EcosystemSection from "@/components/factcheck/EcosystemSection";
import HowWeVerify from "@/components/factcheck/HowWeVerify";
import InstitutionalEcosystem from "@/components/factcheck/InstitutionalEcosystem";
import Partnerships from "@/components/factcheck/Partnerships";
import TelegramBot from "@/components/factcheck/TelegramBot";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";

const Index = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <Hero />
        <ObservatoryCTA />
        <LatestFacts />
        <WhatWeDo />
        <HowWeVerify />
        <InstitutionalEcosystem />
        <EcosystemSection />
        <Partnerships />
        <TelegramBot />
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Index;
