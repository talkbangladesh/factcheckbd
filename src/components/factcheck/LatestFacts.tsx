import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { verdictMeta, VerdictKey } from "@/lib/verdict";
import { retryQuery } from "@/lib/retryQuery";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";

interface Row {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  verdict: VerdictKey;
  confidence: number;
  created_at: string;
  featured?: boolean;
  image_url?: string | null;
  category?: string | null;
  author_name?: string | null;
}

const LatestFacts = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await retryQuery(() =>
      supabase
        .from("fact_checks")
        .select(
          "id,slug,title,summary,verdict,confidence,created_at,featured,image_url,category,author_name",
        )
        .eq("published", true)
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(7),
    );
    setRows((data ?? []) as Row[]);
    setLoading(false);
  }, []);

  // Live updates: any publish/edit/delete (or media change) refreshes instantly.
  useRealtimeSync({
    channel: "home-fact-checks",
    tables: ["fact_checks", "media"],
    onChange: load,
  });

  return (
    <section className="container py-16 md:py-20">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-bold tracking-wider text-primary mb-2">RECENTLY VERIFIED</div>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">Recent Fact-Checks</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {loading ? "Loading…" : `${rows.length} fact-check${rows.length === 1 ? "" : "s"} shown`}
          </p>
        </div>
        <Button asChild variant="outline" className="gap-2 hidden sm:inline-flex">
          <Link to="/all-facts">View All Fact-Checks <ArrowUpRight className="h-4 w-4" /></Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No fact-checks yet.</div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 stagger">
          {rows.map((f) => {
            const meta = verdictMeta[f.verdict] ?? verdictMeta.unverified;
            const Icon = meta.icon;
            return (
              <Link
                key={f.id}
                to={`/fact/${f.slug ?? f.id}`}
                className={`${meta.bg} lift cv-auto rounded-2xl p-6 border-2 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] flex flex-col`}
              >
                {f.image_url && (
                  <img
                    src={f.image_url}
                    alt={f.title}
                    loading="lazy"
                    className="mb-4 h-40 w-full rounded-xl object-cover"
                  />
                )}
                <div className="flex items-start justify-between gap-3">
                  <span className={`${meta.chip} inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide`}>
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                  <span className="text-2xl font-bold text-foreground/80">{f.confidence}</span>
                </div>

                <h3 className="mt-4 font-semibold text-foreground leading-snug line-clamp-3">{f.title}</h3>
                <p className="mt-3 text-sm text-muted-foreground line-clamp-3">{f.summary}</p>

                {(f.category || f.author_name) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {f.category && (
                      <span className="rounded-full bg-secondary px-2 py-0.5">{f.category}</span>
                    )}
                    {f.author_name && <span>by {f.author_name}</span>}
                  </div>
                )}

                <div className="mt-auto pt-5 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {new Date(f.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    Read more <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-8 sm:hidden text-center">
        <Button asChild variant="outline" className="gap-2 w-full">
          <Link to="/all-facts">View All Fact-Checks <ArrowUpRight className="h-4 w-4" /></Link>
        </Button>
      </div>
    </section>
  );
};

export default LatestFacts;
