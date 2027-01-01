import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Info } from "lucide-react";

const stats = [
  { label: "Published fact-checks", value: "Growing" },
  { label: "Established", value: "2025" },
  { label: "Geographic focus", value: "Bangladesh" },
  { label: "Languages covered", value: "Bangla · English" },
];

const categories = [
  { name: "Politics & elections", share: 32 },
  { name: "Health & public safety", share: 22 },
  { name: "Viral media (image / video)", share: 18 },
  { name: "Religion & communal claims", share: 12 },
  { name: "Science & climate", share: 8 },
  { name: "Other", share: 8 },
];

const patterns = [
  "Out-of-context images and video clips repurposed for political messaging",
  "Fabricated screenshots imitating credible newsrooms",
  "Misattributed quotes ascribed to public figures",
  "Health misinformation around treatments and vaccines",
  "Election-period rumours targeting candidates and voting procedures",
  "Communal incitement framed as news reports",
];

const timeline = [
  { period: "Stage 1", title: "Dataset foundation", body: "Initial structured claim corpus assembled; methodology and editorial policies drafted." },
  { period: "Stage 2", title: "Editorial pipeline", body: "Human + AI verification workflow operationalised; first verified fact-checks published." },
  { period: "Stage 3", title: "Public infrastructure", body: "Public submission channel, correction log, and quarterly impact reporting established." },
  { period: "Stage 4", title: "Institutional scale", body: "IFCN application, grant funding, partnerships with academic and media institutions." },
];

const Impact = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Impact Metrics
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Impact <span className="text-primary">Metrics</span>
            </h1>
            <p className="mt-5 text-base text-muted-foreground leading-relaxed">
              Quantitative indicators of the platform's coverage, editorial output, and
              the misinformation landscape it observes.
            </p>
          </div>
        </section>

        <section className="container py-10 max-w-5xl">
          <Card className="border-amber-500/40 bg-amber-500/5 mb-8">
            <CardContent className="p-5 flex gap-3 items-start">
              <Info className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-foreground leading-relaxed">
                FactCheckBD is in an early operational stage. Some metrics below reflect
                indicative measurements from the internal dataset rather than mature
                publication volume. All figures will be re-baselined and reported
                quarterly as the editorial pipeline matures.
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <Card key={s.label} className="border-border/60">
                <CardContent className="p-5">
                  <div className="text-2xl font-bold text-foreground">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="container pb-12 max-w-5xl">
          <h2 className="text-2xl font-bold text-foreground mb-2">Category distribution</h2>
          <p className="text-sm text-muted-foreground mb-5">
            Indicative share of claim records by topic, based on the internal dataset.
          </p>
          <Card className="border-border/60">
            <CardContent className="p-6 space-y-4">
              {categories.map((c) => (
                <div key={c.name}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-foreground">{c.name}</span>
                    <span className="text-muted-foreground font-mono">{c.share}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${c.share}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section className="container pb-12 max-w-5xl">
          <h2 className="text-2xl font-bold text-foreground mb-2">Growth timeline</h2>
          <p className="text-sm text-muted-foreground mb-5">
            Stage-based progression of the platform.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {timeline.map((t) => (
              <Card key={t.period} className="border-border/60">
                <CardContent className="p-6">
                  <div className="text-xs font-bold tracking-widest text-primary">{t.period}</div>
                  <h3 className="mt-1 text-lg font-bold text-foreground">{t.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{t.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="container pb-20 max-w-5xl">
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Common misinformation patterns
          </h2>
          <p className="text-sm text-muted-foreground mb-5">
            Recurring formats observed across the dataset.
          </p>
          <Card className="border-border/60">
            <CardContent className="p-6">
              <ul className="space-y-3">
                {patterns.map((p) => (
                  <li key={p} className="flex gap-3 text-sm text-muted-foreground leading-relaxed">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {p}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Impact;