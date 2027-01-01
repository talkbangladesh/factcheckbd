import { Card, CardContent } from "@/components/ui/card";
import { Bot, ArrowRight, CheckCircle2, XCircle, AlertTriangle, RefreshCw, Search } from "lucide-react";

const pipeline = [
  "Claim Detection",
  "Evidence Collection",
  "Source Assessment",
  "AI-Assisted Analysis",
  "Human Editorial Review",
  "Verdict",
  "Publication",
];

const verdicts = [
  { icon: CheckCircle2, label: "True", color: "text-emerald-600", desc: "Supported by reliable, verifiable evidence." },
  { icon: XCircle, label: "False", color: "text-red-600", desc: "Contradicted by the available evidence." },
  { icon: AlertTriangle, label: "Misleading", color: "text-amber-600", desc: "Partly accurate but framed or timed to mislead." },
  { icon: RefreshCw, label: "Partially True", color: "text-blue-600", desc: "Some elements accurate, others inaccurate or missing." },
  { icon: Search, label: "Unverified", color: "text-muted-foreground", desc: "Insufficient evidence to reach a conclusion." },
];

const HowWeVerify = () => (
  <section className="border-t border-border/60">
    <div className="container py-16 md:py-20 max-w-5xl">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="text-xs font-bold tracking-wider text-primary mb-3">VERIFICATION MODEL</div>
        <h2 className="text-3xl md:text-4xl font-bold text-foreground">How We Verify</h2>
        <p className="mt-4 text-muted-foreground">
          A documented, repeatable process. AI assists the process. Humans make the editorial decision.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {pipeline.map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <span className="rounded-full border border-border bg-card px-3.5 py-2 text-xs sm:text-sm font-medium text-foreground">
              {step}
            </span>
            {i < pipeline.length - 1 && (
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden />
            )}
          </div>
        ))}
      </div>

      <Card className="mt-8 border-primary/40 bg-primary/5">
        <CardContent className="p-5 md:p-6 flex gap-3 items-start">
          <Bot className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <p className="text-sm md:text-base text-foreground leading-relaxed">
            <span className="font-semibold">AI assists the process. Humans make the editorial decision.</span>{" "}
            No verdict is published without human editorial review.
          </p>
        </CardContent>
      </Card>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {verdicts.map((v) => {
          const Icon = v.icon;
          return (
            <Card key={v.label} className="border-border/60 h-full">
              <CardContent className="p-5">
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${v.color}`} />
                  <span className="text-sm font-bold uppercase tracking-wide text-foreground">{v.label}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  </section>
);

export default HowWeVerify;