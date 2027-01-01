import { supabase } from "@/integrations/supabase/client";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB

export type Confidence = "high" | "medium" | "low";
export type AnalysisStatus = "completed" | "inconclusive" | "unavailable" | "error";
export type ForensicVerdict =
  | "likely_ai_generated"
  | "possibly_ai_generated"
  | "likely_authentic"
  | "possible_manipulation"
  | "likely_manipulated"
  | "inconclusive";

export interface TechnicalFinding {
  label: string;
  detail: string;
  severity: "none" | "low" | "medium" | "high";
  category?: string;
}

export interface ImageMetadata {
  file_name: string;
  file_type: string;
  file_size: number;
  width?: number;
  height?: number;
  camera_make?: string | null;
  camera_model?: string | null;
  captured_at?: string | null;
  software?: string | null;
  gps_available?: boolean;
  metadata_status: "available" | "partial" | "unavailable" | "stripped";
}

export interface ForensicResult {
  ai_probability: number;
  authentic_probability: number;
  manipulation_probability: number;
  integrity_score?: number | null;
  confidence: Confidence;
  verdict: ForensicVerdict;
  technical_findings: TechnicalFinding[];
  explanation: string;
  generator_signature?: string | null;
  analysis_status: AnalysisStatus;
  forensic_maps_available?: boolean;
  provider?: string;
  model?: string;
  model_version?: string;
  processing_version?: string;
  provider_response_id?: string | null;
  analyzed_at?: string;
  /** Client-derived file & EXIF signals, attached after the call. */
  image_metadata?: ImageMetadata;
  file_hash?: string;
}

export class DetectionError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/* ---------------------------------- validation --------------------------------- */

export function validateImageFile(file: File) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    throw new DetectionError("invalid_type", "Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new DetectionError("too_large", "Image exceeds the 8MB upload limit.");
  }
  if (file.size < 100) {
    throw new DetectionError("invalid_image", "This file could not be processed as a valid image.");
  }
}

/** Verify the real container from magic bytes — the extension alone is never trusted. */
export async function sniffImageType(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}

/** Full pre-flight: extension/MIME, signature, size and real decodability. */
export async function validateImageDeeply(file: File) {
  validateImageFile(file);
  const sniffed = await sniffImageType(file);
  if (!sniffed) {
    throw new DetectionError("invalid_image", "This file could not be processed as a valid image.");
  }
  const declared = file.type.toLowerCase() === "image/jpg" ? "image/jpeg" : file.type.toLowerCase();
  if (declared !== sniffed) {
    throw new DetectionError("invalid_type", "Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP.");
  }
  const dims = await readImageDimensions(file);
  if (!dims) throw new DetectionError("invalid_image", "This file could not be processed as a valid image.");
  if (dims.width * dims.height > 80_000_000) {
    throw new DetectionError("invalid_image", "Image dimensions are too large to analyse safely.");
  }
  return { mime: sniffed, ...dims };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new DetectionError("read_failed", "Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

export async function readImageDimensions(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const dims = { width: bitmap.width, height: bitmap.height };
    bitmap.close?.();
    return dims;
  } catch {
    return null;
  }
}

/** SHA-256 of the exact file bytes — used for audit and duplicate detection. */
export async function hashFile(file: File): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* ------------------------------------ EXIF ------------------------------------- */

const EXIF_TAGS: Record<number, string> = {
  0x010f: "make",
  0x0110: "model",
  0x0131: "software",
  0x0132: "datetime",
  0x8825: "gps",
  0x9003: "datetime_original",
};

/** Minimal JPEG APP1/EXIF reader — only the fields we surface in the UI. */
async function readExif(file: File): Promise<Record<string, string | boolean>> {
  const out: Record<string, string | boolean> = {};
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xffd8) return out;
    let off = 2;
    while (off < v.byteLength - 4) {
      if (v.getUint8(off) !== 0xff) { off++; continue; }
      const marker = v.getUint16(off);
      const len = v.getUint16(off + 2);
      if (marker === 0xffe1) {
        const base = off + 10; // skip "Exif\0\0"
        const little = v.getUint16(base) === 0x4949;
        const ifd0 = base + v.getUint32(base + 4, little);
        const readIfd = (start: number) => {
          const count = v.getUint16(start, little);
          for (let i = 0; i < count; i++) {
            const e = start + 2 + i * 12;
            const tag = v.getUint16(e, little);
            const name = EXIF_TAGS[tag];
            if (!name) continue;
            if (name === "gps") { out.gps = true; continue; }
            const type = v.getUint16(e + 2, little);
            const n = v.getUint32(e + 4, little);
            if (type !== 2) continue;
            const vOff = n > 4 ? base + v.getUint32(e + 8, little) : e + 8;
            let s = "";
            for (let k = 0; k < n - 1; k++) s += String.fromCharCode(v.getUint8(vOff + k));
            s = s.trim();
            if (s) out[name] = s;
          }
          // ExifIFD pointer
          for (let i = 0; i < count; i++) {
            const e = start + 2 + i * 12;
            if (v.getUint16(e, little) === 0x8769) {
              const sub = base + v.getUint32(e + 8, little);
              if (sub > 0 && sub < v.byteLength - 2) readIfd(sub);
            }
          }
        };
        readIfd(ifd0);
        break;
      }
      if (marker === 0xffda) break;
      off += 2 + len;
    }
  } catch { /* metadata unreadable — never treated as evidence */ }
  return out;
}

export async function collectImageMetadata(file: File): Promise<ImageMetadata> {
  const dims = await readImageDimensions(file);
  const exif = file.type.toLowerCase().includes("jpeg") || file.type.toLowerCase().includes("jpg")
    ? await readExif(file)
    : {};
  const known = ["make", "model", "software", "datetime_original", "datetime", "gps"].filter((k) => exif[k]);
  const metadata_status: ImageMetadata["metadata_status"] =
    known.length >= 3 ? "available" : known.length > 0 ? "partial" : "unavailable";

  return {
    file_name: file.name,
    file_type: file.type,
    file_size: file.size,
    width: dims?.width,
    height: dims?.height,
    camera_make: (exif.make as string) ?? null,
    camera_model: (exif.model as string) ?? null,
    captured_at: ((exif.datetime_original ?? exif.datetime) as string) ?? null,
    software: (exif.software as string) ?? null,
    gps_available: Boolean(exif.gps),
    metadata_status,
  };
}

/* ---------------------------------- analysis ----------------------------------- */

/**
 * Provider-agnostic entry point. The frontend only ever talks to this function;
 * swapping the underlying forensics provider requires no frontend change.
 * Never returns a fabricated result — failures throw a DetectionError.
 */
export async function analyzeImageAuthenticity(image: File): Promise<ForensicResult> {
  await validateImageDeeply(image);
  const [dataUrl, metadata, fileHash] = await Promise.all([
    fileToDataUrl(image),
    collectImageMetadata(image),
    hashFile(image),
  ]);

  const { data, error } = await supabase.functions.invoke("analyze-image", {
    body: {
      image: dataUrl,
      mime_type: image.type.toLowerCase(),
      file_hash: fileHash,
      metadata: {
        ...metadata,
        last_modified: new Date(image.lastModified).toISOString(),
      },
    },
  });

  if (error) {
    let message = "Detection service temporarily unavailable. No automated verdict was generated.";
    let code = "service_unavailable";
    const res = (error as unknown as { context?: Response }).context;
    if (res && typeof res.json === "function") {
      try {
        const body = await res.json();
        if (body?.message) message = body.message;
        if (body?.error) code = body.error;
      } catch { /* ignore */ }
    }
    throw new DetectionError(code, message);
  }
  if (!data || (data as { error?: string }).error) {
    throw new DetectionError(
      (data as { error?: string })?.error ?? "service_unavailable",
      (data as { message?: string })?.message ??
        "Detection service temporarily unavailable. No automated verdict was generated.",
    );
  }
  return { ...(data as ForensicResult), image_metadata: metadata, file_hash: fileHash };
}

export function generateCaseId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = String(Math.floor(100000 + Math.random() * 900000));
  return `FCBD-${stamp}-${rand}`;
}

export const VERIFICATION_GOALS = [
  { value: "ai_generated", label: "Whether this image is AI-generated" },
  { value: "manipulated", label: "Whether this image was manipulated" },
  { value: "false_context", label: "Whether this image is being falsely presented" },
  { value: "other", label: "Other" },
] as const;

export interface SubmitCasePayload {
  file: File;
  result: ForensicResult;
  claim: string;
  goal: string;
  userId: string;
}

export interface SubmittedCase {
  caseId: string;
  path: string;
}

/** Uploads the evidence to private storage and files a human-review case. */
export async function submitForHumanVerification({
  file, result, claim, goal, userId,
}: SubmitCasePayload): Promise<SubmittedCase> {
  await validateImageDeeply(file);
  const fileHash = result.file_hash ?? (await hashFile(file));

  // Duplicate submission prevention: same user, same bytes, still open.
  const { data: dupe } = await supabase
    .from("forensic_scan_cases")
    .select("case_id")
    .eq("user_id", userId)
    .eq("file_hash", fileHash)
    .limit(1)
    .maybeSingle();
  if (dupe?.case_id) {
    throw new DetectionError("duplicate_case", `You already submitted this image as case ${dupe.case_id}.`);
  }

  const caseId = generateCaseId();
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `forensic/${new Date().getFullYear()}/${caseId}.${ext}`;

  const { error: upErr } = await supabase.storage
    .from("fact-check-media")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) throw new DetectionError("upload_failed", "Could not upload the image securely. Please try again.");

  const { error } = await supabase.from("forensic_scan_cases").insert({
    case_id: caseId,
    user_id: userId,
    image_path: path,
    file_name: file.name,
    file_size: file.size,
    file_hash: fileHash,
    claim: claim || null,
    user_context: claim || null,
    verification_goal: goal,
    ai_probability: result.ai_probability,
    authentic_probability: result.authentic_probability,
    manipulation_probability: result.manipulation_probability,
    integrity_score: result.integrity_score ?? null,
    confidence_level: result.confidence,
    verdict: result.verdict,
    analysis_status: result.analysis_status ?? "completed",
    technical_findings: result.technical_findings as unknown as never,
    ai_explanation: result.explanation,
    provider: result.provider ?? null,
    model: result.model ?? null,
    model_version: result.model_version ?? null,
    provider_response_id: result.provider_response_id ?? null,
    analysis_timestamp: result.analyzed_at ?? new Date().toISOString(),
    metadata: {
      ...(result.image_metadata ?? {}),
      generator_signature: result.generator_signature ?? null,
      processing_version: result.processing_version ?? null,
    } as unknown as never,
    status: "pending",
  });
  if (error) {
    await supabase.storage.from("fact-check-media").remove([path]);
    throw new DetectionError("submit_failed", error.message);
  }

  return { caseId, path };
}

/** Deletes a case the user owns, along with its stored evidence. */
export async function deleteForensicCase(caseId: string, imagePath?: string | null) {
  let path = imagePath ?? null;
  if (!path) {
    const { data } = await supabase
      .from("forensic_scan_cases")
      .select("image_path")
      .eq("case_id", caseId)
      .maybeSingle();
    path = data?.image_path ?? null;
  }
  if (path) await supabase.storage.from("fact-check-media").remove([path]);
  const { error } = await supabase.from("forensic_scan_cases").delete().eq("case_id", caseId);
  if (error) throw new DetectionError("delete_failed", error.message);
}

export function verdictLabel(v: ForensicVerdict) {
  switch (v) {
    case "likely_ai_generated":
      return "Likely AI-Generated";
    case "possibly_ai_generated":
      return "Possibly AI-Generated";
    case "possible_manipulation":
      return "Possible Manipulation";
    case "likely_manipulated":
      return "Likely Manipulated";
    case "likely_authentic":
      return "Likely Authentic";
    default:
      return "Unable to determine reliably";
  }
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
