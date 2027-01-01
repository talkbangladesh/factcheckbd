// FactCheckBD unified fact-checking pipeline.
// Input → Claim extraction → Classification → Evidence search → Source quality →
// Cross-check → Date/context verification → Verdict → Confidence → Human review gate → Response.
// Used by the website, the Telegram bot and the Facebook Messenger bot.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const TAVILY_API_KEY = Deno.env.get("TAVILY_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const CACHE_TTL_MINUTES = 30;

/** Minimum AI confidence required to publish a result automatically. */
const AUTO_PUBLISH_MIN_CONFIDENCE = 55;

/** DB enum values — not_a_claim is channel-only and never persisted. */
const DB_VERDICTS = ["true", "false", "misleading", "partially_true", "unverified"];

/** High-risk topics that must be routed to human review before being called verified. */
const HIGH_RISK = [
  "election", "vote", "politic", "government", "minister", "parliament", "ভোট", "নির্বাচন", "সরকার", "মন্ত্রী",
  "health", "vaccine", "medicine", "covid", "cancer", "স্বাস্থ্য", "টিকা", "ওষুধ", "ক্যান্সার",
  "war", "attack", "killed", "death", "died", "injur", "যুদ্ধ", "হামলা", "নিহত", "মৃত্যু", "আহত",
  "hindu", "muslim", "religio", "temple", "mosque", "ধর্ম", "হিন্দু", "মুসলিম", "মন্দির", "মসজিদ", "সাম্প্রদায়িক",
  "corrupt", "scam", "fraud", "bank", "loan", "taka", "crore", "দুর্নীতি", "কেলেঙ্কারি", "ব্যাংক", "কোটি", "টাকা",
  "breaking", "ব্রেকিং",
];

function isHighRisk(text: string): boolean {
  const t = (text || "").toLowerCase();
  return HIGH_RISK.some((k) => t.includes(k));
}

async function hashClaim(claim: string): Promise<string> {
  const normalized = claim.trim().toLowerCase().replace(/\s+/g, " ");
  const buf = new TextEncoder().encode(normalized);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sbFetch(path: string, init: RequestInit = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
}

const STOP = new Set(["the","and","for","that","this","with","from","was","were","has","have","are","not","একটি","এবং","এই","সেই","করা","হয়েছে","হয়","থেকে","নয়","কি"]);
function tokenize(text: string): string[] {
  return (text || "").toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s]+/gu, " ").split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}
function similarity(a: string, b: string): number {
  const A = new Set(tokenize(a)); const B = new Set(tokenize(b));
  if (!A.size || !B.size) return 0;
  let inter = 0; A.forEach((t) => { if (B.has(t)) inter++; });
  return Math.round((inter / Math.min(A.size, B.size)) * 100);
}

/** Step 9 — reuse an existing published fact-check for the same claim. */
async function findExistingFactCheck(claim: string) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const terms = tokenize(claim).slice(0, 6);
    if (!terms.length) return null;
    const like = encodeURIComponent(`%${terms[0]}%`);
    const res = await sbFetch(
      `fact_checks?select=id,slug,title,claim,summary,verdict,confidence,sources,created_at,author_id&published=eq.true&or=(claim.ilike.${like},title.ilike.${like})&limit=25`,
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const best = (rows ?? [])
      .map((r: any) => ({ r, s: Math.max(similarity(claim, r.claim ?? ""), similarity(claim, r.title ?? "")) }))
      .sort((a: any, b: any) => b.s - a.s)[0];
    if (!best || best.s < 78) return null;
    // Stale results get re-checked instead of blindly reused.
    const ageDays = (Date.now() - new Date(best.r.created_at).getTime()) / 86400000;
    if (ageDays > 30) return null;
    return best.r;
  } catch (e) {
    console.error("duplicate lookup failed", e);
    return null;
  }
}

/** Source quality tiering — official/academic/reputable outweighs social virality. */
function sourceTier(url: string): number {
  const u = (url || "").toLowerCase();
  if (/\.gov(\.[a-z]{2})?\//.test(u) || u.includes("who.int") || u.includes("un.org") || u.includes("bb.org.bd")) return 1;
  if (u.includes(".edu") || u.includes("nature.com") || u.includes("nih.gov") || u.includes("thelancet")) return 2;
  if (/(bbc|reuters|apnews|afp|aljazeera|prothomalo|thedailystar|bdnews24|jugantor|ittefaq|kalerkantho|samakal|tbsnews|dhakatribune)\./.test(u)) return 3;
  if (/(factcheck|snopes|altnews|boomlive|rumorscanner|politifact)/.test(u)) return 3;
  if (/(facebook|twitter|x\.com|tiktok|instagram|youtube|reddit|quora)\./.test(u)) return 5;
  return 4;
}

async function tavily(query: string, maxResults: number) {
  if (!TAVILY_API_KEY || !query) return [] as any[];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY, query, search_depth: "advanced",
        include_answer: true, max_results: maxResults, topic: "general",
      }),
    });
    if (!res.ok) { console.error("Tavily error", res.status); return []; }
    const data = await res.json();
    return (data.results ?? []).map((r: any) => ({
      title: r.title, url: r.url, content: String(r.content ?? "").slice(0, 1200),
      published_date: r.published_date ?? null, score: r.score ?? 0, tier: sourceTier(r.url),
    }));
  } catch (e) { console.error("Tavily failed", e); return []; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const body = await req.json();
    const claim = body?.claim;
    const clarification = typeof body?.clarification === "string" ? body.clarification.slice(0, 1000) : "";
    const channel = typeof body?.channel === "string" ? body.channel.slice(0, 24) : "web";
    if (!claim || typeof claim !== "string" || claim.length < 5 || claim.length > 5000) {
      return new Response(JSON.stringify({ error: "Invalid claim" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const claimHash = await hashClaim(claim + (clarification ? ` || ${clarification}` : ""));

    // === 1) CACHE (30 min) ===
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const cutoff = new Date(Date.now() - CACHE_TTL_MINUTES * 60 * 1000).toISOString();
        const cacheRes = await sbFetch(`fact_check_cache?claim_hash=eq.${claimHash}&created_at=gte.${cutoff}&select=response&limit=1`);
        if (cacheRes.ok) {
          const rows = await cacheRes.json();
          if (rows?.[0]?.response) {
            return new Response(JSON.stringify({ ...rows[0].response, _cached: true }), {
              status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
      } catch (e) { console.error("Cache lookup failed:", e); }
    }

    // === 2) DUPLICATE REUSE ===
    if (!clarification) {
      const existing = await findExistingFactCheck(claim);
      if (existing) {
        const reused = {
          verdict: existing.verdict,
          confidence: existing.confidence ?? 60,
          title: existing.title,
          summary: existing.summary ?? "",
          why: existing.summary ?? "",
          claim_normalized: existing.claim ?? claim,
          context: null,
          sources: Array.isArray(existing.sources) ? existing.sources.slice(0, 3) : [],
          human_verified: Boolean(existing.author_id),
          requires_human_review: false,
          reused: true,
          slug: existing.slug ?? null,
          reasoning: "",
        };
        return new Response(JSON.stringify(reused), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // === 3) EVIDENCE SEARCH ===
    const results = await tavily(claim, 6);
    results.sort((a, b) => a.tier - b.tier || (b.score ?? 0) - (a.score ?? 0));
    const webSources = results.map((r) => ({ title: r.title, url: r.url }));
    const webContext = results.length
      ? results.map((r, i) =>
          `[Source ${i + 1}] (tier ${r.tier}) ${r.title}\nURL: ${r.url}\nPublished: ${r.published_date ?? "unknown"}\n${r.content}`
        ).join("\n\n")
      : "";

    const today = new Date();
    const todayISO = today.toISOString().slice(0, 10);
    const yesterdayISO = new Date(today.getTime() - 86400000).toISOString().slice(0, 10);

    const systemPrompt = `You are FactCheckBD, an evidence-based fact-checking engine for Bangladesh. Today is ${todayISO} (Asia/Dhaka). "আজ"/today = ${todayISO}; "গতকাল"/yesterday = ${yesterdayISO}.

WORKFLOW (follow strictly):
1. CLAIM EXTRACTION — extract the exact checkable factual claim from the user's message. Normalize it into one clear sentence in the user's language (Bangla, English or mixed).
2. MULTI-CLAIM — if the message contains several distinct factual claims, verify the primary one and list the others in extra_claims with their own verdicts.
3. CLASSIFICATION — if the message is opinion, satire, prediction, a question, a joke or otherwise not a checkable factual claim, return verdict "not_a_claim".
4. EVIDENCE — use ONLY the supplied web evidence plus solid background knowledge. Source tiers: 1 = official/government/primary, 2 = academic, 3 = reputable journalism / fact-check orgs, 4 = other, 5 = social media. Prefer lower tiers. Social-media virality is NEVER evidence. Do not rely on a snippet alone if it does not actually support the claim.
5. CROSS-CHECK — a strong verdict needs at least two independent credible sources (tier 1-3). With only one source, or conflicting sources, lower the confidence and prefer "unverified" or explain the conflict.
6. DATE & CONTEXT — verify the event date and location match the claim. An old event recirculated as current is "misleading", never "true". Always state the real date in the context field when it differs.
7. VERDICT — one of: "true", "false", "misleading", "partially_true", "unverified", "not_a_claim". If evidence is weak, contradictory or missing, use "unverified" — never guess.
8. ATTRIBUTED QUOTES/STATEMENTS — if the claim attributes a statement to a person or institution and no supplied source contains that statement, the verdict is "unverified" (absence of evidence is not proof of falsity), unless a credible source explicitly denies it.
9. DATES — never invent a date. Use only the dates given above or dates that appear in the supplied evidence, quoted exactly.
10. NEVER fabricate sources, URLs, quotes, statistics or dates. Only use URLs that appear in the supplied evidence.

CLARIFICATION:
- If the claim is too vague to verify (missing date, place, or which event/person), return {"needs_clarification": true, "question": "one short Bangla question", "options": ["opt1","opt2","opt3"]}. Ask at most once; if a clarification answer is supplied you MUST return a verdict.

OUTPUT — valid JSON only:
{
  "verdict": "true|false|misleading|partially_true|unverified|not_a_claim",
  "confidence": 0-100,
  "claim_normalized": "the extracted claim, one sentence, Bangla-first",
  "title": "short Bangla verdict headline (max 12 words)",
  "summary": "one short Bangla sentence (max 25 words)",
  "why": "2-4 concise Bangla sentences explaining the evidence and why this verdict",
  "context": "important date/location context in Bangla, or empty string",
  "what_claim_says": "1-2 plain Bangla sentences restating exactly what is being asserted",
  "what_we_found": "2-4 Bangla sentences describing what the available evidence actually shows",
  "evidence_reasoning": "2-5 Bangla sentences naming the concrete evidence used (laws, official records, statistics, statements, publication dates, institutions) — only what appears in the supplied evidence, never invented. No internal AI reasoning.",
  "why_this_verdict": "2-3 Bangla sentences explicitly connecting the evidence to the verdict, not just repeating the label",
  "important_context": "Bangla sentences on missing/limiting context (outdated info, changed policy, conflicting evidence, incomplete records), or empty string if nothing genuine to add",
  "sources": [{"title":"...","url":"..."}],
  "extra_claims": [{"claim":"...","verdict":"..."}],
  "reasoning": ""
}
Rules: Bangla-first, professional, concise, evidence-first. No emojis. At most 3 sources, strongest first, taken only from the supplied evidence. Leave reasoning empty. Confidence above 80 only with multiple tier 1-3 sources that directly confirm the claim.
EDITORIAL DEPTH: the structured fields together should read like a professional human fact-check — roughly 80-150 Bangla words for a simple claim, 120-250 for a normal claim, 250-400 only for genuinely complex claims. Never pad to reach length. Never invent evidence, statistics, laws, dates, institutions or sources. When evidence is limited, say so plainly (e.g. "উপলভ্য উৎসগুলোতে এই দাবির পক্ষে নির্ভরযোগ্য প্রমাণ পাওয়া যায়নি।"). Short paragraphs, ordinary-reader Bangla, no sensational language, no AI-style filler.`;

    const clarLine = clarification
      ? `\n\nUser's clarification answer: ${clarification}\n(Clarification already given — you MUST return a verdict now, do NOT ask again.)`
      : "";
    const userContent = (webContext
      ? `User message to fact-check: ${claim}\n\n=== Web evidence (sorted by source tier) ===\n${webContext}`
      : `User message to fact-check: ${claim}\n\n(No web search results available — do not guess; use "unverified" unless the claim is settled common knowledge.)`) + clarLine;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (aiRes.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (aiRes.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits in workspace settings." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!aiRes.ok) throw new Error(`AI gateway error [${aiRes.status}]: ${await aiRes.text()}`);

    const data = await aiRes.json();
    const content = data.choices?.[0]?.message?.content;
    let parsed: any;
    try { parsed = JSON.parse(content); }
    catch { parsed = { verdict: "unverified", confidence: 0, title: "AI response could not be parsed", summary: "", why: "", sources: [] }; }

    if (parsed?.needs_clarification && !clarification) {
      return new Response(JSON.stringify({
        needs_clarification: true,
        question: parsed.question ?? "আপনার দাবিটি আরেকটু স্পষ্ট করুন — কোন তারিখ ও স্থানের কথা বলছেন?",
        options: Array.isArray(parsed.options) ? parsed.options.slice(0, 4) : [],
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    delete parsed.needs_clarification; delete parsed.question; delete parsed.options;

    // === 4) SOURCE HYGIENE — never let the model invent URLs ===
    const allowed = new Set(results.map((r) => r.url));
    let sources = (Array.isArray(parsed.sources) ? parsed.sources : [])
      .filter((s: any) => s?.url && (allowed.size === 0 || allowed.has(s.url)));
    if (sources.length === 0) sources = webSources;
    sources = sources
      .sort((a: any, b: any) => sourceTier(a.url) - sourceTier(b.url))
      .slice(0, 3);
    parsed.sources = sources;

    const validVerdict = ["true", "false", "misleading", "partially_true", "unverified", "not_a_claim"];
    if (!validVerdict.includes(parsed.verdict)) parsed.verdict = "unverified";
    parsed.claim_normalized = String(parsed.claim_normalized ?? claim).slice(0, 500);
    parsed.why = String(parsed.why ?? parsed.summary ?? "").slice(0, 800);
    parsed.context = String(parsed.context ?? "").slice(0, 400) || null;
    const section = (v: unknown, max: number) => {
      const s = String(v ?? "").trim();
      return s ? s.slice(0, max) : null;
    };
    parsed.what_claim_says = section(parsed.what_claim_says, 600);
    parsed.what_we_found = section(parsed.what_we_found, 1200);
    parsed.evidence_reasoning = section(parsed.evidence_reasoning, 2000);
    parsed.why_this_verdict = section(parsed.why_this_verdict, 1200);
    parsed.important_context = section(parsed.important_context ?? parsed.context, 1200);
    parsed.reasoning = "";

    // === 5) CROSS-CHECK / ANTI-HALLUCINATION GATE ===
    const credible = sources.filter((s: any) => sourceTier(s.url) <= 3).length;
    let conf = Number(parsed.confidence);
    if (!Number.isFinite(conf)) conf = 0;
    if (parsed.verdict !== "not_a_claim") {
      if (credible === 0) {
        if (parsed.verdict !== "unverified") {
          parsed.verdict = "unverified";
          parsed.why = parsed.why || "";
          parsed.why = "এই দাবির পক্ষে পর্যাপ্ত নির্ভরযোগ্য প্রমাণ পাওয়া যায়নি। তাই এটিকে নিশ্চিতভাবে সত্য বা মিথ্যা বলা যাচ্ছে না।";
          parsed.what_we_found =
            "উপলভ্য উৎসগুলোতে এই দাবির পক্ষে বা বিপক্ষে নির্ভরযোগ্য প্রমাণ পাওয়া যায়নি।";
          parsed.evidence_reasoning = null;
          parsed.why_this_verdict =
            "যাচাইযোগ্য নির্ভরযোগ্য উৎস না পাওয়ায় দাবিটিকে সত্য বা মিথ্যা কোনোটিই বলা যাচ্ছে না; তাই রায় ‘যাচাই করা যায়নি’।";
          parsed.important_context =
            "নতুন নির্ভরযোগ্য প্রমাণ পাওয়া গেলে এই রায় হালনাগাদ করা হবে।";
        }
        conf = Math.min(conf, 35);
      } else if (credible === 1) {
        conf = Math.min(conf, 70);
      }
      conf = Math.min(conf, 95);
    }
    parsed.confidence = Math.max(0, Math.round(conf));

    // === 6) HUMAN REVIEW GATE ===
    parsed.requires_human_review =
      parsed.verdict !== "not_a_claim" && parsed.confidence < AUTO_PUBLISH_MIN_CONFIDENCE;
    parsed.human_verified = false; // only an editor action can set this
    parsed.channel = channel;

    // === 7) CACHE + PUBLISH ===
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      try {
        await sbFetch("fact_check_cache", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({ claim_hash: claimHash, claim, response: parsed }),
        });
      } catch (e) { console.error("Cache write failed:", e); }

      if (DB_VERDICTS.includes(parsed.verdict) && parsed.title) {
        try {
          const dupRes = await sbFetch(`fact_checks?claim=eq.${encodeURIComponent(claim)}&select=id&limit=1`);
          const dupRows = dupRes.ok ? await dupRes.json() : [];
          if (dupRows.length === 0) {
            const insertRes = await sbFetch("fact_checks", {
              method: "POST",
              headers: { Prefer: "return=minimal" },
              body: JSON.stringify({
                title: parsed.title,
                claim,
                verdict: parsed.verdict,
                summary: parsed.summary ?? parsed.why ?? "",
                author_name: "FactCheckBD AI",
                seo_title: String(parsed.title).slice(0, 70),
                meta_description: String(parsed.summary ?? parsed.why ?? "").slice(0, 160),
                what_claim_says: parsed.what_claim_says,
                what_we_found: parsed.what_we_found,
                evidence_reasoning: parsed.evidence_reasoning,
                why_this_verdict: parsed.why_this_verdict,
                important_context: parsed.important_context,
                sources: parsed.sources ?? [],
                confidence: parsed.confidence ?? 0,
                language: "bn",
                // Publish automatically at >= 55% confidence, but only with at
                // least one credible (tier 1-3) source. Everything else waits
                // in the admin queue.
                published: (parsed.confidence ?? 0) >= AUTO_PUBLISH_MIN_CONFIDENCE && credible >= 1,
              }),
            });
            if (!insertRes.ok) console.error("Auto-publish failed:", insertRes.status, await insertRes.text());
          }
        } catch (e) { console.error("Auto-publish error:", e); }
      }
    }

    return new Response(JSON.stringify(parsed), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("fact-check-ai error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
