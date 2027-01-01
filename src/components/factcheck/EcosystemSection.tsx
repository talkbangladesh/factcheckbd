import { Card, CardContent } from "@/components/ui/card";
import { Globe, Handshake, BadgeCheck, Eye, UserRound, Cpu } from "lucide-react";

const values = [
  { icon: BadgeCheck, label: "Independent" },
  { icon: Eye, label: "Evidence-Based" },
  { icon: BadgeCheck, label: "Transparent" },
  { icon: UserRound, label: "Human-Centered" },
  { icon: Cpu, label: "Technology-Enabled" },
];

const EcosystemSection = () => {
  return (
    <section className="border-t border-border/60 bg-secondary/30">
      <div className="container py-16 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-8 md:grid-cols-2">
            <Card className="border-border/60 bg-card/60 h-full">
              <CardContent className="p-6 md:p-8 flex flex-col h-full">
                <div className="flex items-center gap-2 text-primary mb-4">
                  <Globe className="h-5 w-5" />
                  <span className="text-xs font-bold tracking-wider">OUR IMPACT</span>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-3">
                  Technology, Journalism, Research & Civic Resilience
                </h3>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed flex-1">
                  FactCheckBD works at the intersection of technology, journalism, research and civic
                  resilience to strengthen Bangladesh's information ecosystem.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/60 bg-card/60 h-full">
              <CardContent className="p-6 md:p-8 flex flex-col h-full">
                <div className="flex items-center gap-2 text-primary mb-4">
                  <Handshake className="h-5 w-5" />
                  <span className="text-xs font-bold tracking-wider">COLLABORATION</span>
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-3">
                  For a More Resilient Information Environment
                </h3>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed flex-1">
                  We collaborate with journalists, researchers, civil society organizations, educators,
                  technology partners and international institutions to build trustworthy information
                  systems for the digital age.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {values.map((v) => {
              const Icon = v.icon;
              return (
                <div
                  key={v.label}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground"
                >
                  <Icon className="h-4 w-4 text-primary" />
                  {v.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default EcosystemSection;
