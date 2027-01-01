import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sparkles,
  Wallet,
  Rocket,
  Target,
  Trophy,
  Check,
  BarChart3,
  Handshake,
  Code2,
} from "lucide-react";

const kpis = [
  { label: "Published fact-checks", body: "Cumulative count of human-reviewed fact-checks published per quarter." },
  { label: "Dataset growth", body: "Quarterly growth in published, editor-verified claim records." },
  { label: "Source coverage", body: "Number of distinct primary and credible secondary sources cited per fact-check." },
  { label: "Correction rate", body: "Share of published fact-checks subsequently corrected — tracked transparently." },
  { label: "Reader reach", body: "Monthly unique readers of fact-check articles on factcheckbd.org." },
  { label: "API & research usage", body: "Number of researchers and institutions accessing the dataset and API." },
];

const sustainability = [
  { icon: Wallet, title: "Grants", body: "Public-interest journalism, civic technology, and AI safety grants from international foundations." },
  { icon: Handshake, title: "Institutional partnerships", body: "Collaboration with universities, newsrooms, and civil society organisations on joint research." },
  { icon: Code2, title: "Research API access", body: "Structured API access to the claim dataset for academic and non-commercial research use." },
];

const goals = [
  {
    icon: Rocket,
    label: "Short term",
    year: "0–12 months",
    items: [
      "Operationalise the human + AI verification workflow end-to-end",
      "Publish fact-checks consistently in Bangla and English",
      "Open a public claim submission channel and correction log",
      "Publish dataset and methodology documentation",
    ],
  },
  {
    icon: Target,
    label: "Medium term",
    year: "12–24 months",
    items: [
      "Apply for IFCN signatory status",
      "Secure two to three institutional grants or partnerships",
      "Release a public research API with rate-limited access",
      "Expand coverage of health, election, and climate misinformation",
    ],
  },
  {
    icon: Trophy,
    label: "Long term",
    year: "24+ months",
    items: [
      "Build Bangladesh's public-interest misinformation infrastructure",
      "Open-source core verification tooling for South Asian newsrooms",
      "Train a new generation of fact-checkers through formal partnerships",
    ],
  },
];

const Funding = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 text-center max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Funding & Roadmap
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Funding & <span className="text-primary">Roadmap</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              A structured roadmap toward a sustainable public-interest information
              infrastructure for Bangladesh.
            </p>
          </div>
        </section>

        <section className="container py-14 max-w-4xl">
          <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
            <CardContent className="p-8 md:p-10">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Wallet className="h-6 w-6" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">Current status</h2>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                FactCheckBD is presently a self-funded initiative led by its founder. No
                external grant, advertising, government, or political funding is currently
                received. The platform is actively preparing applications to
                public-interest journalism and civic technology funders.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="container pb-14 max-w-5xl">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
            <BarChart3 className="h-6 w-6 text-primary" /> Key performance indicators
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            Measurable indicators used to track institutional progress and reported
            transparently on the Impact Metrics page.
          </p>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {kpis.map((k) => (
              <Card key={k.label} className="border-border/60">
                <CardContent className="p-6">
                  <div className="text-sm font-semibold text-foreground">{k.label}</div>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{k.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="container pb-14 max-w-5xl">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
            Sustainability model
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {sustainability.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title} className="border-border/60">
                  <CardContent className="p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-foreground">{s.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="container pb-20 max-w-6xl">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">Roadmap</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {goals.map((g) => {
              const Icon = g.icon;
              return (
                <Card key={g.label} className="border-border/60 flex flex-col">
                  <CardContent className="p-7 flex-1 flex flex-col">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold tracking-widest text-muted-foreground">
                        {g.year}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground">{g.label}</h3>
                    <ul className="mt-4 space-y-3 flex-1">
                      {g.items.map((it) => (
                        <li key={it} className="flex items-start gap-3 text-sm">
                          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                            <Check className="h-3 w-3" />
                          </div>
                          <span className="text-muted-foreground leading-relaxed">{it}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Funding;