import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import { supabase } from "@/integrations/supabase/client";
import { verdictMeta, VerdictKey } from "@/lib/verdict";
import { searchFactChecks, type FactCheckRow } from "@/lib/searchFactChecks";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { Loader2, Newspaper, Search as SearchIcon, X } from "lucide-react";
import { Input } from "@/components/ui/input";

type Row = FactCheckRow;

const PAGE_SIZE = 24;

const AllFacts = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [verdict, setVerdict] = useState<"all" | VerdictKey>("all");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);

  // Debounce typing so each keystroke does not hit the server.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  // Reset to the first page whenever the result set changes.
  useEffect(() => setPage(1), [debouncedQ, verdict, category]);

  // Server-side paginated + full-text search query — scales past 5k rows.
  const load = useCallback(async () => {
    setLoading(true);
    const { rows: data, total: count, error } = await searchFactChecks({
      q: debouncedQ,
      verdict,
      category,
      page,
      pageSize: PAGE_SIZE,
    });
    if (error) {
      console.error("Failed to load fact-checks:", error);
    } else {
      setRows(data);
      setTotal(count);
    }
    setLoading(false);
  }, [page, verdict, category, debouncedQ]);

  useEffect(() => {
    void load();
  }, [load]);

  // Category facets come from a single lightweight query, not the whole table.
  const loadCategories = useCallback(async () => {
    const { data } = await supabase
      .from("fact_checks")
      .select("category")
      .eq("published", true)
      .not("category", "is", null)
      .limit(1000);
    const list = Array.from(
      new Set(((data ?? []) as { category: string | null }[]).map((r) => r.category).filter(Boolean) as string[]),
    ).sort();
    setCategories(list);
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  // Realtime search index: newly published/edited posts land in the client
  // index (and therefore in search results) with no manual refresh.
  useRealtimeSync({
    channel: "all-fact-checks",
    tables: ["fact_checks", "media"],
    onChange: load,
  });

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = rows;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 max-w-6xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            <Newspaper className="h-3.5 w-3.5" /> ARCHIVE
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground">All Fact-Checks</h1>
          <p className="mt-3 text-muted-foreground">
            {loading ? "Loading…" : `${total} fact-checks found`}
          </p>
        </div>

        <div className="mb-8 space-y-4">
          <div className="relative max-w-xl mx-auto">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search headline, claim, tag, category, author…"
              aria-label="Search fact-checks"
              className="pl-9 pr-9 h-11 rounded-xl"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {(["all", "true", "false", "misleading", "partially_true", "unverified"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVerdict(v)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  verdict === v
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {v === "all" ? "All verdicts" : verdictMeta[v].label}
              </button>
            ))}
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {["all", ...categories].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    category === c
                      ? "bg-secondary text-secondary-foreground border-secondary"
                      : "bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {c === "all" ? "All categories" : c}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : rows.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            {total === 0 && !debouncedQ ? "No fact-checks yet." : "No fact-checks match your search."}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 stagger">
            {visible.map((f) => {
              const meta = verdictMeta[f.verdict] ?? verdictMeta.unverified;
              const Icon = meta.icon;
              return (
                <Link
                  key={f.id}
                  to={`/fact/${f.slug ?? f.id}`}
                  className={`${meta.bg} lift cv-auto rounded-2xl p-5 sm:p-6 border-2 shadow-[var(--shadow-card)] flex flex-col h-full hover:shadow-lg`}
                >
                  {f.image_url && (
                    <img
                      src={f.image_url}
                      alt={f.title}
                      loading="lazy"
                      className="mb-4 h-40 w-full rounded-xl object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <span className={`${meta.chip} inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide`}>
                      <Icon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                    <span className="text-xl sm:text-2xl font-bold text-foreground/80 tabular-nums">{f.confidence}</span>
                  </div>
                  <h3 className="mt-4 font-bold text-foreground leading-snug line-clamp-3">{f.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground line-clamp-4">{f.summary}</p>
                  <div className="mt-auto pt-5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{new Date(f.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
                    {f.category && <span className="rounded-full bg-secondary px-2 py-0.5">{f.category}</span>}
                  </div>
                  {f.author_name && (
                    <div className="pt-2 text-xs text-muted-foreground">by {f.author_name}</div>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        {!loading && total > PAGE_SIZE && (
          <nav
            aria-label="Pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
              className="rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2 text-xs text-muted-foreground">
              Page {current} of {pageCount} · showing {visible.length} of {total}
            </span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current === pageCount}
              className="rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
};

export default AllFacts;