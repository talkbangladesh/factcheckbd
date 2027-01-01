import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { CheckCircle2, ExternalLink, Eye, Loader2, Pencil, RefreshCw, XCircle } from "lucide-react";
import FactCheckEditDialog from "./FactCheckEditDialog";

type Status = "PENDING" | "IN_REVIEW" | "RESOLVED" | "DISMISSED";

const statusTone: Record<Status, string> = {
  PENDING: "bg-amber-500/10 text-amber-600",
  IN_REVIEW: "bg-primary/10 text-primary",
  RESOLVED: "bg-emerald-500/10 text-emerald-600",
  DISMISSED: "bg-muted text-muted-foreground",
};

const ReviewRequests = ({ onUpdated }: { onUpdated?: () => void }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | Status>("ALL");
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await retryQuery(() =>
      supabase
        .from("review_requests")
        .select("*, fact_checks(id, title, slug, verdict)")
        .order("created_at", { ascending: false })
        .limit(200),
    );
    if (error) toast.error(error.message);
    setRows(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "ALL" ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter],
  );

  const setStatus = async (id: string, status: Status) => {
    const { error } = await retryQuery(() =>
      supabase.from("review_requests").update({ status }).eq("id", id),
    );
    if (error) return toast.error(error.message);
    toast.success(`Marked ${status.replace("_", " ").toLowerCase()}`);
    load();
    onUpdated?.();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <CardTitle className="text-base">Review requests</CardTitle>
          <CardDescription>User-submitted re-check requests and their status.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="IN_REVIEW">In review</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
              <SelectItem value="DISMISSED">Dismissed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No review requests.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Post title</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Proof</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="max-w-[220px] truncate font-medium">
                      {r.fact_checks?.title ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[280px] text-sm text-muted-foreground">
                      <span className="line-clamp-3">{r.user_reason}</span>
                      {r.user_email && (
                        <span className="mt-1 block font-mono text-xs">{r.user_email}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {(r.proof_links ?? []).length === 0
                        ? "—"
                        : (r.proof_links as string[]).map((l, i) => (
                            <a
                              key={i}
                              href={l}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-[160px] items-center gap-1 truncate text-primary hover:underline"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              {l}
                            </a>
                          ))}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={statusTone[r.status as Status]}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStatus(r.id, "IN_REVIEW")}
                          disabled={r.status === "IN_REVIEW"}
                        >
                          <Eye className="h-4 w-4 mr-1" /> In review
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!r.fact_checks?.id}
                          onClick={() => {
                            setEditId(r.fact_checks?.id ?? null);
                            setResolvingId(r.id);
                            setOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4 mr-1" /> Resolve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStatus(r.id, "DISMISSED")}
                          disabled={r.status === "DISMISSED"}
                        >
                          <XCircle className="h-4 w-4 mr-1 text-destructive" /> Dismiss
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <FactCheckEditDialog
        factCheckId={editId}
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setResolvingId(null);
        }}
        onSaved={async () => {
          if (resolvingId) await setStatus(resolvingId, "RESOLVED");
          setResolvingId(null);
        }}
      />
    </Card>
  );
};

export default ReviewRequests;