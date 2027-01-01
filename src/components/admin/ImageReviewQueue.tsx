import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CheckCircle2, XCircle, Save, RefreshCw, ExternalLink, ScanText } from "lucide-react";
import {
  listCases, loadCaseDetail, reviewCase, CASE_STATUS_LABEL,
  type ImageCase, type Evidence,
} from "@/lib/imageFactCheck";
import { verdictMeta, type VerdictKey } from "@/lib/verdict";
import { CATEGORIES } from "@/lib/categories";
import { DetectionError } from "@/lib/analyzeImage";

const verdictKeys: VerdictKey[] = ["true", "false", "misleading", "partially_true", "unverified"];

const ImageReviewQueue = ({ onPublished }: { onPublished?: () => void }) => {
  const [cases, setCases] = useState<ImageCase[]>([]);
  const [filter, setFilter] = useState("pending_review");
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<ImageCase | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [logs, setLogs] = useState<{ id: string; action: string; actor_email: string | null; created_at: string }[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCases(await listCases(filter));
    } catch (e) {
      toast.error(e instanceof DetectionError ? e.message : "Could not load cases");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  const open = async (c: ImageCase) => {
    setActive(c);
    const d = await loadCaseDetail(c.id);
    setEvidence(d.evidence);
    setLogs(d.logs);
  };

  const patch = (p: Partial<ImageCase>) => setActive((a) => (a ? { ...a, ...p } : a));

  const act = async (action: "approve" | "save" | "reject" | "reanalyze") => {
    if (!active) return;
    setBusy(action);
    try {
      const res = await reviewCase(action, active.id, {
        draft_title: active.draft_title ?? "",
        draft_summary: active.draft_summary ?? "",
        draft_body: active.draft_body ?? "",
        draft_category: active.draft_category ?? "",
        ocr_text: active.ocr_text ?? "",
        extracted_claim: active.extracted_claim ?? "",
        ai_verdict: active.ai_verdict ?? "unverified",
        confidence: active.confidence,
        reviewer_notes: active.reviewer_notes ?? "",
      });
      if (action === "approve") {
        toast.success(`Published: ${res.fact_check?.title ?? "fact-check"}`);
        onPublished?.();
        setActive(null);
      } else {
        toast.success(`Case ${CASE_STATUS_LABEL[res.status] ?? res.status}`);
        if (action !== "save") setActive(null);
      }
      void load();
    } catch (e) {
      toast.error(e instanceof DetectionError ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  };

  if (active) {
    const matches = Array.isArray(active.db_matches) ? active.db_matches : [];
    return (
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Image fact-check review — {active.case_id}</CardTitle>
            <CardDescription>{CASE_STATUS_LABEL[active.status] ?? active.status} · {new Date(active.created_at).toLocaleString()}</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => setActive(null)}>Back to queue</Button>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            {active.image_url && (
              <img src={active.image_url} alt={active.file_name ?? "Uploaded evidence"} className="w-full rounded-lg border border-border object-contain" />
            )}
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-2 text-sm font-bold"><ScanText className="h-4 w-4 text-primary" /> OCR text</div>
              <Textarea rows={5} className="mt-2" value={active.ocr_text ?? ""} onChange={(e) => patch({ ocr_text: e.target.value })} />
              <p className="mt-1 text-xs text-muted-foreground">Language: {active.ocr_language ?? "n/a"} — correct any OCR errors before publishing.</p>
            </div>
            <div className="rounded-lg border border-border p-4 text-sm">
              <div className="font-bold">Image analysis</div>
              <p className="mt-1 text-muted-foreground">{active.image_analysis?.visual_description ?? "—"}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                AI-generation signal {active.image_analysis?.ai_generation_probability ?? "—"}% · manipulation signal {active.image_analysis?.manipulation_probability ?? "—"}%
                {" "}· context finding: {active.source_analysis?.image_context_finding ?? "undetermined"}
              </p>
              {active.source_analysis?.image_investigation && (
                <p className="mt-2 text-muted-foreground">{active.source_analysis.image_investigation}</p>
              )}
            </div>
            <div className="rounded-lg border border-border p-4 text-sm">
              <div className="font-bold">Evidence ({evidence.length})</div>
              <ul className="mt-2 space-y-2">
                {evidence.map((e, i) => (
                  <li key={i}>
                    <a href={e.source_url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
                      {e.source_title ?? e.source_url} <ExternalLink className="inline h-3 w-3" />
                    </a>
                    <div className="text-xs text-muted-foreground">
                      {e.contradicts_claim ? "Contradicts" : e.supports_claim ? "Supports" : "Context"} · {e.source_type ?? "other"} · relevance {e.relevance_score}%
                    </div>
                  </li>
                ))}
                {evidence.length === 0 && <li className="text-muted-foreground">No sources found — insufficient evidence.</li>}
              </ul>
            </div>
            {matches.length > 0 && (
              <div className="rounded-lg border border-orange-500/40 bg-orange-500/5 p-4 text-sm">
                <div className="font-bold">Similar existing fact-checks</div>
                <ul className="mt-2 space-y-1">
                  {matches.map((m: any) => (
                    <li key={m.id}>
                      <a href={`/fact/${m.slug || m.id}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">{m.title}</a>
                      <span className="text-xs text-muted-foreground"> — {m.similarity}% similar, {m.verdict}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Do not publish a duplicate — update the existing fact-check instead.</p>
              </div>
            )}
            <div className="rounded-lg border border-border p-4 text-sm">
              <div className="font-bold">Audit trail</div>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {logs.map((l) => (
                  <li key={l.id}>{new Date(l.created_at).toLocaleString()} — {l.action}{l.actor_email ? ` · ${l.actor_email}` : ""}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Label>Claim</Label>
              <Textarea rows={2} value={active.extracted_claim ?? ""} onChange={(e) => patch({ extracted_claim: e.target.value })} />
            </div>
            <div>
              <Label>Headline</Label>
              <Input value={active.draft_title ?? ""} onChange={(e) => patch({ draft_title: e.target.value })} />
            </div>
            <div>
              <Label>Summary</Label>
              <Textarea rows={2} value={active.draft_summary ?? ""} onChange={(e) => patch({ draft_summary: e.target.value })} />
            </div>
            <div>
              <Label>Article body</Label>
              <Textarea rows={14} value={active.draft_body ?? ""} onChange={(e) => patch({ draft_body: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label>Verdict</Label>
                <Select value={active.ai_verdict ?? "unverified"} onValueChange={(v) => patch({ ai_verdict: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {verdictKeys.map((k) => <SelectItem key={k} value={k}>{verdictMeta[k].label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Confidence</Label>
                <Input type="number" min={0} max={100} value={active.confidence} onChange={(e) => patch({ confidence: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={active.draft_category || undefined} onValueChange={(v) => patch({ draft_category: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Editor notes</Label>
              <Textarea rows={2} value={active.reviewer_notes ?? ""} onChange={(e) => patch({ reviewer_notes: e.target.value })} />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button onClick={() => act("approve")} disabled={busy !== null}>
                {busy === "approve" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1.5 h-4 w-4" />}
                Approve &amp; publish
              </Button>
              <Button variant="outline" onClick={() => act("save")} disabled={busy !== null}>
                <Save className="mr-1.5 h-4 w-4" /> Save draft
              </Button>
              <Button variant="outline" onClick={() => act("reanalyze")} disabled={busy !== null}>
                <RefreshCw className="mr-1.5 h-4 w-4" /> Request reanalysis
              </Button>
              <Button variant="destructive" onClick={() => act("reject")} disabled={busy !== null}>
                <XCircle className="mr-1.5 h-4 w-4" /> Reject
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base">Image fact-check review queue</CardTitle>
          <CardDescription>AI recommends. Editors decide and publish.</CardDescription>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="pending_review">Pending review</SelectItem>
            <SelectItem value="reanalysis_requested">Reanalysis requested</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
        ) : cases.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No cases in this view.</p>
        ) : (
          <ul className="space-y-3">
            {cases.map((c) => (
              <li key={c.id}>
                <button onClick={() => void open(c)} className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left hover:border-primary">
                  {c.thumbnail_url || c.image_url ? (
                    <img src={c.thumbnail_url ?? c.image_url!} alt="" className="h-14 w-14 shrink-0 rounded object-cover" />
                  ) : <div className="h-14 w-14 shrink-0 rounded bg-muted" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{c.draft_title ?? c.extracted_claim ?? c.case_id}</div>
                    <div className="truncate text-xs text-muted-foreground">{c.case_id} · {new Date(c.created_at).toLocaleString()} · {c.evidence_count} sources</div>
                  </div>
                  {c.ai_verdict && (
                    <Badge variant="outline" className={verdictMeta[c.ai_verdict as VerdictKey]?.chip}>
                      {verdictMeta[c.ai_verdict as VerdictKey]?.label ?? c.ai_verdict}
                    </Badge>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

export default ImageReviewQueue;