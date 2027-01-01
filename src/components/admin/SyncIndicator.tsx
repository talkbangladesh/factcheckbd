import { Loader2, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SyncStatus } from "@/hooks/useRealtimeSync";

interface Props {
  status: SyncStatus;
  lastSync: Date | null;
  retries: number;
  onRefresh: () => void;
}

const SyncIndicator = ({ status, lastSync, retries, onRefresh }: Props) => {
  const tone =
    status === "live"
      ? "text-emerald-600 bg-emerald-500/10 border-emerald-500/20"
      : status === "offline"
        ? "text-destructive bg-destructive/10 border-destructive/20"
        : "text-amber-600 bg-amber-500/10 border-amber-500/20";

  const label =
    status === "live"
      ? "Live sync active"
      : status === "connecting"
        ? "Connecting…"
        : status === "retrying"
          ? `Reconnecting (attempt ${retries})`
          : "Offline — realtime disconnected";

  const Icon = status === "live" ? Wifi : status === "offline" ? WifiOff : Loader2;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${tone}`}
      role="status"
      aria-live="polite"
    >
      <Icon className={`h-3.5 w-3.5 ${status === "live" || status === "offline" ? "" : "animate-spin"}`} />
      <span>{label}</span>
      {lastSync && (
        <span className="text-muted-foreground">
          · synced {lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="h-5 w-5 -mr-1.5"
        onClick={onRefresh}
        aria-label="Sync now"
      >
        <RefreshCw className="h-3 w-3" />
      </Button>
    </div>
  );
};

export default SyncIndicator;