import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Target, Bot, UserCheck, FileCheck, Building2 } from "lucide-react";

const doings = [
  {
    icon: Bot,
    title: "AI-Assisted Claim Detection",
    body:
      "Automated monitoring of media and public discourse helps surface claims of potential public interest for editorial review.",
  },
  {
    icon: UserCheck,
    title: "Human Editorial Verification",
    body:
      "Trained editors evaluate evidence, weigh sources, and determine the verdict. AI does not publish verdicts autonomously.",
  },
  {
    icon: FileCheck,
    title: "Evidence-Based Publication",
    body:
      "Each fact-check is published with citations, methodology notes, and an open correction log to support reader scrutiny.",
  },
];

const About = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 text-center max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              About
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              About <span className="text-primary">FactCheckBD</span>
            </h1>
            <p className="mt-4 text-sm font-medium text-muted-foreground">
              Established 2025 · An initiative of Atlas AI Institute
            </p>
            <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
              Bangladesh's independent information integrity and AI-assisted verification
              platform, combining evidence-based research with human editorial review.
            </p>
          </div>
        </section>

        <section className="container py-14 max-w-3xl">
          <div className="space-y-5 text-muted-foreground leading-relaxed">
            <p>
              FactCheckBD is an independent public-interest information integrity initiative of
              Atlas AI Institute, combining AI-assisted verification, human editorial review, open
              data and research to strengthen resilience against misinformation and disinformation.
            </p>
            <p>
              Established in 2025, the platform documents, verifies and publishes evidence-based
              assessments of public claims in Bangla and English. AI tools assist with claim
              detection, evidence retrieval and source aggregation. Human editors retain full
              authority over verification, verdicts and publication. No verdict is published
              without human review.
            </p>
            <p>
              Beyond verification, the initiative maintains structured claim records and research
              resources, and supports media and digital literacy for citizens, journalists and
              educators. Built in Bangladesh, designed with Global South relevance.
            </p>
          </div>
        </section>

        <section className="container pb-14 max-w-3xl">
          <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
            <CardContent className="p-8 md:p-10 flex gap-5 items-start">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Mission</h2>
                <p className="mt-3 text-muted-foreground leading-relaxed">
                  To combat misinformation in Bangladesh through transparent,
                  evidence-based verification systems combining AI and human expertise,
                  and to publish the underlying research as a public good.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="container pb-14 max-w-4xl">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">What we do</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {doings.map((d) => {
              const Icon = d.icon;
              return (
                <Card key={d.title} className="border-border/60">
                  <CardContent className="p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-foreground">{d.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{d.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="container pb-20 max-w-3xl">
          <Card className="border-border/60 bg-secondary/30">
            <CardContent className="p-8 md:p-10">
              <div className="flex items-center gap-3 mb-3">
                <Building2 className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-bold text-foreground">Organisational structure</h2>
              </div>
              <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <li>
                  <span className="font-semibold text-foreground">Atlas AI Institute</span> —
                  institutional, research and methodological leadership.
                </li>
                <li>
                  <span className="font-semibold text-foreground">FactCheckBD</span> — the
                  public-facing information integrity and AI-assisted verification initiative.
                </li>
              </ul>
              <p className="mt-5 text-sm text-muted-foreground leading-relaxed">
                The initiative was founded by{" "}
                <span className="font-semibold text-foreground">Ahmad Rafi</span>, who serves as
                project lead. Editorial decisions are independent of any political, governmental or
                commercial entity.
              </p>
            </CardContent>
          </Card>
        </section>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default About;