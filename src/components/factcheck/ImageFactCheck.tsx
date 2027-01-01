import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  ImageIcon, Upload, X, RefreshCw, Loader2, ShieldAlert, FileImage, ScanText,
  Link2, CheckCircle2, AlertTriangle, Library, Clock,
} from "lucide-react";
import { validateImageDeeply, DetectionError, formatBytes } from "@/lib/analyzeImage";
import { runImageFactCheck, type AnalyzeOutcome } from "@/lib/imageFactCheck";
import { verdictMeta, type VerdictKey } from "@/lib/verdict";

const STAGES = [
  "Validating image…",
  "Reading metadata…",
  "Storing evidence securely…",
  "OCR, visual analysis & claim extraction…",
  "Searching the FactCheckBD archive and web evidence…",
];

const ImageFactCheck = () => {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [context, setContext] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<AnalyzeOutcome | null>(null);
  const [duplicate, setDuplicate] = useState<AnalyzeOutcome["existing_case"] | null>(null);

  const pick = useCallback(async (f: File | undefined | null) => {
    if (!f) return;
    try {
      await validateImageDeeply(f);
    } catch (e) {
      toast.error(e instanceof DetectionError ? e.message : "This file could not be processed as a valid image.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setOut(null); setError(null); setDuplicate(null);
  }, [preview]);

  // Paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      const f = item?.getAsFile();
      if (f) void pick(f);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pick]);

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null); setPreview(null); setOut(null); setError(null); setDuplicate(null); setContext("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const analyze = async () => {
    if (!file || busy) return;
    if (!user) { toast.error("Please sign in to fact-check an image."); return; }
    setBusy(true); setError(null); setOut(null); setDuplicate(null); setStage(0);
    try {
      const res = await runImageFactCheck(file, context, setStage);
      if ((res as AnalyzeOutcome).duplicate) {
        setDuplicate(res.existing_case ?? null);
      } else {
        setOut(res);
      }
    } catch (e) {
      setError(e instanceof DetectionError ? e.message : "We couldn't complete the image fact-check. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const c = out?.case;
  const vmeta = c?.ai_verdict ? verdictMeta[c.ai_verdict as VerdictKey] : null;
  const analysis = c?.image_analysis ?? {};
  const srcAnalysis = c?.source_analysis ?? {};

  return (
    <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
      <CardContent className="p-6 md:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground mb-4">
          <ImageIcon className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Unified image analysis</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          One scan covers everything: authenticity &amp; AI-generation signals, manipulation and metadata checks,
          OCR (বাংলা/English), claim extraction, archive matches and web evidence — then a draft goes to FactCheckBD editors.
        </p>

        {!file ? (
          <label
            htmlFor="image-fc-file"
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); void pick(e.dataTransfer.files?.[0]); }}
            className={`mt-5 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 cursor-pointer transition-colors ${
              dragging ? "border-primary bg-primary/5" : "border-border bg-secondary/40 hover:border-primary"
            }`}
          >
            <Upload className="h-7 w-7 text-muted-foreground" aria-hidden />
            <div className="text-sm font-medium text-foreground">Drop, paste or click to upload an image</div>
            <div className="text-xs text-muted-foreground">JPG · JPEG · PNG · WEBP — max 8MB</div>
            <input
              id="image-fc-file" ref={inputRef} type="file" className="sr-only"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </label>
        ) : (
          <div className="mt-5 rounded-xl border border-border bg-secondary/30 p-3">
            <div className="overflow-hidden rounded-lg bg-background">
              {preview && <img src={preview} alt={`Preview of ${file.name}`} className="mx-auto max-h-72 w-auto object-contain" loading="lazy" />}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <FileImage className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate font-medium text-foreground">{file.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(file.size)}</span>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => inputRef.current?.click()} disabled={busy}>
                  <RefreshCw className="h-3.5 w-3.5" /> Replace
                </Button>
                <Button size="sm" variant="ghost" className="gap-1.5" onClick={reset} disabled={busy}>
                  <X className="h-3.5 w-3.5" /> Remove
                </Button>
              </div>
            </div>
            <input
              id="image-fc-file" ref={inputRef} type="file" className="sr-only"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="image-fc-context" className="text-sm font-semibold text-foreground">
            Optional context
          </label>
          <Textarea
            id="image-fc-context"
            className="mt-2 min-h-[80px]"
            placeholder="What do you want to verify? e.g. এই ছবিটি কি গতকালের ঢাকার বন্যার?"
            value={context}
            maxLength={2000}
            onChange={(e) => setContext(e.target.value)}
          />
        </div>

        <Button size="lg" className="mt-4 w-full gap-2" onClick={analyze} disabled={!file || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
          {busy ? "Fact-checking image…" : "Analyze Image"}
        </Button>

        {!user && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            <Link to="/auth" className="font-semibold text-primary underline">Sign in</Link> to submit an image fact-check.
          </p>
        )}

        <div role="status" aria-live="polite" className="sr-only">{busy ? STAGES[stage] : error ?? ""}</div>

        {busy && (
          <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" /> {STAGES[stage]}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }} />
            </div>
          </div>
        )}

        {error && !busy && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div>
              <div className="text-sm font-semibold text-foreground">No verdict was generated</div>
              <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            </div>
          </div>
        )}

        {duplicate && !busy && (
          <div className="mt-4 rounded-xl border border-border bg-secondary/40 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Library className="h-4 w-4 text-primary" /> This image was already submitted
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Case {duplicate.case_id} — status: {duplicate.status}
              {duplicate.draft_title ? ` · ${duplicate.draft_title}` : ""}
            </p>
          </div>
        )}

        {c && !busy && (
          <div className="mt-6 space-y-5">
            <Separator />

            <div className="rounded-xl border border-border bg-secondary/30 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">AI recommended verdict</h3>
                <Badge variant="outline">{c.confidence}% confidence</Badge>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {vmeta && (
                  <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-sm font-bold ${vmeta.chip}`}>
                    {vmeta.label}
                  </span>
                )}
                {out?.insufficient_evidence && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                    <AlertTriangle className="h-3.5 w-3.5" /> Insufficient evidence — sent to human review
                  </span>
                )}
              </div>
              {c.reasoning_summary && <p className="mt-3 text-sm text-muted-foreground">{c.reasoning_summary}</p>}
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" /> Case {c.case_id} — awaiting a FactCheckBD editor. Nothing is published automatically.
              </p>
            </div>

            {(srcAnalysis.image_investigation || typeof analysis.ai_generation_probability === "number") && (
              <div className="rounded-xl border border-border p-5">
                <div className="text-sm font-bold text-foreground">Forensic signals</div>
                {srcAnalysis.image_investigation && (
                  <p className="mt-2 text-sm text-muted-foreground">{srcAnalysis.image_investigation}</p>
                )}
                {typeof analysis.ai_generation_probability === "number" && (
                  <div className="mt-3 space-y-2.5">
                    {[
                      { label: "AI-generation likelihood", v: analysis.ai_generation_probability as number },
                      { label: "Manipulation / editing likelihood", v: (analysis.manipulation_probability ?? 0) as number },
                      { label: "Authenticity signal", v: Math.max(0, 100 - Math.max(analysis.ai_generation_probability as number, (analysis.manipulation_probability ?? 0) as number)) },
                    ].map((m) => (
                      <div key={m.label}>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{m.label}</span>
                          <span className="font-semibold text-foreground">{Math.round(m.v)}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-border">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, m.v))}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-muted-foreground">
                  Probabilistic estimates, not definitive findings. An editor makes the final call.
                </p>
              </div>
            )}

            <Accordion type="multiple" className="space-y-3">
              <AccordionItem value="ocr" className="rounded-xl border border-border px-5">
                <AccordionTrigger className="text-sm font-bold hover:no-underline">
                  Extracted text (OCR) &amp; claim
                </AccordionTrigger>
                <AccordionContent className="space-y-3 text-sm">
                  <div>
                    <div className="text-xs font-semibold uppercase text-muted-foreground">OCR text ({c.ocr_language ?? "n/a"})</div>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{c.ocr_text || "No readable text detected."}</p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase text-muted-foreground">Extracted claim ({c.claim_type})</div>
                    <p className="mt-1 text-foreground">{c.extracted_claim || "—"}</p>
                  </div>
                  {analysis.visual_description && (
                    <div>
                      <div className="text-xs font-semibold uppercase text-muted-foreground">What the image shows</div>
                      <p className="mt-1 text-muted-foreground">{analysis.visual_description}</p>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>

              {(out?.matches?.length ?? 0) > 0 && (
                <AccordionItem value="matches" className="rounded-xl border border-border px-5">
                  <AccordionTrigger className="text-sm font-bold hover:no-underline">
                    Existing fact-checks found ({out!.matches.length})
                  </AccordionTrigger>
                  <AccordionContent className="space-y-3">
                    {out!.matches.map((m) => (
                      <Link key={m.id} to={`/fact/${m.slug || m.id}`} className="block rounded-lg border border-border p-3 hover:border-primary">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">{m.title}</span>
                          <Badge variant="outline" className="shrink-0">{m.similarity}% similar</Badge>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          Verdict: {verdictMeta[m.verdict as VerdictKey]?.label ?? m.verdict}
                        </div>
                      </Link>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              )}

              <AccordionItem value="evidence" className="rounded-xl border border-border px-5">
                <AccordionTrigger className="text-sm font-bold hover:no-underline">
                  Evidence ({out?.evidence?.length ?? 0})
                </AccordionTrigger>
                <AccordionContent className="space-y-3">
                  {(out?.evidence ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No reliable sources were found for this claim.</p>
                  ) : (
                    out!.evidence.map((e, i) => (
                      <a key={i} href={e.source_url} target="_blank" rel="noopener noreferrer"
                         className="block rounded-lg border border-border p-3 hover:border-primary">
                        <div className="flex items-start gap-2">
                          {e.contradicts_claim
                            ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                            : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-foreground">{e.source_title ?? e.source_url}</div>
                            <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                              <Link2 className="h-3 w-3 shrink-0" /> {e.source_url}
                            </div>
                            {e.summary && <p className="mt-1 text-xs text-muted-foreground">{e.summary}</p>}
                          </div>
                        </div>
                      </a>
                    ))
                  )}
                </AccordionContent>
              </AccordionItem>

              {c.draft_body && (
                <AccordionItem value="draft" className="rounded-xl border border-border px-5">
                  <AccordionTrigger className="text-sm font-bold hover:no-underline">AI-generated draft</AccordionTrigger>
                  <AccordionContent>
                    <div className="text-sm font-bold text-foreground">{c.draft_title}</div>
                    <p className="mt-1 text-sm text-muted-foreground">{c.draft_summary}</p>
                    <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-muted-foreground">{c.draft_body}</pre>
                    <p className="mt-3 text-xs text-muted-foreground">
                      This draft is a recommendation only. A FactCheckBD editor reviews and decides before anything is published.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              )}
            </Accordion>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ImageFactCheck;