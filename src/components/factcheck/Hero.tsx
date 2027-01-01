import { useState, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ShieldCheck, Search, Image as ImageIcon, ArrowRight, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";

const Hero = () => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  return (
    <section className="relative border-b border-border/60 bg-secondary/40">
      <div className="container py-14 md:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Independent · Evidence-based · Human-reviewed
          </div>

          <h1 className="mt-6 text-[2rem] leading-[1.15] md:text-5xl md:leading-[1.1] font-bold tracking-tight text-foreground">
            Building a Trusted Information Ecosystem
          </h1>

          <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            AI-assisted verification with human editorial review, built for a more resilient
            information environment.
          </p>

          <p className="mt-3 text-xs md:text-sm font-medium text-muted-foreground">
            An initiative of Atlas AI Institute · Established 2025
          </p>

          <form onSubmit={submit} className="mt-8 mx-auto w-full max-w-2xl">
            <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-[var(--shadow-card)] focus-within:border-primary/50 focus-within:shadow-[var(--shadow-elevated)] transition-shadow">
              <div className="flex items-center pl-2.5 text-muted-foreground shrink-0">
                <Search className="h-5 w-5" />
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Verify a claim — paste a statement or headline"
                aria-label="Verify a claim"
                className="flex-1 min-w-0 bg-transparent px-2 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none text-sm sm:text-base"
              />
              <button
                type="button"
                onClick={() => navigate("/forensic")}
                className="hidden sm:flex p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary shrink-0"
                aria-label="Check an image"
              >
                <ImageIcon className="h-5 w-5" />
              </button>
              <Button type="submit" size="lg" className="rounded-xl gap-2 shrink-0 px-4 sm:px-6 font-semibold">
                <span className="hidden sm:inline">Verify a Claim</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="mt-4 mx-auto w-full max-w-2xl">
            <Button asChild variant="outline" className="h-11 rounded-xl gap-2 bg-card w-full sm:w-auto">
              <Link to="/all-facts">
                <Newspaper className="h-4 w-4" />
                Explore Fact-Checks
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
