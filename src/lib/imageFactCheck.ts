import { supabase } from "@/integrations/supabase/client";
import {
  DetectionError, validateImageDeeply, collectImageMetadata, fileToDataUrl, hashFile,
  type ImageMetadata,
} from "@/lib/analyzeImage";
import { processImage, MEDIA_BUCKET } from "@/lib/uploadImage";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

export type CaseStatus = "pending_review" | "published" | "rejected" | "reanalysis_requested";

export interface ImageCase {
  id: string;
  case_id: string;
  user_id: string | null;
  fact_check_id: string | null;
  image_url: string | null;
  thumbnail_url: string | null;
  image_path: string | null;
  image_hash: string | null;
  file_name: string | null;
  file_size: number | null;
  image_metadata: any;
  user_context: string | null;
  ocr_text: string | null;
  ocr_language: string | null;
  ocr_entities: any;
  extracted_claim: string | null;
  secondary_claims: any;
  claim_type: string | null;
  claim_date: string | null;
  claim_location: string | null;
  image_analysis: any;
  source_analysis: any;
  db_matches: any;
  ai_verdict: string | null;
  confidence: number;
  reasoning_summary: string | null;
  evidence_count: number;
  draft_title: string | null;
  draft_summary: string | null;
  draft_body: string | null;
  draft_category: string | null;
  draft_tags: string[];
  seo_title: string | null;
  meta_description: string | null;
  social_copy: string | null;
  analysis_status: string;
  status: CaseStatus | string;
  reviewer_notes: string | null;
  created_at: string;
}

export interface Evidence {
  id?: string;
  source_url: string;
  source_title: string | null;
  source_type: string | null;
  published_at: string | null;
  supports_claim: boolean;
  contradicts_claim: boolean;
  relevance_score: number;
  summary: string | null;
}

export interface ArchiveMatch {
  id: string;
  slug: string;
  title: string;
  claim: string;
  verdict: string;
  published_at: string;
  similarity: number;
}

export interface AnalyzeOutcome {
  case: ImageCase;
  evidence: Evidence[];
  matches: ArchiveMatch[];
  insufficient_evidence: boolean;
  duplicate?: boolean;
  existing_case?: { case_id: string; status: string; draft_title: string | null };
}

/** Uploads the original image and a thumbnail, returning long-lived signed URLs. */
async function storeImage(file: File, ref: string) {
  const year = new Date().getFullYear();
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `image-cases/${year}/${ref}.${ext}`;
  const thumbPath = `image-cases/${year}/${ref}-thumb.webp`;

  const { error: upErr } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (upErr) throw new DetectionError("upload_failed", "Could not upload the image securely. Please try again.");

  let thumbnail_url: string | null = null;
  try {
    const { blob } = await processImage(file, { maxWidth: 480, quality: 0.75 });
    await supabase.storage.from(MEDIA_BUCKET).upload(thumbPath, blob, { contentType: "image/webp", upsert: false });
    const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(thumbPath, TEN_YEARS);
    thumbnail_url = data?.signedUrl ?? null;
  } catch {
    /* a missing thumbnail never blocks the pipeline */
  }

  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, TEN_YEARS);
  return { path, url: signed?.signedUrl ?? null, thumbnail_url };
}

function refId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function invoke<T>(fn: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error) {
    let message = "The service is temporarily unavailable. Please try again.";
    let code = "service_unavailable";
    const res = (error as unknown as { context?: Response }).context;
    if (res && typeof res.json === "function") {
      try {
        const b = await res.json();
        if (b?.message) message = b.message;
        if (b?.error) code = b.error;
      } catch { /* ignore */ }
    }
    throw new DetectionError(code, message);
  }
  const d = data as { error?: string; message?: string };
  if (d?.error) throw new DetectionError(d.error, d.message ?? "The request failed.");
  return data as T;
}

/** Full public entry point: validate → store → run the multimodal pipeline. */
export async function runImageFactCheck(
  file: File,
  userContext: string,
  onStage?: (s: number) => void,
): Promise<AnalyzeOutcome> {
  await validateImageDeeply(file);
  onStage?.(1);

  const [dataUrl, metadata, fileHash] = await Promise.all([
    fileToDataUrl(file),
    collectImageMetadata(file),
    hashFile(file),
  ]);
  onStage?.(2);

  const stored = await storeImage(file, refId());
  onStage?.(3);

  const out = await invoke<AnalyzeOutcome>("image-factcheck", {
    image: dataUrl,
    mime_type: file.type.toLowerCase(),
    file_name: file.name,
    file_size: file.size,
    file_hash: fileHash,
    image_path: stored.path,
    image_url: stored.url,
    thumbnail_url: stored.thumbnail_url,
    user_context: userContext.trim(),
    metadata: { ...metadata, last_modified: new Date(file.lastModified).toISOString() } as ImageMetadata,
  });
  onStage?.(4);
  return out;
}

/* ------------------------------- editor review -------------------------------- */

export type ReviewAction = "approve" | "save" | "reject" | "reanalyze";

export interface ReviewEdits {
  draft_title?: string;
  draft_summary?: string;
  draft_body?: string;
  draft_category?: string;
  ocr_text?: string;
  extracted_claim?: string;
  ai_verdict?: string;
  confidence?: number;
  reviewer_notes?: string;
}

export async function reviewCase(action: ReviewAction, id: string, edits: ReviewEdits = {}) {
  return invoke<{ ok: boolean; status: string; fact_check?: { id: string; slug: string; title: string } }>(
    "image-review",
    { action, id, edits },
  );
}

export async function listCases(status?: string) {
  let q = supabase
    .from("image_fact_checks")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status && status !== "all") q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new DetectionError("load_failed", error.message);
  return (data ?? []) as unknown as ImageCase[];
}

export async function loadCaseDetail(id: string) {
  const [{ data: evidence }, { data: logs }] = await Promise.all([
    supabase.from("image_evidence").select("*").eq("image_fact_check_id", id).order("relevance_score", { ascending: false }),
    supabase.from("fact_check_audit_logs").select("*").eq("image_fact_check_id", id).order("created_at", { ascending: true }),
  ]);
  return {
    evidence: (evidence ?? []) as unknown as Evidence[],
    logs: (logs ?? []) as unknown as { id: string; action: string; actor_email: string | null; metadata: any; created_at: string }[],
  };
}

export const CASE_STATUS_LABEL: Record<string, string> = {
  pending_review: "Pending review",
  published: "Published",
  rejected: "Rejected",
  reanalysis_requested: "Reanalysis requested",
};