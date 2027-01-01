import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, RefreshCw } from "lucide-react";
import { verdictMeta, VerdictKey } from "@/lib/verdict";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";

type Row = {
  id: string;
  from_number: string;
  profile_name: string | null;
  claim: string;
  message_type: string;
  verdict: string | null;
  confidence: number | null;
  status: string;
  error_message: string | null;
  created_at: string;
};

const statusTone: Record<string, string> = {
  answered: "bg-emerald-500/10 text-emerald-600",
  processing: "bg-amber-500/10 text-amber-600",
  clarification_requested: "bg-blue-500/10 text-blue-600",
  unsupported: "bg-muted text-muted-foreground",
  failed: "bg-destructive/10 text-destructive",
  received: "bg-muted text-muted-foreground",
};

/** Masks the middle of a phone number so full numbers are not exposed in the UI. */
const maskNumber = (n: string) =>
  n.length <= 6 ? n : `${n.slice(0, 4)}••••${n.slice(-3)}`;

const WhatsAppRequests = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await retryQuery(() =>
      supabase
        .from("whatsapp_requests")
        .select("id, from_number, profile_name, claim, message_type, verdict, confidence, status, error_message, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    );
    if (!error) setRows((data as Row[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeSync({
    channel: "admin-whatsapp-requests",
    tables: ["whatsapp_requests"],
    onChange: load,
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base">WhatsApp requests</CardTitle>
          <CardDescription>
            Last 100 claims received through the WhatsApp bot, with the verdict returned.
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
          <p className="text-sm text-muted-foreground py-6 text-center">
            No WhatsApp requests yet. Once the bot credentials are connected, incoming claims appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Received</TableHead>
                  <TableHead>Sender</TableHead>
                  <TableHead>Claim</TableHead>
                  <TableHead>Verdict</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const meta = r.verdict ? verdictMeta[r.verdict as VerdictKey] : null;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium">{r.profile_name ?? "—"}</div>
                        <div className="font-mono text-muted-foreground">{maskNumber(r.from_number)}</div>
                      </TableCell>
                      <TableCell className="max-w-[360px] text-sm">
                        <span className="line-clamp-2">{r.claim}</span>
                        {r.error_message && (
                          <span className="block text-xs text-destructive mt-1">{r.error_message}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {meta ? (
                          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${meta.chip}`}>
                            {meta.label}
                            {r.confidence != null ? ` · ${r.confidence}%` : ""}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-xs font-medium ${statusTone[r.status] ?? ""}`}
                        >
                          {r.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WhatsAppRequests;
