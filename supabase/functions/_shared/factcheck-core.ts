/**
 * Shared FactCheckBD core pipeline helpers.
 * Used by both the text/search flow and the image flow so there is exactly one
 * publication engine, one verdict taxonomy and one audit trail.
 */

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
export const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
export const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
export const TAVILY_API_KEY = Deno.env.get("TAVILY_API_KEY");

/** FactCheckBD verdict taxonomy — the existing DB enum. Do not extend. */
export const VERDICTS = ["true", "false", "misleading", "partially_true", "unverified"] as const;
export type Verdict = (typeof VERDICTS)[number];

export function normalizeVerdict(v: unknown): Verdict {
  const s = String(v ?? "").toLowerCase().trim();
  if ((VERDICTS as readonly string[]).includes(s)) return s as Verdict;
  // Map conceptual image labels onto the existing taxonomy.
  if (s === "out_of_context" || s === "altered" || s === "satire" || s === "manipulated") return "misleading";
  if (s === "partly_true" || s === "partially true") return "partially_true";
  if (s === "insufficient_evidence" || s === "inconclusive") return "unverified";
  return "unverified";
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function sb(path: string, init: RequestInit = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
}

/** Resolve the caller from the Authorization header. Never trusts a client-supplied id. */
export async function getCaller(req: Request): Promise<{ id: string; email: string | null } | null> {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: auth },
  });
  if (!res.ok) return null;
  const u = await res.json();
  return u?.id ? { id: u.id, email: u.email ?? null } : null;
}

export async function isStaff(userId: string): Promise<boolean> {
  const res = await sb(`user_roles?user_id=eq.${userId}&select=role`);
  if (!res.ok) return false;
  const rows = await res.json();
  return (rows ?? []).some((r: { role: string }) => r.role === "admin" || r.role === "editor");
}

export async function audit(entry: {
  action: string;
  actor?: string | null;
  actor_email?: string | null;
  image_fact_check_id?: string | null;
  fact_check_id?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    await sb("fact_check_audit_logs", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        action: entry.action,
        actor: entry.actor ?? null,
        actor_email: entry.actor_email ?? null,
        image_fact_check_id: entry.image_fact_check_id ?? null,
        fact_check_id: entry.fact_check_id ?? null,
        metadata: entry.metadata ?? {},
      }),
    });
  } catch (e) {
    console.error("audit write failed", e);
  }
}

/** Call the Lovable AI Gateway with a forced tool call and return parsed arguments. */
export async function callModel(opts: {
  model?: string;
  system: string;
  content: unknown;
  tool: Record<string, unknown>;
  toolName: string;
  timeoutMs?: number;
}): Promise<{ parsed: any; responseId: string | null; model: string }> {
  const model = opts.model ?? "google/gemini-3.6-flash";
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), opts.timeoutMs ?? 90_000);
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      signal: ac.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_API_KEY}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.content },
        ],
        tools: [opts.tool],
        tool_choice: { type: "function", function: { name: opts.toolName } },
      }),
    });
    if (res.status === 429) throw new PipelineError("rate_limited", "AI service is busy. Please try again shortly.", 429);
    if (res.status === 402) throw new PipelineError("credits_exhausted", "AI credits exhausted.", 402);
    if (!res.ok) {
      console.error("gateway error", res.status, await res.text());
      throw new PipelineError("ai_unavailable", "AI analysis service is temporarily unavailable.", 502);
    }
    const data = await res.json();
    const call = data?.choices?.[0]?.message?.tool_calls?.[0];
    if (!call?.function?.arguments) {
      throw new PipelineError("ai_invalid_response", "The AI returned an unusable response. Please retry.", 502);
    }
    return { parsed: JSON.parse(call.function.arguments), responseId: data?.id ?? null, model };
  } catch (e) {
    if (e instanceof PipelineError) throw e;
    if ((e as Error)?.name === "AbortError") {
      throw new PipelineError("timeout", "The analysis timed out. Please try again.", 504);
    }
    throw new PipelineError("ai_unavailable", "AI analysis service is temporarily unavailable.", 502);
  } finally {
    clearTimeout(timer);
  }
}

export class PipelineError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** Tavily evidence discovery. Returns [] when unavailable — never fabricates sources. */
export async function discoverEvidence(query: string, maxResults = 6) {
  if (!TAVILY_API_KEY || !query) return [] as any[];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY,
        query,
        search_depth: "advanced",
        include_answer: true,
        max_results: maxResults,
        topic: "general",
      }),
    });
    if (!res.ok) {
      console.error("tavily error", res.status);
      return [];
    }
    const data = await res.json();
    return (data.results ?? []).map((r: any) => ({
      source_url: r.url,
      source_title: r.title,
      published_at: r.published_date ?? null,
      content: String(r.content ?? "").slice(0, 1200),
      relevance_score: Math.round((Number(r.score) || 0) * 100),
    }));
  } catch (e) {
    console.error("tavily failed", e);
    return [];
  }
}

const STOP = new Set([
  "the", "and", "for", "that", "this", "with", "from", "was", "were", "has", "have", "are", "not",
  "একটি", "এবং", "এই", "সেই", "করা", "হয়েছে", "হয়", "থেকে", "নয়", "কি",
]);

export function tokenize(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

/** Jaccard-style similarity used to surface previously published fact-checks. */
export function similarity(a: string, b: string): number {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  A.forEach((t) => { if (B.has(t)) inter++; });
  return Math.round((inter / Math.min(A.size, B.size)) * 100);
}

/** Search the existing FactCheckBD archive (full-text + keyword fallback). */
export async function searchArchive(claim: string, ocrText: string) {
  const terms = [...new Set([...tokenize(claim), ...tokenize(ocrText)])].slice(0, 8);
  if (terms.length === 0) return [];
  const rows: any[] = [];
  try {
    const q = encodeURIComponent(terms.map((t) => `${t}:*`).join(" | "));
    const res = await sb(
      `fact_checks?select=id,slug,title,claim,summary,verdict,created_at,published&search_tsv=fts(simple).${q}&limit=25`,
    );
    if (res.ok) rows.push(...(await res.json()));
  } catch (e) {
    console.error("archive fts failed", e);
  }
  if (rows.length === 0) {
    try {
      const like = encodeURIComponent(`%${terms[0]}%`);
      const res = await sb(
        `fact_checks?select=id,slug,title,claim,summary,verdict,created_at,published&or=(title.ilike.${like},claim.ilike.${like})&limit=15`,
      );
      if (res.ok) rows.push(...(await res.json()));
    } catch (e) {
      console.error("archive ilike failed", e);
    }
  }
  const target = `${claim} ${ocrText}`;
  return rows
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      claim: r.claim,
      verdict: r.verdict,
      published_at: r.created_at,
      similarity: Math.max(similarity(target, r.claim ?? ""), similarity(target, r.title ?? "")),
    }))
    .filter((r) => r.similarity >= 35)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);
}

export function caseId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `IMG-${stamp}-${Math.floor(100000 + Math.random() * 900000)}`;
}

/** Magic-byte container check — the client extension is never trusted. */
export function sniffMime(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (
    b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) return "image/webp";
  return null;
}

const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();
export function rateLimited(key: string, limit: number) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > limit;
}