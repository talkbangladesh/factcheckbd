import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { ImportRow, ParsedRecord } from "@/lib/bulkImport";

export type DupeMode = "skip" | "update";

export type JobFailure = {
  row: number;
  title: string;
  reason: string;
  raw?: Record<string, any> | null;
};

export type JobSummary = {
  total: number;
  imported: number;
  updated: number;
  skipped: number;
  failed: number;
  failures: JobFailure[];
};

export type JobState = {
  status: "idle" | "running" | "completed" | "failed";
  runId: string | null;
  fileName: string;
  progress: number;
  processed: number;
  total: number;
  summary: JobSummary | null;
  error: string | null;
};

const CHUNK = 100;
const LOOKUP_CHUNK = 100;
const idle: JobState = {
  status: "idle",
  runId: null,
  fileName: "",
  progress: 0,
  processed: 0,
  total: 0,
  summary: null,
  error: null,
};

let state: JobState = idle;
const listeners = new Set<(s: JobState) => void>();

const emit = (patch: Partial<JobState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};

export const getJobState = () => state;
export const resetJob = () => emit({ ...idle });
export const subscribeJob = (cb: (s: JobState) => void) => {
  listeners.add(cb);
  cb(state);
  return () => listeners.delete(cb);
};

/** Yield to the browser so the UI stays responsive between chunks. */
const yieldToUI = () => new Promise((r) => setTimeout(r, 0));

export const payloadOf = (row: ImportRow, userId?: string) => ({
  title: row.title,
  claim: row.claim,
  verdict: row.verdict,
  summary: row.summary,
  body: row.body,
  category: row.category,
  language: row.language,
  slug: row.slug,
  tags: row.tags,
  sources: row.sources,
  published: row.published,
  confidence: row.confidence,
  ...(row.created_at ? { created_at: row.created_at } : {}),
  author_id: userId ?? null,
});

export type StartOptions = {
  records: ParsedRecord[];
  fileName: string;
  fileType?: string;
  fileHash?: string | null;
  dupeMode: DupeMode;
  userId?: string;
  userEmail?: string | null;
  onFinish?: (s: JobSummary) => void;
};

/** SHA-256 fingerprint of an uploaded file, used to spot accidental re-uploads. */
export async function hashFile(file: File | Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export type PriorRun = {
  id: string;
  file_name: string;
  created_at: string;
  user_email: string | null;
  imported: number;
  updated: number;
};

/** Look for an earlier import run with the same file fingerprint. */
export async function findPriorRunByHash(fileHash: string): Promise<PriorRun | null> {
  const { data } = await supabase
    .from("import_runs")
    .select("id, file_name, created_at, user_email, imported, updated")
    .eq("file_hash", fileHash)
    .order("created_at", { ascending: false })
    .limit(1);
  return ((data ?? [])[0] as PriorRun | undefined) ?? null;
}

export async function startImportJob(opts: StartOptions): Promise<JobSummary | null> {
  if (state.status === "running") return null;

  const { records, fileName, dupeMode, userId, userEmail } = opts;
  const valid = records.filter((r) => r.data);
  const invalid = records.filter((r) => !r.data);

  const summary: JobSummary = {
    total: records.length,
    imported: 0,
    updated: 0,
    skipped: 0,
    failed: invalid.length,
    failures: invalid.map((r) => ({
      row: r.index,
      title: String(r.raw?.title ?? "—"),
      reason: r.errors.join("; "),
      raw: r.raw ?? null,
    })),
  };

  emit({
    status: "running",
    fileName,
    progress: 0,
    processed: 0,
    total: records.length,
    summary: null,
    error: null,
    runId: null,
  });

  // Create the audit-log run row (best effort — import proceeds either way).
  let runId: string | null = null;
  const { data: run, error: runErr } = await supabase
    .from("import_runs")
    .insert({
      user_id: userId ?? null,
      user_email: userEmail ?? null,
      file_name: fileName,
      file_type: opts.fileType ?? (fileName.toLowerCase().endsWith(".json") ? "json" : "csv"),
      file_hash: opts.fileHash ?? null,
      dupe_mode: dupeMode,
      status: "running",
      total_rows: records.length,
    })
    .select("id")
    .maybeSingle();
  if (runErr) console.error("Import audit log could not be created:", runErr.message);
  runId = (run as any)?.id ?? null;
  emit({ runId });

  const pushProgress = async (processed: number, totalOps: number, final = false) => {
    const progress = Math.min(100, Math.round((processed / (totalOps || 1)) * 100));
    emit({ progress, processed, summary: { ...summary } });
    if (runId && (final || processed % (CHUNK * 2) === 0)) {
      await supabase
        .from("import_runs")
        .update({
          progress,
          imported: summary.imported,
          updated: summary.updated,
          skipped: summary.skipped,
          failed: summary.failed,
        })
        .eq("id", runId);
    }
  };

  try {
    // Only fetch records that can match this upload. This keeps imports safe
    // when the fact-check library grows to tens of thousands of records.
    const existingById = new Map<string, { id: string; slug: string | null; title: string | null }>();
    const lookupValues = async (column: "slug" | "title", values: string[]) => {
      const unique = [...new Set(values.filter(Boolean))];
      for (let i = 0; i < unique.length; i += LOOKUP_CHUNK) {
        const { data, error } = await retryQuery(() =>
          supabase
            .from("fact_checks")
            .select("id, slug, title")
            .in(column, unique.slice(i, i + LOOKUP_CHUNK)),
        );
        if (error) throw new Error(error.message || "Could not check for duplicates");
        for (const row of data ?? []) existingById.set(row.id, row);
      }
    };

    await lookupValues("slug", valid.flatMap((record) => (record.data ? [record.data.slug] : [])));
    await lookupValues("title", valid.flatMap((record) => (record.data ? [record.data.title] : [])));
    const existing = [...existingById.values()];

    const bySlug = new Map<string, string>();
    const byTitle = new Map<string, string>();
    (existing ?? []).forEach((r: any) => {
      if (r.slug) bySlug.set(r.slug, r.id);
      if (r.title) byTitle.set(r.title.trim().toLowerCase(), r.id);
    });

    const toInsert: { rec: ParsedRecord; row: ImportRow }[] = [];
    const toUpdate: { rec: ParsedRecord; row: ImportRow; id: string }[] = [];
    const seenSlugs = new Set<string>();
    const seenTitles = new Set<string>();

    for (const rec of valid) {
      const row = rec.data;
      if (!row) continue;
      const titleKey = row.title.trim().toLowerCase();
      const existingId = bySlug.get(row.slug) ?? byTitle.get(titleKey);
      const dupeInFile = seenSlugs.has(row.slug) || seenTitles.has(titleKey);
      if (existingId || dupeInFile) {
        if (dupeMode === "update" && existingId) toUpdate.push({ rec, row, id: existingId });
        else summary.skipped++;
        continue;
      }
      seenSlugs.add(row.slug);
      seenTitles.add(titleKey);
      toInsert.push({ rec, row });
    }

    const totalRows = records.length || 1;
    let done = invalid.length + summary.skipped;
    await pushProgress(done, totalRows);

    for (let i = 0; i < toInsert.length; i += CHUNK) {
      const chunk = toInsert.slice(i, i + CHUNK);
      const { data: saved, error } = await retryQuery(() =>
        supabase
          .from("fact_checks")
          .insert(chunk.map((c) => payloadOf(c.row, userId)))
          .select("id"),
      );
      if (error || (saved?.length ?? 0) < chunk.length) {
        for (const c of chunk) {
          const { data: savedRow, error: rowErr } = await supabase
            .from("fact_checks")
            .insert(payloadOf(c.row, userId))
            .select("id")
            .maybeSingle();
          if (rowErr || !savedRow?.id) {
            summary.failed++;
            summary.failures.push({
              row: c.rec.index,
              title: c.row.title,
              reason: rowErr?.message || "The database did not confirm that this row was saved",
              raw: c.rec.raw ?? null,
            });
          } else summary.imported++;
        }
      } else {
        summary.imported += chunk.length;
      }
      done += chunk.length;
      await pushProgress(done, totalRows);
      await yieldToUI();
    }

    for (let i = 0; i < toUpdate.length; i += CHUNK) {
      const chunk = toUpdate.slice(i, i + CHUNK);
      for (const u of chunk) {
        const { data: savedRow, error } = await supabase
          .from("fact_checks")
          .update(payloadOf(u.row, userId))
          .eq("id", u.id)
          .select("id")
          .maybeSingle();
        if (error || !savedRow?.id) {
          summary.failed++;
          summary.failures.push({
            row: u.rec.index,
            title: u.row.title,
            reason: error?.message || "The database did not confirm that this row was updated",
            raw: u.rec.raw ?? null,
          });
        } else summary.updated++;
        done++;
      }
      await pushProgress(done, totalRows);
      await yieldToUI();
    }

    await pushProgress(totalRows, totalRows, true);

    if (runId) {
      await supabase
        .from("import_runs")
        .update({
          status: "completed",
          progress: 100,
          imported: summary.imported,
          updated: summary.updated,
          skipped: summary.skipped,
          failed: summary.failed,
          failures: summary.failures.map(({ row, title, reason }) => ({ row, title, reason })) as any,
          failed_rows: summary.failures.filter((f) => f.raw).map((f) => f.raw) as any,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
    }

    emit({ status: "completed", progress: 100, summary: { ...summary } });
    opts.onFinish?.(summary);
    return summary;
  } catch (e: any) {
    const message = e?.message || "Import failed";
    if (runId) {
      await supabase
        .from("import_runs")
        .update({
          status: "failed",
          error_message: message,
          imported: summary.imported,
          updated: summary.updated,
          skipped: summary.skipped,
          failed: summary.failed,
          failures: summary.failures.map(({ row, title, reason }) => ({ row, title, reason })) as any,
          failed_rows: summary.failures.filter((f) => f.raw).map((f) => f.raw) as any,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
    }
    emit({ status: "failed", error: message, summary: { ...summary } });
    return summary;
  }
}

export const failuresToCsv = (failures: { row: number; title: string; reason: string }[]) => {
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return ["row,title,error", ...failures.map((f) => [f.row, f.title, f.reason].map(esc).join(","))].join(
    "\n",
  );
};

export const downloadFile = (content: string, filename: string, mime = "text/csv;charset=utf-8") => {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
