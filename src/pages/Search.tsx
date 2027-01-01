import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { aiVerdictMeta, verdictMeta, VerdictKey } from "@/lib/verdict";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Search as SearchIcon, Sparkles, Send, Link2, Loader2, Library, ShieldCheck, Newspaper } from "lucide-react";
import { searchFactChecks, type FactCheckRow } from "@/lib/searchFactChecks";

const claimSchema = z.string().trim().min(5, "Claim too short").max(5000);
const emailSchema = z.string().trim().email().max(255).optional().or(z.literal(""));
const urlSchema = z.string().trim().url().max(2000).optional().or(z.literal(""));

interface AiResult {
  verdict: VerdictKey;
  confidence: number;
  title: string;
  summary: string;
  reasoning?: string;
  sources?: { title: string; url: string }[];
}

interface Clarification {
  question: string;
  options: string[];
}

const Search = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const initialQ = params.get("q") ?? "";
  const [tab, setTab] = useState(initialQ ? "archive" : "ai");

  // Archive search (shared logic with the homepage bar and /all-facts)
  const [q, setQ] = useState(initialQ);
  const [debouncedQ, setDebouncedQ] = useState(initialQ);
  const [rows, setRows] = useState<FactCheckRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  // AI state
  const [aiClaim, setAiClaim] = useState(initialQ);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState<AiResult | null>(null);
  const [clarify, setClarify] = useState<Clarification | null>(null);
  const [clarifyText, setClarifyText] = useState("");

  // Manual state
  const [mClaim, setMClaim] = useState("");
  const [mUrl, setMUrl] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mBusy, setMBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const runArchiveSearch = useCallback(async (term: string) => {
    if (!term.trim()) { setRows([]); setSearched(false); setSearchError(null); return; }
    setSearching(true); setSearchError(null);
    const { rows: data, error } = await searchFactChecks({ q: term, pageSize: 20 });
    setRows(data);
    setSearchError(error);
    setSearched(true);
    setSearching(false);
  }, []);

  useEffect(() => {
    void runArchiveSearch(debouncedQ);
    setParams(debouncedQ.trim() ? { q: debouncedQ.trim() } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const runAi = async (clarification?: string) => {
    try {
      claimSchema.parse(aiClaim);
    } catch (e: any) {
      toast.error(e.errors?.[0]?.message ?? "Invalid claim");
      return;
    }
    setAiBusy(true);
    setAiResult(null);
    setClarify(null);
    try {
      const { data, error } = await supabase.functions.invoke("fact-check-ai", {
        body: { claim: aiClaim, clarification: clarification ?? "" },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.needs_clarification) {
        setClarify({ question: data.question, options: data.options ?? [] });
        setClarifyText("");
        return;
      }
      setAiResult(data as AiResult);
      // also log it as a submission for record
      await supabase.from("claim_submissions").insert({
        claim: clarification ? `${aiClaim} — ${clarification}` : aiClaim,
        type: "search", user_id: user?.id ?? null, ai_response: data,
      });
    } catch (e: any) {
      toast.error(e.message ?? "AI check failed");
    } finally { setAiBusy(false); }
  };

  const submitManual = async () => {
    try {
      claimSchema.parse(mClaim);
      emailSchema.parse(mEmail);
      urlSchema.parse(mUrl);
    } catch (e: any) {
      toast.error(e.errors?.[0]?.message ?? "Invalid input");
      return;
    }
    setMBusy(true);
    try {
      const { error } = await supabase.from("claim_submissions").insert({
        claim: mClaim,
        source_url: mUrl || null,
        contact_email: mEmail || null,
        type: "search",
        user_id: user?.id ?? null,
      });
      if (error) throw error;
      toast.success("Submitted! Our editors will review your claim.");
      setMClaim(""); setMUrl(""); setMEmail("");
    } catch (e: any) {
      toast.error(e.message ?? "Submission failed");
    } finally { setMBusy(false); }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main className="container py-10 md:py-16 max-w-3xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            <SearchIcon className="h-3.5 w-3.5" /> FACT-CHECK
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground">
            Verify a claim
          </h1>
          <p className="mt-3 text-muted-foreground">
            Use AI to check instantly, or submit a claim for human review.
          </p>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="archive" className="gap-1.5 whitespace-nowrap text-xs sm:text-sm">
              <Library className="h-4 w-4" /> <span className="hidden sm:inline">Archive</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-1.5 whitespace-nowrap text-xs sm:text-sm">
              <Sparkles className="h-4 w-4" /> AI Search
            </TabsTrigger>
            <TabsTrigger value="manual" className="gap-1.5 whitespace-nowrap text-xs sm:text-sm">
              <Send className="h-4 w-4" /> Submit
            </TabsTrigger>
          </TabsList>

          <TabsContent value="archive" className="mt-6">
            <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
              <CardContent className="p-6 md:p-8">
                <label className="text-sm font-semibold text-foreground" htmlFor="archive-q">
                  Search published fact-checks
                </label>
                <div className="mt-3 flex items-center gap-2 rounded-2xl border border-border bg-card p-2">
                  <SearchIcon className="ml-2 h-5 w-5 shrink-0 text-muted-foreground" />
                  <input
                    id="archive-q"
                    type="text"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && runArchiveSearch(q)}
                    placeholder="Padma Bridge · নির্বাচন ২০২৪ ..."
                    className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <Button className="rounded-xl gap-2 shrink-0" onClick={() => runArchiveSearch(q)} disabled={searching}>
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <SearchIcon className="h-4 w-4" />}
                    <span className="hidden sm:inline">Search</span>
                  </Button>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Human-reviewed, published verdicts only.
                </p>

                <div className="mt-6 space-y-3" aria-live="polite">
                  {searching && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Searching the archive…
                    </div>
                  )}

                  {!searching && searchError && (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-muted-foreground">
                      Search is temporarily unavailable. Please try again in a moment.
                    </div>
                  )}

                  {!searching && !searchError && rows.map((r) => {
                    const meta = verdictMeta[r.verdict] ?? verdictMeta.unverified;
                    return (
                      <Link
                        key={r.id}
                        to={`/fact/${r.slug || r.id}`}
                        className={`lift block rounded-xl border p-4 ${meta.bg}`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`${meta.chip} inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase`}>
                            {meta.label}
                          </span>
                          {r.category && (
                            <span className="text-[11px] font-medium text-muted-foreground">{r.category}</span>
                          )}
                        </div>
                        <h3 className="mt-2 text-base font-bold leading-snug text-foreground">{r.title}</h3>
                        {r.summary && (
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{r.summary}</p>
                        )}
                      </Link>
                    );
                  })}

                  {!searching && !searchError && searched && rows.length === 0 && (
                    <div className="rounded-xl border border-border bg-secondary/30 p-6 text-center">
                      <Newspaper className="mx-auto h-6 w-6 text-muted-foreground" />
                      <div className="mt-2 text-sm font-semibold text-foreground">No fact-checks found</div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Try a different keyword, or run an AI preliminary check on this claim.
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2">
                        {["Padma Bridge", "নির্বাচন ২০২৪", "COVID-19", "ভাইরাল ভিডিও"].map((s) => (
                          <button
                            key={s}
                            onClick={() => setQ(s)}
                            className="rounded-full border border-border bg-card px-3 py-1 text-xs text-foreground hover:border-primary hover:text-primary"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4 gap-2"
                        onClick={() => { setAiClaim(q); setTab("ai"); }}
                      >
                        <Sparkles className="h-4 w-4" /> Run AI analysis
                      </Button>
                    </div>
                  )}

                  {!searching && !searched && !searchError && (
                    <p className="text-sm text-muted-foreground">
                      Type a claim, statement or keyword — Bangla or English.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ai" className="mt-6">
            <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
              <CardContent className="p-6 md:p-8">
                <label className="text-sm font-semibold text-foreground">
                  Enter a claim or paste a link
                </label>
                <div className="mt-3 flex flex-col sm:flex-row items-stretch gap-2 rounded-2xl border border-border bg-card p-2">
                  <div className="flex items-center pl-2 text-muted-foreground">
                    <SearchIcon className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    placeholder="সন্দেহজনক কোনো খবর বা দাবি লিখুন..."
                    value={aiClaim}
                    onChange={(e) => setAiClaim(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && runAi()}
                    className="flex-1 bg-transparent px-2 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <Button size="lg" className="rounded-xl gap-2" onClick={() => runAi()} disabled={aiBusy}>
                    {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Check
                  </Button>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  AI analyzes the claim instantly. Final published verdicts are reviewed by human editors.
                </p>

                {aiBusy && (
                  <div className="mt-6 relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-accent/5 p-6 shadow-[var(--shadow-elevated)]">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent animate-pulse" />
                    <div className="absolute -top-24 -right-24 h-48 w-48 rounded-full bg-primary/20 blur-3xl animate-pulse" />
                    <div className="absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-accent/20 blur-3xl animate-pulse" />
                    <div className="relative flex items-center gap-4">
                      <div className="relative shrink-0">
                        <div className="absolute inset-0 rounded-full bg-primary/30 blur-md animate-pulse" />
                        <div className="relative h-12 w-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
                          <Sparkles className="h-6 w-6 text-primary-foreground animate-pulse" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-foreground bg-gradient-to-r from-foreground via-primary to-foreground bg-[length:200%_100%] bg-clip-text text-transparent animate-[shimmer_2s_linear_infinite]">
                          AI বিশ্লেষণ চলছে...
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          রিয়েল-টাইম ওয়েব সোর্স থেকে তথ্য যাচাই করা হচ্ছে
                        </div>
                        <div className="mt-3 flex gap-1.5">
                          <span className="h-1.5 flex-1 rounded-full bg-primary/20 overflow-hidden">
                            <span className="block h-full w-1/3 bg-gradient-to-r from-primary to-accent animate-[slide_1.5s_ease-in-out_infinite]" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {clarify && !aiBusy && (
                  <div className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="text-[10px] font-bold tracking-wider text-primary mb-2">আরও তথ্য প্রয়োজন</div>
                    <p className="text-sm font-semibold text-foreground">{clarify.question}</p>
                    {clarify.options.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {clarify.options.map((o, i) => (
                          <Button key={i} variant="outline" size="sm" className="rounded-full"
                            onClick={() => runAi(o)}>
                            {o}
                          </Button>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Input placeholder="নিজে উত্তর লিখুন (তারিখ/স্থান)..." value={clarifyText}
                        onChange={(e) => setClarifyText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && clarifyText.trim() && runAi(clarifyText.trim())} />
                      <Button onClick={() => clarifyText.trim() && runAi(clarifyText.trim())} disabled={!clarifyText.trim()}>
                        পাঠান
                      </Button>
                    </div>
                  </div>
                )}

                {aiResult && (() => {
                  const meta = aiVerdictMeta[aiResult.verdict] ?? verdictMeta.unverified;
                  const Icon = meta.icon;
                  return (
                    <div className={`mt-6 rounded-2xl border ${meta.bg} p-6 shadow-[var(--shadow-elevated)] animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                        <Sparkles className="h-3 w-3" /> AI Analysis · Preliminary result
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className={`${meta.chip} inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase`}>
                          <Icon className="h-3.5 w-3.5" /> {meta.label}
                        </span>
                        <span className="text-2xl font-bold text-foreground/80">{aiResult.confidence}%</span>
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-foreground leading-snug">{aiResult.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{aiResult.summary}</p>
                      {aiResult.sources && aiResult.sources.length > 0 && (
                        <div className="mt-5 pt-4 border-t border-border/50">
                          <div className="text-[10px] font-bold tracking-wider text-muted-foreground mb-2">SOURCES</div>
                          <ul className="space-y-1.5">
                            {aiResult.sources.slice(0, 3).map((s, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-xs text-muted-foreground mt-0.5">{i + 1}.</span>
                                <a href={s.url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline line-clamp-1 flex-1">{s.title}</a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="manual" className="mt-6">
            <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
              <CardContent className="p-6 md:p-8 space-y-5">
                <div>
                  <label className="text-sm font-semibold text-foreground">Claim</label>
                  <Textarea
                    placeholder="Describe the claim you want fact-checked..."
                    value={mClaim} onChange={(e) => setMClaim(e.target.value)}
                    className="mt-2 min-h-[120px]"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Link2 className="h-4 w-4" /> Source link (optional)
                  </label>
                  <Input placeholder="https://..." value={mUrl} onChange={(e) => setMUrl(e.target.value)} className="mt-2" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-foreground">Your email (optional)</label>
                  <Input type="email" placeholder="you@example.com" value={mEmail} onChange={(e) => setMEmail(e.target.value)} className="mt-2" />
                </div>
                <Button size="lg" className="w-full gap-2" onClick={submitManual} disabled={mBusy}>
                  {mBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit for review
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Our editors review every submission within 48 hours.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <MobileBottomNav />
    </div>
  );
};

export default Search;