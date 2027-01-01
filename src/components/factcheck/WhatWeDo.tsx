import { Card, CardContent } from "@/components/ui/card";
import { Search, Brain, FileBarChart, Database, GraduationCap } from "lucide-react";

const services = [
  {
    icon: Search,
    title: "Independent Fact-Checking",
    body:
      "Evidence-based verification of public claims, viral content and misleading narratives.",
  },
  {
    icon: Brain,
    title: "AI-Assisted Verification",
    body:
      "AI supports claim detection, evidence discovery and analysis while humans retain editorial responsibility.",
  },
  {
    icon: FileBarChart,
    title: "Information Integrity Research",
    body:
      "Research into misinformation, disinformation, synthetic media and emerging information threats.",
  },
  {
    icon: Database,
    title: "Open Data & Knowledge",
    body:
      "Structured claim records, datasets and research resources for public-interest use.",
  },
  {
    icon: GraduationCap,
    title: "Media & Digital Literacy",
    body:
      "Practical education for citizens, journalists, educators and young people.",
  },
];

const WhatWeDo = () => {
  return (
    <section className="container py-16 md:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold tracking-wider text-primary mb-3">WHAT WE DO</div>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            Strengthening the Information Ecosystem
          </h2>
          <p className="mt-4 text-muted-foreground">
            We combine journalism, research, technology and public education to build a more resilient information environment.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 stagger">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <Card
                key={s.title}
                className="border-border/60 bg-card/60 h-full flex flex-col lift cv-auto"
              >
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-foreground text-lg">{s.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed flex-1">
                    {s.body}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default WhatWeDo;
