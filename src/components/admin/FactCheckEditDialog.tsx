import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { verdictMeta, VerdictKey } from "@/lib/verdict";
import { CATEGORIES } from "@/lib/categories";

const verdictKeys: VerdictKey[] = ["true", "false", "misleading", "partially_true", "unverified"];

interface Props {
  factCheckId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved?: () => void;
}

const FactCheckEditDialog = ({ factCheckId, open, onOpenChange, onSaved }: Props) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [verdict, setVerdict] = useState<VerdictKey>("unverified");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("");
  const [confidence, setConfidence] = useState(80);
  const [published, setPublished] = useState(true);
  const [sourcesText, setSourcesText] = useState("");
  const [whatClaimSays, setWhatClaimSays] = useState("");
  const [whatWeFound, setWhatWeFound] = useState("");
  const [evidenceReasoning, setEvidenceReasoning] = useState("");
  const [whyThisVerdict, setWhyThisVerdict] = useState("");
  const [importantContext, setImportantContext] = useState("");

  useEffect(() => {
    if (!open || !factCheckId) return;
    setLoading(true);
    (async () => {
      const { data, error } = await retryQuery(() =>
        supabase.from("fact_checks").select("*").eq("id", factCheckId).maybeSingle(),
      );
      setLoading(false);
      if (error || !data) {
        toast.error("Could not load fact-check");
        return;
      }
      setTitle(data.title ?? "");
      setVerdict((data.verdict as VerdictKey) ?? "unverified");
      setSummary(data.summary ?? "");
      setCategory(data.category ?? "");
      setConfidence(data.confidence ?? 80);
      setPublished(Boolean(data.published));
      setWhatClaimSays((data as any).what_claim_says ?? "");
      setWhatWeFound((data as any).what_we_found ?? "");
      setEvidenceReasoning((data as any).evidence_reasoning ?? "");
      setWhyThisVerdict((data as any).why_this_verdict ?? "");
      setImportantContext((data as any).important_context ?? "");
      const srcs = Array.isArray(data.sources) ? data.sources : [];
      setSourcesText(
        srcs
          .map((s: any) => (typeof s === "string" ? s : s?.url ?? ""))
          .filter(Boolean)
          .join("\n"),
      );
    })();
  }, [open, factCheckId]);

  const save = async () => {
    if (!factCheckId) return;
    if (!title.trim()) return toast.error("Title is required");
    setSaving(true);
    const sources = sourcesText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((url) => ({ url, title: url }));
    const { error } = await retryQuery(() =>
      supabase
        .from("fact_checks")
        .update({
          title: title.trim(),
          verdict,
          summary: summary.trim() || null,
          category: category || null,
          confidence: Math.max(0, Math.min(100, Number(confidence) || 0)),
          published,
          sources,
          what_claim_says: whatClaimSays.trim() || null,
          what_we_found: whatWeFound.trim() || null,
          evidence_reasoning: evidenceReasoning.trim() || null,
          why_this_verdict: whyThisVerdict.trim() || null,
          important_context: importantContext.trim() || null,
        })
        .eq("id", factCheckId),
    );
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Fact-check updated");
    onOpenChange(false);
    onSaved?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Update verdict</DialogTitle>
          <DialogDescription>Edit the verdict, summary and sources, then republish.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label>Verdict</Label>
              <Select value={verdict} onValueChange={(v) => setVerdict(v as VerdictKey)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {verdictKeys.map((k) => (
                    <SelectItem key={k} value={k}>
                      {verdictMeta[k].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category || undefined} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label>Summary</Label>
              <Textarea rows={5} value={summary} onChange={(e) => setSummary(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>Sources (one URL per line)</Label>
              <Textarea
                rows={4}
                value={sourcesText}
                onChange={(e) => setSourcesText(e.target.value)}
                placeholder="https://source-one.com&#10;https://source-two.com"
              />
            </div>
            <div className="md:col-span-2">
              <Label>দাবিটি কী?</Label>
              <Textarea rows={2} value={whatClaimSays} onChange={(e) => setWhatClaimSays(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>আমরা যা পেয়েছি</Label>
              <Textarea rows={3} value={whatWeFound} onChange={(e) => setWhatWeFound(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>প্রমাণ ও বিশ্লেষণ</Label>
              <Textarea rows={3} value={evidenceReasoning} onChange={(e) => setEvidenceReasoning(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>রায়ের কারণ</Label>
              <Textarea rows={2} value={whyThisVerdict} onChange={(e) => setWhyThisVerdict(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Label>প্রাসঙ্গিক তথ্য</Label>
              <Textarea rows={2} value={importantContext} onChange={(e) => setImportantContext(e.target.value)} />
            </div>
            <div>
              <Label>Confidence (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <p className="text-sm font-medium">Published</p>
              <Switch checked={published} onCheckedChange={setPublished} />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || loading}>
            {saving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            Save & republish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default FactCheckEditDialog;