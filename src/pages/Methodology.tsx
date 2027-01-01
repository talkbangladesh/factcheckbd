import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import {
  Radar,
  Library,
  Layers,
  UserCheck,
  Gavel,
  FileCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  AlertOctagon,
  Bot,
} from "lucide-react";

const steps = [
  {
    n: "01",
    icon: Radar,
    title: "Claim Detection",
    body:
      "Claims are identified through a combination of AI-assisted monitoring (social platforms, news outlets, public statements) and human editorial intake (reader submissions, tip lines). Selection is guided by public-interest criteria: virality, potential for harm, and verifiability.",
  },
  {
    n: "02",
    icon: Library,
    title: "Evidence Collection",
    body:
      "Editors and AI research tools collect supporting and contradicting evidence from multiple independent sources. Primary documents are preferred over secondary reporting. Every source consulted is recorded for the audit trail, regardless of whether it appears in the final publication.",
  },
  {
    n: "03",
    icon: Layers,
    title: "Source Hierarchy",
    body:
      "Sources are weighted by reliability: (1) primary documents and official records from government bodies and regulators; (2) peer-reviewed academic publications; (3) established credible media with verifiable reporting; (4) civil society and NGO data; (5) social media content, treated as a lead rather than evidence and never used in isolation.",
  },
  {
    n: "04",
    icon: UserCheck,
    title: "Human Editorial Review",
    body:
      "Every fact-check is reviewed by a human editor before publication. Editors validate the evidence chain, check for missing context, and approve or reject the proposed verdict. The final decision is always made by a human, never by an AI system.",
  },
  {
    n: "05",
    icon: Gavel,
    title: "Verdict Assignment",
    body:
      "Verdicts are assigned from a fixed rating scale so readers can interpret findings consistently across cases.",
  },
  {
    n: "06",
    icon: FileCheck,
    title: "Publication & Correction",
    body:
      "Fact-checks are published with full source citations, the date of assessment, and the editor responsible. Corrections are issued openly with a dated note appended to the original article; we do not silently edit or unpublish content. A public correction log is maintained.",
  },
];

const ratings = [
  { icon: CheckCircle2, label: "True", color: "text-emerald-600", bg: "bg-emerald-500/10" },
  { icon: XCircle, label: "False", color: "text-red-600", bg: "bg-red-500/10" },
  { icon: AlertTriangle, label: "Misleading", color: "text-amber-600", bg: "bg-amber-500/10" },
  { icon: RefreshCw, label: "Partially True", color: "text-blue-600", bg: "bg-blue-500/10" },
  { icon: Search, label: "Unverified", color: "text-muted-foreground", bg: "bg-muted" },
];

const principles = [
  "Accuracy",
  "Evidence",
  "Transparency",
  "Independence",
  "Context",
  "Proportionality",
  "Right of Correction",
];

const stages = [
  "Claim identification",
  "Claim prioritization",
  "Source discovery",
  "Evidence collection",
  "Cross-source verification",
  "AI-assisted analysis",
  "Human editorial review",
  "Verdict assignment",
  "Publication",
  "Corrections and updates",
];

const limitations = [
  "AI retrieval may miss recent, paywalled, or non-indexed sources; editors compensate through manual search.",
  "Language models can summarise sources inaccurately or fabricate attributions; all citations are verified manually before publication.",
  "Bangla-language coverage in public datasets is sparse, which may bias automated retrieval toward English-language sources.",
  "AI cannot reliably assess intent, satire, or evolving events; such cases are escalated to human editors.",
];

const Methodology = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 text-center max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Methodology
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Verification <span className="text-primary">Methodology</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              An IFCN-aligned process combining AI-assisted research with human
              editorial control.
            </p>
          </div>
        </section>

        <section className="container py-10 max-w-4xl">
          <Card className="border-primary/40 bg-primary/5">
            <CardContent className="p-6 md:p-7 flex gap-4 items-start">
              <Bot className="h-6 w-6 text-primary mt-0.5 shrink-0" />
              <p className="text-sm md:text-base text-foreground leading-relaxed">
                <span className="font-semibold">
                  AI systems assist the verification process but do not replace human editorial
                  judgment.
                </span>{" "}
                No fully automated verdict is published. Every published fact-check is reviewed and
                approved by a human editor.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="container pb-6 max-w-4xl">
          <Card className="border-border/60">
            <CardContent className="p-6 md:p-8">
              <h2 className="text-xl font-bold text-foreground">Full verification pipeline</h2>
              <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                {stages.map((s, i) => (
                  <li key={s} className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
              <div className="mt-6 border-t border-border/60 pt-5">
                <div className="text-xs font-bold tracking-widest text-primary mb-3">PRINCIPLES</div>
                <div className="flex flex-wrap gap-2">
                  {principles.map((p) => (
                    <span
                      key={p}
                      className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-medium text-foreground"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="container pb-16 max-w-4xl">
          <div className="relative">
            <div className="absolute left-6 md:left-8 top-2 bottom-2 w-px bg-border hidden sm:block" aria-hidden />
            <div className="space-y-6">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.n} className="relative sm:pl-20">
                    <div className="hidden sm:flex absolute left-0 top-2 h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-elevated)]">
                      <Icon className="h-7 w-7" />
                    </div>
                    <Card className="border-border/60">
                      <CardContent className="p-6 md:p-8">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="sm:hidden flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold tracking-widest text-primary">
                            STEP {step.n}
                          </span>
                        </div>
                        <h3 className="text-xl md:text-2xl font-bold text-foreground">
                          {step.title}
                        </h3>
                        <p className="mt-3 text-muted-foreground leading-relaxed">{step.body}</p>

                        {step.n === "05" && (
                          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {ratings.map((r) => {
                              const RIcon = r.icon;
                              return (
                                <div
                                  key={r.label}
                                  className={`flex items-center gap-2 rounded-lg ${r.bg} px-3 py-2.5 text-sm font-medium text-foreground`}
                                >
                                  <RIcon className={`h-4 w-4 ${r.color}`} />
                                  {r.label}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="container pb-20 max-w-4xl">
          <Card className="border-border/60">
            <CardContent className="p-7 md:p-9">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                  <AlertOctagon className="h-5 w-5" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Limitations of the AI system</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                We document known limitations to support reader scrutiny and methodological
                accountability.
              </p>
              <ul className="space-y-3">
                {limitations.map((l) => (
                  <li key={l} className="text-sm text-muted-foreground leading-relaxed flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {l}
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

export default Methodology;