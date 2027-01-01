import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SyncStatus = "connecting" | "live" | "retrying" | "offline";

interface Options {
  /** Unique channel name. */
  channel: string;
  /** Tables in the public schema to watch. */
  tables: string[];
  /** Called on first mount and on every change event (debounced). */
  onChange: () => void | Promise<void>;
  /** Debounce window for burst updates (e.g. bulk publish). */
  debounceMs?: number;
}

/**
 * Shared realtime subscription with connection state, last sync time and
 * automatic reconnect/backoff. Used by every public listing and by the admin
 * publishing status indicator.
 */
export function useRealtimeSync({ channel, tables, onChange, debounceMs = 250 }: Options) {
  const [status, setStatus] = useState<SyncStatus>("connecting");
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [retries, setRetries] = useState(0);

  const cbRef = useRef(onChange);
  cbRef.current = onChange;
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const retryRef = useRef<ReturnType<typeof setTimeout>>();
  const attemptRef = useRef(0);

  const run = useCallback(async () => {
    await cbRef.current();
    setLastSync(new Date());
  }, []);

  const tableKey = tables.join(",");

  useEffect(() => {
    let disposed = false;
    let active: ReturnType<typeof supabase.channel> | null = null;

    const schedule = () => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (!disposed) void run();
      }, debounceMs);
    };

    const connect = () => {
      if (disposed) return;
      const suffix = attemptRef.current ? `-r${attemptRef.current}` : "";
      const ch = supabase.channel(`${channel}${suffix}`);
      tableKey.split(",").forEach((table) => {
        ch.on("postgres_changes", { event: "*", schema: "public", table }, schedule);
      });
      ch.subscribe((s) => {
        if (disposed) return;
        if (s === "SUBSCRIBED") {
          attemptRef.current = 0;
          setRetries(0);
          setStatus("live");
          void run();
        } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") {
          setStatus(attemptRef.current >= 5 ? "offline" : "retrying");
          if (attemptRef.current < 5) {
            const delay = Math.min(1000 * 2 ** attemptRef.current, 15000);
            attemptRef.current += 1;
            setRetries(attemptRef.current);
            clearTimeout(retryRef.current);
            retryRef.current = setTimeout(() => {
              if (disposed) return;
              if (active) supabase.removeChannel(active);
              connect();
            }, delay);
          }
        }
      });
      active = ch;
    };

    void run();
    connect();

    return () => {
      disposed = true;
      clearTimeout(timerRef.current);
      clearTimeout(retryRef.current);
      if (active) supabase.removeChannel(active);
    };
  }, [channel, tableKey, debounceMs, run]);

  return { status, lastSync, retries, refresh: run };
}