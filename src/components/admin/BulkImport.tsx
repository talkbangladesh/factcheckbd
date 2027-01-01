import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import {
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Download,
  X,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { verdictMeta } from "@/lib/verdict";
import { parseFile, ParsedRecord, SAMPLE_CSV, validateRecord } from "@/lib/bulkImport";
import ImportHistory from "@/components/admin/ImportHistory";
import {
  startImportJob,
  subscribeJob,
  resetJob,
  getJobState,
  JobState,
  JobSummary,
  failuresToCsv,
  downloadFile,
  hashFile,
  findPriorRunByHash,
} from "@/lib/importJob";

type DupeMode = "skip" | "update";

const BulkImport = ({
  onDone,
  userId,
  userEmail,
}: {
  onDone?: () => void;
  userId?: string;
  userEmail?: string | null;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [records, setRecords] = useState<ParsedRecord[]>([]);
  const [parsing, setParsing] = useState(false);
  const [dupeMode, setDupeMode] = useState<DupeMode>("skip");
  const [job, setJob] = useState<JobState>(getJobState());
  const [fileHash, setFileHash] = useState<string | null>(null);
  const [duplicateFile, setDuplicateFile] = useState<{ file_name: string; created_at: string; user_email: string | null } | null>(null);

  useEffect(() => {
    const unsub = subscribeJob(setJob);
    return () => {
      unsub();
    };
  }, []);

  const importing = job.status === "running";
  const progress = job.progress;
  const summary: JobSummary | null = job.status === "idle" ? null : job.summary;

  const valid = records.filter((r) => r.data);
  const invalid = records.filter((r) => !r.data);
  const warned = records.filter((r) => r.data && (r.warnings?.length ?? 0) > 0);


  const reset = () => {
    setRecords([]);
    setFileName("");
    setFileHash(null);
    setDuplicateFile(null);
    resetJob();
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = useCallback(async (file: File) => {
    const name = file.name.toLowerCase();
    if (!name.endsWith(".csv") && !name.endsWith(".json")) {
      toast.error("Only .csv and .json files are supported");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error("File too large (max 15MB)");
      return;
    }
    setParsing(true);
    resetJob();
    setDuplicateFile(null);
    try {
      const parsed = await parseFile(file);
      setRecords(parsed);
      setFileName(file.name);
      const hash = await hashFile(file);
      setFileHash(hash);
      const prior = await findPriorRunByHash(hash);
      if (prior) {
        setDuplicateFile(prior);
        toast.warning("This exact file was imported before — check the notice before running.");
      }
      toast.success(`Parsed ${parsed.length} records`);
    } catch (e: any) {
      toast.error(e?.message || "Could not read file");
      reset();
    } finally {
      setParsing(false);
    }
  }, []);

  const loadReprocess = useCallback((rows: Record<string, any>[], label: string) => {
    resetJob();
    setRecords(rows.map((r, i) => validateRecord(r ?? {}, i + 1)));
    setFileName(label);
    setFileHash(null);
    setDuplicateFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const runImport = () => {
    if (valid.length === 0) return toast.error("No valid records to import");
    toast.info("Import started in the background — you can keep working.");
    void startImportJob({
      records,
      fileName: fileName || "import",
      fileHash,
      dupeMode,
      userId,
      userEmail,
      onFinish: (s) => {
        const saved = s.imported + s.updated;
        if (saved > 0) {
          toast.success(`Import finished — ${s.imported} added, ${s.updated} updated`);
          onDone?.();
        } else if (s.failed > 0) {
          toast.error("Import finished without saving any records. Review the row errors below.");
        } else {
          toast.info("No records were saved — every valid row was already present.");
        }
      },
    });
  };

  const downloadErrors = () => {
    if (!summary?.failures.length) return;
    downloadFile(failuresToCsv(summary.failures), "import-errors.csv");
  };

  const reprocessFailed = () => {
    const rows = (summary?.failures ?? []).map((f) => f.raw).filter(Boolean) as Record<string, any>[];
    if (rows.length === 0) return toast.info("No re-runnable failed rows");
    loadReprocess(rows, `Reprocess of ${fileName}`);
    toast.success(`${rows.length} failed rows loaded — fix data or re-run directly`);
  };

  const downloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "factcheck-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="text-base">Bulk import (CSV / JSON)</CardTitle>
            <CardDescription>
              Upload 100+ fact-checks at once. Files are validated and previewed before anything is
              written.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-1.5" /> CSV template
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
          >
            {parsing ? (
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            ) : (
              <UploadCloud className="h-6 w-6 text-primary" />
            )}
            <p className="text-sm font-medium">
              {fileName || "Drop a .csv or .json file here, or click to browse"}
            </p>
            <p className="text-xs text-muted-foreground">
              Columns: title, claim, verdict, category, language, publication_date, sources,
              summary, article_content, tags, slug, status
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </div>

          {duplicateFile && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
              <strong>Possible re-upload.</strong> This exact file was already imported as “
              {duplicateFile.file_name}” on{" "}
              {new Date(duplicateFile.created_at).toLocaleString("en-GB")}
              {duplicateFile.user_email ? ` by ${duplicateFile.user_email}` : ""}. Duplicate rows
              will be skipped or updated based on your setting below.
            </div>
          )}

          {records.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="secondary">{records.length} records</Badge>
                <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10">
                  {valid.length} valid
                </Badge>
                {invalid.length > 0 && (
                  <Badge variant="destructive">{invalid.length} invalid</Badge>
                )}
                {warned.length > 0 && (
                  <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/10">
                    {warned.length} auto-corrected
                  </Badge>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <Label className="text-xs whitespace-nowrap">On duplicate</Label>
                  <Select value={dupeMode} onValueChange={(v) => setDupeMode(v as DupeMode)}>
                    <SelectTrigger className="h-8 w-[170px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="skip">Skip existing</SelectItem>
                      <SelectItem value="update">Update existing</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="sm" onClick={reset} disabled={importing}>
                    <X className="h-4 w-4 mr-1" /> Clear
                  </Button>
                  <Button onClick={runImport} disabled={importing || valid.length === 0}>
                    {importing ? (
                      <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4 mr-1.5" />
                    )}
                    Import {valid.length}
                  </Button>
                </div>
              </div>

              {(importing || job.status === "completed" || job.status === "failed") && (
                <div className="space-y-1">
                  <Progress value={progress} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {importing
                      ? `Importing in background… ${job.processed}/${job.total} rows (${progress}%) — you can switch tabs`
                      : job.status === "failed"
                      ? `Import stopped: ${job.error || "Database operation failed"}`
                      : `Completed — ${job.processed}/${job.total} rows`}
                  </p>
                </div>
              )}

              <div className="max-h-[420px] overflow-auto rounded-md border border-border">
                <Table>
                  <TableHeader className="sticky top-0 bg-background">
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Verdict</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Lang</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.slice(0, 200).map((r) => (
                      <TableRow key={r.index} className={r.data ? "" : "bg-destructive/5"}>
                        <TableCell className="text-xs text-muted-foreground">{r.index}</TableCell>
                        <TableCell className="max-w-[320px]">
                          <span className="block truncate font-medium">
                            {r.data?.title || String(r.raw?.title ?? "—")}
                          </span>
                          {!r.data && (
                            <span className="flex items-center gap-1 text-xs text-destructive mt-0.5">
                              <AlertCircle className="h-3 w-3" /> {r.errors.join("; ")}
                            </span>
                          )}
                          {r.data && (r.warnings?.length ?? 0) > 0 && (
                            <span className="flex items-center gap-1 text-xs text-amber-600 mt-0.5">
                              <AlertCircle className="h-3 w-3" /> {r.warnings!.join("; ")}
                            </span>
                          )}

                        </TableCell>
                        <TableCell className="text-xs">
                          {r.data ? verdictMeta[r.data.verdict]?.label : "—"}
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate text-xs">
                          {r.data?.category ?? "—"}
                        </TableCell>
                        <TableCell className="text-xs uppercase">{r.data?.language ?? "—"}</TableCell>
                        <TableCell className="text-xs">
                          {r.data ? (r.data.published ? "Published" : "Draft") : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {records.length > 200 && (
                  <p className="p-2 text-center text-xs text-muted-foreground">
                    Showing first 200 of {records.length} rows — all valid rows will be imported.
                  </p>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Import summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <SummaryStat label="Total" value={summary.total} />
              <SummaryStat label="Imported" value={summary.imported} tone="success" />
              <SummaryStat label="Updated" value={summary.updated} />
              <SummaryStat label="Skipped" value={summary.skipped} />
              <SummaryStat label="Failed" value={summary.failed} tone="destructive" />
            </div>
            {summary.failures.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={downloadErrors}>
                  <Download className="h-4 w-4 mr-1.5" /> Download error report
                </Button>
                <Button variant="outline" size="sm" onClick={reprocessFailed} disabled={importing}>
                  <RotateCcw className="h-4 w-4 mr-1.5" /> Reprocess failed rows
                </Button>
              </div>
            )}
            {summary.failures.length > 0 && (
              <div className="max-h-[240px] overflow-auto rounded-md border border-border">
                <Table>
                  <TableHeader className="sticky top-0 bg-background">
                    <TableRow>
                      <TableHead className="w-12">Row</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.failures.map((f, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs">{f.row}</TableCell>
                        <TableCell className="max-w-[240px] truncate text-xs">{f.title}</TableCell>
                        <TableCell className="text-xs text-destructive">{f.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ImportHistory onReprocess={loadReprocess} />
    </div>
  );
};

const SummaryStat = ({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "success" | "destructive";
}) => (
  <div className="rounded-lg border border-border p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p
      className={`text-xl font-bold ${
        tone === "success"
          ? "text-emerald-600"
          : tone === "destructive"
          ? "text-destructive"
          : "text-foreground"
      }`}
    >
      {value}
    </p>
  </div>
);

export default BulkImport;