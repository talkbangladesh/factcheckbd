import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Handshake, GraduationCap, ArrowUpRight } from "lucide-react";

const areas = [
  "Information integrity",
  "Media literacy",
  "Responsible AI",
  "Public-interest technology",
  "Research",
  "Digital resilience",
  "Civic information infrastructure",
];

const Partnerships = () => (
  <section className="border-t border-border/60">
    <div className="container py-16 md:py-20 max-w-5xl">
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-border/60 h-full">
          <CardContent className="p-6 md:p-8 flex flex-col h-full">
            <div className="flex items-center gap-2 text-primary mb-4">
              <Handshake className="h-5 w-5" />
              <span className="text-xs font-bold tracking-wider">PARTNERSHIPS & SUPPORT</span>
            </div>
            <h2 className="text-2xl font-bold text-foreground">Work with us</h2>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
              We welcome collaboration with journalists, researchers, educators, civil society and
              technology partners. Areas of collaboration include:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {areas.map((a) => (
                <span
                  key={a}
                  className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-medium text-foreground"
                >
                  {a}
                </span>
              ))}
            </div>
            <div className="mt-6">
              <Button asChild variant="outline" className="gap-2">
                <a href="mailto:Contact@factcheckbd.org">
                  Contact us <ArrowUpRight className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 h-full">
          <CardContent className="p-6 md:p-8 flex flex-col h-full">
            <div className="flex items-center gap-2 text-primary mb-4">
              <GraduationCap className="h-5 w-5" />
              <span className="text-xs font-bold tracking-wider">CAPACITY BUILDING</span>
            </div>
            <h2 className="text-2xl font-bold text-foreground">
              Professional Fact-Checking &amp; Information Verification Course
            </h2>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed flex-1">
              A 36-hour professional programme delivered by Atlas AI Institute. FactCheckBD serves as
              the practical, public information-integrity ecosystem supporting the training.
            </p>
            <div className="mt-6">
              <Button asChild className="gap-2">
                <a href="https://verified.atlasai.institute" target="_blank" rel="noreferrer">
                  verified.atlasai.institute <ArrowUpRight className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  </section>
);

export default Partnerships;