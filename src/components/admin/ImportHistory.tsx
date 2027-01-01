import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, RefreshCw, RotateCcw, History, Loader2 } from "lucide-react";
import { failuresToCsv, downloadFile } from "@/lib/importJob";
import { toast } from "sonner";

export type ImportRun = {
  id: string;
  user_email: string | null;
  file_name: string;
  file_type: string | null;
  dupe_mode: string;
  status: string;
  progress: number;
  total_rows: number;
  imported: number;
  updated: number;
  skipped: number;
  failed: number;
  failures: any;
  failed_rows: any;
  error_message: string | null;
  created_at: string;
  finished_at: string | null;
};

const statusTone: Record<string, string> = {
  running: "bg-blue-500/10 text-blue-600",
  completed: "bg-emerald-500/10 text-emerald-600",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
};

const ImportHistory = ({
  onReprocess,
}: {
  onReprocess?: (rows: Record<string, any>[], label: string) => void;
}) => {
  const [runs, setRuns] = useState<ImportRun[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("import_runs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    setRuns((data as any as ImportRun[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel("import-runs-history")
      .on("postgres_changes", { event: "*", schema: "public", table: "import_runs" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const downloadReport = (run: ImportRun) => {
    const failures = Array.isArray(run.failures) ? run.failures : [];
    if (failures.length === 0) return toast.info("No errors in this run");
    downloadFile(failuresToCsv(failures), `import-errors-${run.id.slice(0, 8)}.csv`);
  };

  const reprocess = (run: ImportRun) => {
    const rows = Array.isArray(run.failed_rows) ? run.failed_rows : [];
    if (rows.length === 0) return toast.info("No re-runnable failed rows stored for this run");
    onReprocess?.(rows, `Reprocess of ${run.file_name}`);
    toast.success(`${rows.length} failed rows loaded for reprocessing`);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" /> Import history &amp; audit log
          </CardTitle>
          <CardDescription>
            Every bulk import run — who uploaded it, the file, row counts, and a downloadable error
            report.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </Button>
      </CardHeader>
      <CardContent>
        {runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No imports yet.</p>
        ) : (
          <div className="max-h-[420px] overflow-auto rounded-md border border-border">
            <Table>
              <TableHeader className="sticky top-0 bg-background">
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Rows</TableHead>
                  <TableHead className="text-right">Added</TableHead>
                  <TableHead className="text-right">Upd</TableHead>
                  <TableHead className="text-right">Skip</TableHead>
                  <TableHead className="text-right">Fail</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs whitespace-nowrap">
                      {new Date(r.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs font-medium">
                      {r.file_name}
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate text-xs">
                      {r.user_email ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${statusTone[r.status] ?? ""} hover:bg-transparent`}>
                        {r.status === "running" ? `${r.progress}%` : r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs">{r.total_rows}</TableCell>
                    <TableCell className="text-right text-xs text-emerald-600">
                      {r.imported}
                    </TableCell>
                    <TableCell className="text-right text-xs">{r.updated}</TableCell>
                    <TableCell className="text-right text-xs">{r.skipped}</TableCell>
                    <TableCell className="text-right text-xs text-destructive">{r.failed}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Download error report"
                        onClick={() => downloadReport(r)}
                        disabled={r.failed === 0}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Re-run failed rows"
                        onClick={() => reprocess(r)}
                        disabled={
                          !Array.isArray(r.failed_rows) || r.failed_rows.length === 0
                        }
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ImportHistory;
