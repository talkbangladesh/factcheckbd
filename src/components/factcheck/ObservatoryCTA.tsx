import { Link } from "react-router-dom";
import { ArrowRight, Radar, BarChart3, Database, LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";

const highlights = [
  { icon: BarChart3, label: "Monthly volume" },
  { icon: LineChart, label: "Narrative trends" },
  { icon: Database, label: "Open dataset" },
];

const ObservatoryCTA = () => (
  <section className="container py-10 md:py-12">
    <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-foreground">
            <Radar className="h-3.5 w-3.5" />
            Flagship research
          </div>
          <h2 className="mt-3 text-xl md:text-2xl font-bold tracking-tight text-foreground">
            Bangladesh Misinformation Observatory
          </h2>
          <p className="mt-2 text-sm md:text-base text-muted-foreground leading-relaxed">
            Research-grade intelligence on Bangladesh’s evolving misinformation landscape.
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {highlights.map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className="h-3.5 w-3.5 text-primary" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <Button asChild size="lg" className="rounded-xl gap-2 shrink-0 w-full md:w-auto font-semibold">
          <Link to="/observatory">
            Explore Observatory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  </section>
);

export default ObservatoryCTA;
