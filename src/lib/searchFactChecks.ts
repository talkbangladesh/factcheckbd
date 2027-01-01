import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import type { VerdictKey } from "@/lib/verdict";

export interface FactCheckRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  verdict: VerdictKey;
  confidence: number;
  created_at: string;
  category: string | null;
  claim?: string | null;
  tags?: string[] | null;
  keywords?: string | null;
  author_name?: string | null;
  language?: string | null;
  image_url?: string | null;
}

export const FACT_CHECK_FIELDS =
  "id,slug,title,summary,verdict,confidence,created_at,category,claim,tags,keywords,author_name,language,image_url";

/** Turn a user query into a safe tsquery with prefix matching (Bengali-safe). */
export const toTsQuery = (term: string) =>
  term
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}\p{M}]/gu, ""))
    .filter(Boolean)
    .map((w) => `${w}:*`)
    .join(" & ");

export interface SearchOptions {
  q?: string;
  verdict?: "all" | VerdictKey;
  category?: string;
  page?: number;
  pageSize?: number;
}

export interface SearchResult {
  rows: FactCheckRow[];
  total: number;
  error: string | null;
}

/**
 * Single reusable archive search used by the Home search bar, the Search page
 * and the All Facts archive. Server-side full-text search + pagination.
 */
export async function searchFactChecks(opts: SearchOptions = {}): Promise<SearchResult> {
  const { q = "", verdict = "all", category = "all", page = 1, pageSize = 24 } = opts;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("fact_checks")
    .select(FACT_CHECK_FIELDS, { count: "exact" })
    .eq("published", true);

  if (verdict !== "all") query = query.eq("verdict", verdict);
  if (category !== "all") query = query.eq("category", category);

  const ts = toTsQuery(q);
  if (ts) query = query.textSearch("search_tsv", ts, { config: "simple" });

  const res = (await retryQuery(() =>
    query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1)
      .returns<FactCheckRow[]>(),
  )) as { data: FactCheckRow[] | null; error: any; count?: number | null };

  if (res.error) {
    return { rows: [], total: 0, error: res.error.message ?? "Search failed" };
  }
  return { rows: (res.data ?? []) as FactCheckRow[], total: res.count ?? 0, error: null };
}
