import { Card, CardContent } from "@/components/ui/card";
import { Building2, ShieldCheck, Globe2, ArrowDown } from "lucide-react";

const layers = [
  {
    icon: Building2,
    tag: "INSTITUTIONAL HOME",
    title: "Atlas AI Institute",
    body:
      "FactCheckBD is an initiative of Atlas AI Institute, with institutional leadership, research direction and methodological development provided through the Institute.",
  },
  {
    icon: ShieldCheck,
    tag: "PUBLIC-FACING INITIATIVE",
    title: "FactCheckBD",
    body:
      "Public-facing information integrity, fact-checking, research dissemination and public education.",
  },
];

const InstitutionalEcosystem = () => (
  <section className="border-t border-border/60 bg-secondary/30">
    <div className="container py-16 md:py-20 max-w-4xl">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="text-xs font-bold tracking-wider text-primary mb-3">INSTITUTIONAL ECOSYSTEM</div>
        <h2 className="text-3xl md:text-4xl font-bold text-foreground">Our Institutional Home</h2>
        <p className="mt-4 text-muted-foreground">
          Clear roles, clear accountability. Established 2025.
        </p>
      </div>

      <div className="space-y-3">
        {layers.map((l, i) => {
          const Icon = l.icon;
          return (
            <div key={l.title}>
              <Card className="border-border/60 bg-card/70">
                <CardContent className="p-6 flex gap-4 items-start">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold tracking-widest text-primary">{l.tag}</div>
                    <h3 className="mt-1 text-lg font-bold text-foreground">{l.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{l.body}</p>
                  </div>
                </CardContent>
              </Card>
              {i < layers.length - 1 && (
                <div className="flex justify-center py-1.5">
                  <ArrowDown className="h-4 w-4 text-muted-foreground" aria-hidden />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-sm font-medium text-foreground">
        <Globe2 className="h-4 w-4 text-primary" />
        Built in Bangladesh, designed with Global South relevance.
      </div>
    </div>
  </section>
);

export default InstitutionalEcosystem;