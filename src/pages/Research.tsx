import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, Sparkles } from "lucide-react";

const topics = [
  { title: "Misinformation & Disinformation", body: "How false and manipulated claims spread across Bangladeshi media and messaging platforms." },
  { title: "AI-Generated Misinformation", body: "The role of generative models in producing and scaling misleading content." },
  { title: "Synthetic Media", body: "Detection, provenance and documentation of synthetic images, audio and video." },
  { title: "Deepfakes", body: "Identification methods, limitations of detection tools and public-communication practices." },
  { title: "Information Disorder", body: "Mis-, dis- and mal-information dynamics, narratives and coordinated behaviour." },
  { title: "Platform Governance", body: "Moderation, transparency and accountability of digital platforms in low-resource contexts." },
  { title: "AI & Democracy", body: "Effects of automated systems on public discourse, elections and civic trust." },
  { title: "Digital Literacy", body: "Evidence-based approaches to building verification skills among citizens and journalists." },
  { title: "Global South Information Integrity", body: "Comparative research and methods relevant beyond a single national context." },
];

const Research = () => (
  <div className="min-h-screen bg-background pb-20 md:pb-0">
    <Navbar />
    <main>
      <section className="relative overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
        <div className="container relative py-20 md:py-24 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Research
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            Research &amp; <span className="text-primary">Information Integrity</span>
          </h1>
          <p className="mt-5 text-base text-muted-foreground leading-relaxed">
            Research direction and methodological development are led through Atlas AI Institute,
            with FactCheckBD serving as the applied, public-facing verification environment.
          </p>
        </div>
      </section>

      <section className="container py-14 max-w-5xl">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {topics.map((t) => (
            <Card key={t.title} className="border-border/60 h-full">
              <CardContent className="p-6">
                <h2 className="font-semibold text-foreground">{t.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{t.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="container pb-20 max-w-5xl">
        <Card className="border-border/60 bg-secondary/30">
          <CardContent className="p-8 md:p-10 flex gap-4 items-start">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Institutional research leadership</h2>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Atlas AI Institute provides institutional leadership, research direction and
                methodological development. Published research outputs and datasets are released as a
                public good where the underlying material can be shared responsibly.
              </p>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Built in Bangladesh, designed with Global South relevance.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
    <SiteFooter />
    <MobileBottomNav />
  </div>
);

export default Research;