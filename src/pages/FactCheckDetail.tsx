import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import { verdictMeta, VerdictKey } from "@/lib/verdict";
import { Loader2, ArrowLeft, Calendar, Tag, Languages, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import RequestRecheckDialog from "@/components/factcheck/RequestRecheckDialog";
import ShareBar from "@/components/factcheck/ShareBar";


interface FactCheck {
  id: string;
  slug: string;
  title: string;
  claim: string;
  summary: string | null;
  verdict: VerdictKey;
  confidence: number;
  category: string | null;
  language: string;
  image_url: string | null;
  sources: any;
  created_at: string;
  updated_at: string;
  what_claim_says?: string | null;
  what_we_found?: string | null;
  evidence_reasoning?: string | null;
  why_this_verdict?: string | null;
  important_context?: string | null;
}

// Google ClaimReview uses a 1-5 scale (1 = false, 5 = true).
const ratingForVerdict: Record<string, number | null> = {
  true: 5,
  partially_true: 3,
  misleading: 2,
  false: 1,
  unverified: null,
};

const setMeta = (selector: string, create: () => HTMLElement, value: string) => {
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
};

const FactCheckDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [fact, setFact] = useState<FactCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const { data, error } = await retryQuery(() =>
      isUuid
        ? supabase.from("fact_checks").select("*").eq("id", id).maybeSingle()
        : supabase.from("fact_checks").select("*").eq("slug", id).maybeSingle(),
    );
    if (error) console.error(error);
    setNotFound(!data);
    setFact((data as FactCheck) ?? null);
    setLoading(false);
  }, [id]);

  // Live: edits, featured-image and gallery/media changes appear immediately.
  useRealtimeSync({
    channel: `fact-detail-${id ?? "none"}`,
    tables: ["fact_checks", "media"],
    onChange: load,
  });

  // SEO + ClaimReview structured data (mirrors exactly what is visible on the page).
  useEffect(() => {
    if (!fact) return;
    const meta = verdictMeta[fact.verdict] ?? verdictMeta.unverified;
    const canonical = `https://factcheckbd.org/fact/${fact.slug || fact.id}`;
    const sections = [
      fact.what_claim_says,
      fact.what_we_found,
      fact.evidence_reasoning,
      fact.why_this_verdict,
      fact.important_context,
    ].filter(Boolean) as string[];
    const reviewBody = (sections.length ? sections.join("\n\n") : fact.summary || "").slice(0, 1500);
    const description = `দাবি: ${fact.claim} — FactCheckBD রায়: ${meta.label}. ${(fact.summary || "").trim()}`
      .replace(/\s+/g, " ")
      .slice(0, 158);

    document.title = `${fact.title} — Fact Check | FactCheckBD`;
    (setMeta('meta[name="description"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("name", "description");
      return m;
    }, description) as HTMLMetaElement).content = description;
    (setMeta('link[rel="canonical"]', () => {
      const l = document.createElement("link");
      l.setAttribute("rel", "canonical");
      return l;
    }, canonical) as HTMLLinkElement).href = canonical;
    (setMeta('meta[property="og:title"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("property", "og:title");
      return m;
    }, "") as HTMLMetaElement).content = `${fact.title} — Fact Check | FactCheckBD`;
    (setMeta('meta[property="og:description"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("property", "og:description");
      return m;
    }, "") as HTMLMetaElement).content = description;
    (setMeta('meta[property="og:url"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("property", "og:url");
      return m;
    }, "") as HTMLMetaElement).content = canonical;

    const rating = ratingForVerdict[fact.verdict] ?? null;
    const jsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "ClaimReview",
      url: canonical,
      claimReviewed: fact.claim,
      reviewRating: {
        "@type": "Rating",
        ...(rating !== null ? { ratingValue: rating, bestRating: 5, worstRating: 1 } : {}),
        alternateName: meta.label,
      },
      itemReviewed: { "@type": "Claim", name: fact.claim },
      author: {
        "@type": "Organization",
        name: "FactCheckBD",
        url: "https://factcheckbd.org/",
        parentOrganization: { "@type": "Organization", name: "Atlas AI Institute" },
      },
      datePublished: fact.created_at,
      dateModified: fact.updated_at,
      ...(reviewBody ? { reviewBody } : {}),
      ...(fact.category ? { about: fact.category } : {}),
    };

    let script = document.getElementById("claimreview-jsonld") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "claimreview-jsonld";
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);

    return () => {
      document.getElementById("claimreview-jsonld")?.remove();
    };
  }, [fact]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (notFound || !fact) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container py-20 text-center">
          <h1 className="text-2xl font-bold text-foreground">Fact-check not found</h1>
          <p className="mt-2 text-muted-foreground">It may have been removed or unpublished.</p>
          <Button asChild className="mt-6">
            <Link to="/all-facts">Back to all fact-checks</Link>
          </Button>
        </div>
      </div>
    );
  }

  const meta = verdictMeta[fact.verdict] ?? verdictMeta.unverified;
  const Icon = meta.icon;
  const sources = Array.isArray(fact.sources) ? fact.sources : [];

  // Structured editorial explanation. Legacy records fall back to the existing summary.
  const hasStructured = Boolean(
    fact.what_claim_says ||
      fact.what_we_found ||
      fact.evidence_reasoning ||
      fact.why_this_verdict ||
      fact.important_context,
  );
  const explanationSections: { heading: string; body: string }[] = hasStructured
    ? [
        { heading: "দাবিটি কী?", body: fact.what_claim_says ?? fact.claim },
        { heading: "আমরা যা পেয়েছি", body: fact.what_we_found ?? fact.summary ?? "" },
        { heading: "প্রমাণ ও বিশ্লেষণ", body: fact.evidence_reasoning ?? "" },
        { heading: "রায়ের কারণ", body: fact.why_this_verdict ?? "" },
        { heading: "প্রাসঙ্গিক তথ্য", body: fact.important_context ?? "" },
      ].filter((s) => s.body.trim().length > 0)
    : [
        { heading: "দাবিটি কী?", body: fact.claim },
        ...(fact.summary?.trim()
          ? [{ heading: "আমরা যা পেয়েছি", body: fact.summary.trim() }]
          : []),
        {
          heading: "রায়ের কারণ",
          body: fact.summary?.trim()
            ? `উপলভ্য প্রমাণের ভিত্তিতে FactCheckBD এই দাবির রায় দিয়েছে: ${meta.label} (কনফিডেন্স ${fact.confidence}%)। বিস্তারিত উৎস নিচে দেওয়া হলো।`
            : `এই দাবির বিষয়ে উপলভ্য প্রমাণ সীমিত। FactCheckBD-এর রায়: ${meta.label} (কনফিডেন্স ${fact.confidence}%)।`,
        },
      ];

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main className="container max-w-3xl py-8 md:py-12">
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
          <Link to="/all-facts">
            <ArrowLeft className="h-4 w-4 mr-1" /> All fact-checks
          </Link>
        </Button>

        <article className={`${meta.bg} rounded-2xl border-2 p-6 md:p-8 shadow-[var(--shadow-card)]`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`${meta.chip} inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide`}>
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" />
              Confidence {fact.confidence}%
            </span>
          </div>

          <h1 className="mt-4 text-2xl md:text-4xl font-bold tracking-tight text-foreground leading-tight">
            {fact.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(fact.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
            {fact.category && (
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3.5 w-3.5" />
                {fact.category}
              </span>
            )}
            <span className="inline-flex items-center gap-1 uppercase">
              <Languages className="h-3.5 w-3.5" />
              {fact.language}
            </span>
          </div>

          {fact.image_url && (
            <img
              src={fact.image_url}
              alt={fact.title}
              loading="lazy"
              className="mt-6 w-full rounded-xl border border-border/60 object-cover max-h-[420px]"
            />
          )}
        </article>

        <section className="mt-8 space-y-6">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              The Claim
            </h2>
            <p className="mt-2 text-base md:text-lg text-foreground leading-relaxed">
              {fact.claim}
            </p>
          </div>

          {explanationSections.length > 0 && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Verdict Explanation
              </h2>
              <div className="mt-3 space-y-5">
                {explanationSections.map((s) => (
                  <section key={s.heading}>
                    <h3 className="text-base font-bold text-foreground">{s.heading}</h3>
                    <div className="mt-1.5 space-y-3 text-base text-foreground/90 leading-relaxed">
                      {s.body
                        .split(/\n{2,}|\n/)
                        .map((p) => p.trim())
                        .filter(Boolean)
                        .map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          )}

          {sources.length > 0 && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Sources
              </h2>
              <ul className="mt-2 space-y-2">
                {sources.map((s: any, idx: number) => {
                  const url = typeof s === "string" ? s : s?.url;
                  const title = typeof s === "string" ? s : s?.title || s?.url;
                  if (!url) return null;
                  return (
                    <li key={idx}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        {title}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        <ShareBar title={fact.title} className="mt-8 border-t border-border/70 pt-6" />

        <section className="mt-8 rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Editorial review
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <span className="font-semibold text-foreground">AI-assisted analysis:</span> evidence
              discovery, source retrieval and drafting are supported by AI.
            </li>
            <li>
              <span className="font-semibold text-foreground">Human editorial verification:</span>{" "}
              sources and reasoning are checked against our published methodology.
            </li>
            <li>
              <span className="font-semibold text-foreground">Final editorial decision:</span> the
              verdict is issued by the FactCheckBD editorial team, not by the model.
            </li>
          </ul>
        </section>

        <section className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            এই রায়ে দ্বিমত?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            নতুন তথ্য বা প্রমাণ থাকলে আমাদের কাছে পুনরায় যাচাইয়ের অনুরোধ পাঠান।
          </p>
          <div className="mt-3">
            <RequestRecheckDialog factCheckId={fact.id} title={fact.title} />
          </div>
        </section>

      </main>
      <MobileBottomNav />
    </div>
  );
};

export default FactCheckDetail;