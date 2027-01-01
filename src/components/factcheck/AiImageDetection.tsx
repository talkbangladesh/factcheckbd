import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  ScanSearch, Upload, X, RefreshCw, Loader2, ShieldAlert, Info, Send,
  CheckCircle2, AlertTriangle, Fingerprint, FileImage, Trash2, Layers, Gauge,
} from "lucide-react";
import {
  analyzeImageAuthenticity, validateImageDeeply, formatBytes, verdictLabel,
  submitForHumanVerification, deleteForensicCase, DetectionError, VERIFICATION_GOALS,
  type ForensicResult,
} from "@/lib/analyzeImage";
import { Link } from "react-router-dom";

const severityTone: Record<string, string> = {
  high: "text-destructive",
  medium: "text-orange-500",
  low: "text-muted-foreground",
  none: "text-emerald-600",
};

const confidenceTone: Record<string, string> = {
  high: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
  medium: "bg-orange-500/10 text-orange-600 border-orange-500/30",
  low: "bg-muted text-muted-foreground border-border",
};

const PROGRESS_LABELS = [
  "Validating image…",
  "Analyzing visual signals…",
  "Checking metadata…",
  "Evaluating forensic indicators…",
  "Preparing assessment…",
];

const metadataStatusLabel: Record<string, string> = {
  available: "Metadata available",
  partial: "Metadata partially available",
  unavailable: "Metadata unavailable",
  stripped: "Metadata stripped",
};

const AiImageDetection = () => {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<ForensicResult | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [claim, setClaim] = useState("");
  const [goal, setGoal] = useState<string>(VERIFICATION_GOALS[0].value);
  const [submitting, setSubmitting] = useState(false);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [casePath, setCasePath] = useState<string | null>(null);

  useEffect(() => {
    if (!analyzing) return;
    setStage(0);
    const id = setInterval(() => setStage((s) => Math.min(s + 1, PROGRESS_LABELS.length - 1)), 2200);
    return () => clearInterval(id);
  }, [analyzing]);

  const reset = useCallback(() => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null); setPreview(null); setResult(null);
    setServiceError(null); setCaseId(null); setCasePath(null); setClaim("");
    if (inputRef.current) inputRef.current.value = "";
  }, [preview]);

  const pick = useCallback(async (f: File | undefined | null) => {
    if (!f) return;
    try {
      await validateImageDeeply(f);
    } catch (e) {
      toast.error(e instanceof DetectionError ? e.message : "This file could not be processed as a valid image.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    // A new image always invalidates any previous analysis or case.
    setResult(null); setServiceError(null); setCaseId(null); setCasePath(null);
  }, [preview]);

  const analyze = async () => {
    if (!file || analyzing) return;
    setAnalyzing(true); setServiceError(null); setResult(null); setCaseId(null); setCasePath(null);
    const analyzed = file;
    try {
      const res = await analyzeImageAuthenticity(analyzed);
      // Discard stale results if the user swapped the image mid-flight.
      setFile((current) => {
        if (current === analyzed) setResult(res);
        return current;
      });
    } catch (e) {
      setServiceError(e instanceof DetectionError ? e.message : "Detection service temporarily unavailable. No automated verdict was generated.");
    } finally {
      setAnalyzing(false);
    }
  };

  const submitCase = async () => {
    if (!file || !result || submitting) return;
    if (!user) { toast.error("Please sign in to send this case to our editors."); return; }
    setSubmitting(true);
    try {
      const { caseId: id, path } = await submitForHumanVerification({ file, result, claim, goal, userId: user.id });
      setCaseId(id);
      setCasePath(path);
      toast.success(`Case ${id} sent to FactCheckBD editors`);
    } catch (e) {
      toast.error(e instanceof DetectionError ? e.message : "Could not submit the case.");
    } finally {
      setSubmitting(false);
    }
  };

  const removeCase = async () => {
    if (!caseId) return;
    try {
      await deleteForensicCase(caseId, casePath);
      toast.success("Case and uploaded image deleted");
      setCaseId(null); setCasePath(null);
    } catch (e) {
      toast.error(e instanceof DetectionError ? e.message : "Could not delete the case.");
    }
  };

  const inconclusive = result?.verdict === "inconclusive" || result?.analysis_status === "inconclusive";
  const headline = useMemo(() => (result ? verdictLabel(result.verdict) : ""), [result]);
  const meta = result?.image_metadata;

  return (
    <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
      <CardContent className="p-6 md:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground mb-4">
          <ScanSearch className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-foreground">AI Image Forensics</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Upload an image to assess AI-generation signals, possible manipulation, and image authenticity.
        </p>

        {/* Upload */}
        {!file ? (
          <label
            htmlFor="forensic-file"
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); void pick(e.dataTransfer.files?.[0]); }}
            className={`mt-5 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 ${
              dragging ? "border-primary bg-primary/5" : "border-border bg-secondary/40 hover:border-primary"
            }`}
          >
            <Upload className="h-7 w-7 text-muted-foreground" aria-hidden />
            <div className="text-sm font-medium text-foreground">Drop an image or click to upload</div>
            <div className="text-xs text-muted-foreground">JPG · JPEG · PNG · WEBP — max 8MB</div>
            <input
              id="forensic-file"
              ref={inputRef}
              type="file"
              className="sr-only"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </label>
        ) : (
          <div className="mt-5 rounded-xl border border-border bg-secondary/30 p-3">
            <div className="overflow-hidden rounded-lg bg-background">
              {preview && (
                <img src={preview} alt={`Preview of ${file.name}`} className="mx-auto max-h-72 w-auto object-contain" loading="lazy" />
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <FileImage className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate font-medium text-foreground">{file.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatBytes(file.size)} · {file.type.replace("image/", "").toUpperCase()}
                </span>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => inputRef.current?.click()} disabled={analyzing}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Replace
                </Button>
                <Button size="sm" variant="ghost" className="gap-1.5" onClick={reset} disabled={analyzing}>
                  <X className="h-3.5 w-3.5" aria-hidden /> Remove
                </Button>
              </div>
            </div>
            <input
              id="forensic-file"
              ref={inputRef}
              type="file"
              className="sr-only"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </div>
        )}

        <Button size="lg" className="mt-5 w-full gap-2" onClick={analyze} disabled={!file || analyzing}>
          {analyzing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ScanSearch className="h-4 w-4" aria-hidden />}
          {analyzing ? "Analyzing image…" : "Analyze Image"}
        </Button>

        <div role="status" aria-live="polite" className="sr-only">
          {analyzing ? PROGRESS_LABELS[stage] : serviceError ? serviceError : result ? `Assessment ready: ${headline}` : ""}
        </div>

        {analyzing && (
          <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden /> {PROGRESS_LABELS[stage]}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full w-1/3 animate-[shimmer_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Inspecting synthetic textures, lighting consistency, compression traces and metadata.
            </p>
          </div>
        )}

        {serviceError && !analyzing && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
            <div>
              <div className="text-sm font-semibold text-foreground">No automated verdict</div>
              <p className="mt-1 text-xs text-muted-foreground">{serviceError}</p>
            </div>
          </div>
        )}

        {/* Result */}
        {result && !analyzing && (
          <div className="mt-6 space-y-5">
            <Separator />
            <div className="rounded-xl border border-border bg-secondary/30 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">AI Generation Assessment</h3>
                <Badge variant="outline" className={confidenceTone[result.confidence]}>
                  {result.confidence} confidence
                </Badge>
              </div>

              {inconclusive ? (
                <div className="mt-4">
                  <div className="flex items-center gap-2 text-lg font-bold text-foreground">
                    <AlertTriangle className="h-4 w-4 text-orange-500" aria-hidden /> Unable to determine reliably
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    The available forensic signals were insufficient to confidently assess whether this image was
                    AI-generated or authentic.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-4 flex items-end gap-3">
                    <div className="text-4xl font-bold text-foreground">{result.ai_probability}%</div>
                    <div className="pb-1 text-sm text-muted-foreground">AI-generation probability</div>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-base font-semibold text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />
                    {headline}
                  </div>
                </>
              )}

              <div className="mt-5 space-y-3">
                <Meter label="AI Generated" value={result.ai_probability} />
                <Meter label="Likely Authentic" value={result.authentic_probability} />
                <Meter
                  label="Manipulation Assessment"
                  value={result.manipulation_probability}
                  caption={`${result.manipulation_probability >= 60 ? "Likely" : result.manipulation_probability >= 25 ? "Possible" : "Not indicated"} — ${result.manipulation_probability}%`}
                />
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                Probability estimates how strong the signals are; confidence describes how reliable this assessment is.
                They are separate measures.
              </p>
            </div>

            {typeof result.integrity_score === "number" && (
              <div className="rounded-xl border border-border p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Gauge className="h-4 w-4 text-primary" aria-hidden /> Image Integrity
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground">{result.integrity_score} / 100</div>
                <Progress value={result.integrity_score} className="mt-2 h-2" />
                <p className="mt-2 text-xs text-muted-foreground">
                  Technical consistency of the file itself. This is not an AI-generation score and not a verdict on
                  authenticity.
                </p>
              </div>
            )}

            {result.explanation && (
              <Accordion type="single" collapsible defaultValue="why" className="rounded-xl border border-border px-5">
                <AccordionItem value="why" className="border-none">
                  <AccordionTrigger className="text-sm font-bold text-foreground hover:no-underline">
                    <span className="flex items-center gap-2"><Info className="h-4 w-4 text-primary" aria-hidden /> Why this result?</span>
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                    {result.explanation}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}

            {result.technical_findings.length > 0 && (
              <div className="rounded-xl border border-border p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Fingerprint className="h-4 w-4 text-primary" aria-hidden /> Technical Findings
                </div>
                <ul className="mt-3 space-y-3">
                  {result.technical_findings.map((f, i) => (
                    <li key={i} className="text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`font-semibold ${severityTone[f.severity] ?? "text-foreground"}`}>{f.label}</span>
                        <Badge variant="outline" className="text-[10px] uppercase">{f.severity}</Badge>
                      </div>
                      <div className="text-muted-foreground">{f.detail}</div>
                    </li>
                  ))}
                </ul>
                {result.generator_signature && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Generator signature:</span> {result.generator_signature}
                  </p>
                )}
              </div>
            )}

            <Accordion type="multiple" className="space-y-3">
              <AccordionItem value="metadata" className="rounded-xl border border-border px-5">
                <AccordionTrigger className="text-sm font-bold text-foreground hover:no-underline">
                  Metadata &amp; EXIF
                </AccordionTrigger>
                <AccordionContent>
                  <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    <Row label="File type" value={meta?.file_type} />
                    <Row label="File size" value={meta ? formatBytes(meta.file_size) : undefined} />
                    <Row label="Dimensions" value={meta?.width ? `${meta.width} × ${meta.height} px` : undefined} />
                    <Row label="Camera make" value={meta?.camera_make} />
                    <Row label="Camera model" value={meta?.camera_model} />
                    <Row label="Capture timestamp" value={meta?.captured_at} />
                    <Row label="Software" value={meta?.software} />
                    <Row label="GPS data" value={meta?.gps_available ? "Present" : "Not present"} />
                    <Row label="Status" value={meta ? metadataStatusLabel[meta.metadata_status] : undefined} />
                    <Row label="SHA-256" value={result.file_hash ? `${result.file_hash.slice(0, 16)}…` : undefined} />
                  </dl>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Missing or stripped metadata is common on social platforms and is never treated as evidence of AI
                    generation or manipulation.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="evidence" className="rounded-xl border border-border px-5">
                <AccordionTrigger className="text-sm font-bold text-foreground hover:no-underline">
                  <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-primary" aria-hidden /> Forensic Evidence</span>
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  {result.forensic_maps_available
                    ? "Visual forensic maps are attached to this analysis."
                    : "Visual forensic mapping is not available for this analysis."}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div className="flex items-start gap-3 rounded-xl border border-orange-500/30 bg-orange-500/5 p-4">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" aria-hidden />
              <p className="text-xs leading-relaxed text-muted-foreground">
                AI detection is probabilistic and may produce false positives or false negatives. This result should not
                be treated as definitive proof of authenticity or manipulation.
              </p>
            </div>

            {/* Human verification */}
            <div className="rounded-xl border border-border p-5">
              <div className="text-sm font-bold text-foreground">Submit for Human Verification</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Automated forensic analysis is not definitive. Submit this case to FactCheckBD editors for human review.
              </p>
              {caseId ? (
                <div className="mt-4 space-y-3">
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
                    <div className="font-semibold text-foreground">Case ID: {caseId}</div>
                    <div className="mt-1 text-xs text-muted-foreground">AI assessment: {headline}</div>
                    <div className="text-xs text-muted-foreground">Human verification: Pending</div>
                  </div>
                  <Button size="sm" variant="ghost" className="gap-1.5 text-destructive" onClick={removeCase}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete this case &amp; image
                  </Button>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <fieldset>
                    <legend className="text-xs font-semibold text-foreground">What are you trying to verify?</legend>
                    <RadioGroup value={goal} onValueChange={setGoal} className="mt-2 space-y-2">
                      {VERIFICATION_GOALS.map((g) => (
                        <div key={g.value} className="flex items-center gap-2">
                          <RadioGroupItem value={g.value} id={`goal-${g.value}`} />
                          <Label htmlFor={`goal-${g.value}`} className="text-sm font-normal text-muted-foreground">
                            {g.label}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </fieldset>
                  <div>
                    <Label htmlFor="forensic-claim" className="text-xs font-semibold text-foreground">Claim / Context</Label>
                    <Textarea
                      id="forensic-claim"
                      placeholder="Where did you see this image? What is being claimed about it?"
                      value={claim}
                      onChange={(e) => setClaim(e.target.value.slice(0, 5000))}
                      className="mt-2 min-h-[90px]"
                    />
                  </div>
                  {!user && (
                    <p className="text-xs text-muted-foreground">
                      <Link to="/auth" className="font-semibold text-primary underline-offset-2 hover:underline">Sign in</Link>{" "}
                      to send this case to our editors.
                    </p>
                  )}
                  <Button variant="outline" className="w-full gap-2" onClick={submitCase} disabled={submitting || !user}>
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
                    Send to FactCheckBD Editors
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Row = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="flex justify-between gap-3 sm:block">
    <dt className="text-xs font-semibold text-foreground">{label}</dt>
    <dd className="break-all text-xs text-muted-foreground">{value || "Not available"}</dd>
  </div>
);

const Meter = ({ label, value, caption }: { label: string; value: number; caption?: string }) => (
  <div>
    <div className="flex items-center justify-between gap-2 text-xs font-medium">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground">{caption ?? `${value}%`}</span>
    </div>
    <Progress value={value} className="mt-1.5 h-2" aria-label={`${label}: ${value}%`} />
  </div>
);

export default AiImageDetection;
