import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, Pencil, RefreshCw } from "lucide-react";
import FactCheckEditDialog from "./FactCheckEditDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { verdictMeta, VerdictKey } from "@/lib/verdict";

const quickVerdicts: VerdictKey[] = ["true", "false", "misleading", "partially_true"];

const UnverifiedQueue = ({ onUpdated }: { onUpdated?: () => void }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await retryQuery(() =>
      supabase
        .from("fact_checks")
        .select("id, title, category, language, published, created_at")
        .eq("verdict", "unverified")
        .order("created_at", { ascending: false })
        .limit(200),
    );
    setRows(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setVerdict = async (id: string, verdict: VerdictKey) => {
    setSavingId(id);
    const { error } = await retryQuery(() =>
      supabase.from("fact_checks").update({ verdict, published: true }).eq("id", id),
    );
    setSavingId(null);
    if (error) return toast.error(error.message);
    toast.success(`Verdict set to ${verdictMeta[verdict].label}`);
    setRows((prev) => prev.filter((r) => r.id !== id));
    onUpdated?.();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base">Unverified queue</CardTitle>
          <CardDescription>
            Fact-checks still marked unverified — update the verdict and republish.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No unverified fact-checks. 🎉
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="max-w-[340px] truncate font-medium">{r.title}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.category ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Select
                          disabled={savingId === r.id}
                          onValueChange={(v) => setVerdict(r.id, v as VerdictKey)}
                        >
                          <SelectTrigger className="h-9 w-[170px]">
                            <SelectValue placeholder="Set verdict" />
                          </SelectTrigger>
                          <SelectContent>
                            {quickVerdicts.map((k) => (
                              <SelectItem key={k} value={k}>
                                {verdictMeta[k].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditId(r.id);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4 mr-1.5" /> Edit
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
        onOpenChange={setOpen}
        onSaved={() => {
          load();
          onUpdated?.();
        }}
      />
    </Card>
  );
};

export default UnverifiedQueue;