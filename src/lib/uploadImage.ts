import { supabase } from "@/integrations/supabase/client";

export const MEDIA_BUCKET = "fact-check-media";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
}

/** Downscale to maxWidth, compress and convert to WebP entirely in the browser. */
export async function processImage(
  file: File,
  { maxWidth = 1600, quality = 0.82 }: { maxWidth?: number; quality?: number } = {},
): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
  if (!blob) throw new Error("Image conversion failed");

  return { blob, width, height, previewUrl: URL.createObjectURL(blob) };
}

export interface UploadedMedia {
  url: string;
  path: string;
  width: number;
  height: number;
  size: number;
}

export async function uploadImage(
  file: File,
  opts: { maxWidth?: number; quality?: number; onProgress?: (pct: number) => void } = {},
): Promise<UploadedMedia> {
  opts.onProgress?.(10);
  const { blob, width, height } = await processImage(file, opts);
  opts.onProgress?.(40);

  const base = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 60) || "image";
  const path = `${new Date().getFullYear()}/${Date.now()}-${base}.webp`;

  const { error: upErr } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (upErr) throw upErr;
  opts.onProgress?.(75);

  const { data: signed, error: signErr } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, TEN_YEARS);
  if (signErr || !signed?.signedUrl) throw signErr ?? new Error("Could not create image URL");
  const url = signed.signedUrl;

  const { data: auth } = await supabase.auth.getUser();
  await supabase.from("media").insert({
    path,
    url,
    filename: `${base}.webp`,
    mime_type: "image/webp",
    size_bytes: blob.size,
    width,
    height,
    uploaded_by: auth?.user?.id ?? null,
  });
  opts.onProgress?.(100);

  return { url, path, width, height, size: blob.size };
}

export async function deleteImage(path: string) {
  await supabase.storage.from(MEDIA_BUCKET).remove([path]);
  await supabase.from("media").delete().eq("path", path);
}
