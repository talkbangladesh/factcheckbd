import { useCallback, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, ArrowDownRight, ArrowUpRight, LayoutGrid, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { verdictMeta, type VerdictKey } from "@/lib/verdict";
import type { ObsRow } from "@/lib/observatory";
import { buildLiveObservatory } from "@/lib/liveObservatory";

/**
 * Live section of the Observatory: every published fact-check (AI search,
 * bots, admin manual post, bulk upload) is aggregated month-wise and
 * category-wise in real time.
 */

const SERIES = [
  "hsl(217 91% 60%)",
  "hsl(199 89% 48%)",
  "hsl(25 95% 53%)",
  "hsl(142 71% 45%)",
  "hsl(280 65% 60%)",
  "hsl(215 16% 55%)",
];

const num = (n: number) => n.toLocaleString("en-US");

const tooltipStyle = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "0.75rem",
    color: "hsl(var(--popover-foreground))",
    fontSize: "12px",
  },
} as const;

const LiveObservatorySection = () => {
  const [rows, setRows] = useState<ObsRow[]>([]);

  const load = useCallback(async () => {
    const { data } = await retryQuery(() =>
      supabase
        .from("fact_checks")
        .select("id,slug,title,claim,summary,keywords,tags,category,verdict,confidence,created_at")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(5000),
    );
    setRows((data ?? []) as ObsRow[]);
  }, []);

  const { status, lastSync, refresh } = useRealtimeSync({
    channel: "observatory-live",
    tables: ["fact_checks"],
    onChange: load,
  });

  const o = useMemo(() => buildLiveObservatory(rows), [rows]);

  const topCats = useMemo(() => o.categories.slice(0, 5).map((c) => c.name), [o.categories]);
  const otherCats = useMemo(() => o.categories.slice(5).map((c) => c.name), [o.categories]);

  const chartData = useMemo(
    () =>
      o.months.slice(-12).map((m) => {
        const row: Record<string, string | number> = { month: m.short, label: m.label };
        topCats.forEach((c) => {
          row[c] = m.categories[c] ?? 0;
        });
        const other = otherCats.reduce((s, c) => s + (m.categories[c] ?? 0), 0);
        if (otherCats.length) row.Other = other;
        return row;
      }),
    [o.months, topCats, otherCats],
  );

  const keys = otherCats.length ? [...topCats, "Other"] : topCats;

  const statusLabel =
    status === "live" ? "Live" : status === "connecting" ? "Connecting" : status === "retrying" ? "Reconnecting" : "Offline";

  return (
    <section className="container pt-8 md:pt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-primary">Live index</div>
          <h2 className="mt-1 text-lg md:text-xl font-bold tracking-tight text-foreground">
            Real-time month &amp; category tracker
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 font-medium">
            <span className="relative flex h-2 w-2">
              {status === "live" && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-70" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  status === "live" ? "bg-success" : status === "offline" ? "bg-destructive" : "bg-warning"
                }`}
              />
            </span>
            {statusLabel}
            {lastSync && ` · ${lastSync.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            aria-label="Refresh live data"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 font-medium hover:text-foreground"
          >
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
      </div>

      {o.total === 0 ? (
        <Card className="border-border/60">
          <CardContent className="p-6 text-sm text-muted-foreground">
            No published fact-checks yet. Verdicts appear here the moment they are published.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="lift border-border/60 shadow-[var(--shadow-card)]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Published on platform
                  </span>
                  <Activity className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="mt-3 text-2xl md:text-3xl font-bold tabular-nums text-foreground">{num(o.total)}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">All sources · updates instantly</div>
              </CardContent>
            </Card>

            <Card className="lift border-border/60 shadow-[var(--shadow-card)]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    This month
                  </span>
                  {o.momChange !== null && o.momChange < 0 ? (
                    <ArrowDownRight className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                  )}
                </div>
                <div className="mt-3 text-2xl md:text-3xl font-bold tabular-nums text-foreground">
                  {num(o.currentMonth?.total ?? 0)}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {o.currentMonth?.label ?? "—"}
                  {o.momChange !== null && ` · ${o.momChange > 0 ? "+" : ""}${o.momChange}% vs last month`}
                </div>
              </CardContent>
            </Card>

            <Card className="lift border-border/60 shadow-[var(--shadow-card)]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Top category
                  </span>
                  <LayoutGrid className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="mt-3 text-base md:text-lg font-bold leading-tight text-foreground line-clamp-2">
                  {o.topCategory?.name ?? "—"}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {num(o.topCategory?.count ?? 0)} cases · {o.topCategory?.share ?? 0}% of total
                </div>
              </CardContent>
            </Card>

            <Card className="lift border-border/60 shadow-[var(--shadow-card)]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    False / misleading
                  </span>
                  <Activity className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="mt-3 text-2xl md:text-3xl font-bold tabular-nums text-foreground">{o.falseRate}%</div>
                <div className="mt-1 text-[11px] text-muted-foreground">Share of all published verdicts</div>
              </CardContent>
            </Card>
          </div>

          {/* Month × category stacked chart */}
          <Card className="border-border/60 shadow-[var(--shadow-card)]">
            <CardContent className="p-4 md:p-6">
              <h3 className="text-sm font-semibold text-foreground">Month-wise volume by category</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Last {chartData.length} month{chartData.length === 1 ? "" : "s"} of published verifications.
              </p>
              <div className="mt-4 h-[300px] w-full md:h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      {...tooltipStyle}
                      cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                      labelFormatter={(_l, p) => (p?.[0]?.payload?.label as string) ?? ""}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    {keys.map((k, i) => (
                      <Bar
                        key={k}
                        dataKey={k}
                        stackId="cat"
                        fill={SERIES[i % SERIES.length]}
                        radius={i === keys.length - 1 ? [6, 6, 0, 0] : undefined}
                        maxBarSize={64}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Category table */}
          <Card className="border-border/60 shadow-[var(--shadow-card)]">
            <CardContent className="p-4 md:p-6">
              <h3 className="text-sm font-semibold text-foreground">Category-wise breakdown</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 text-left font-semibold">Category</th>
                      <th className="py-2 text-right font-semibold">Cases</th>
                      <th className="py-2 text-right font-semibold">Share</th>
                      <th className="py-2 text-right font-semibold">False rate</th>
                      <th className="py-2 text-right font-semibold">This month</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.categories.map((c) => (
                      <tr key={c.name} className="border-b border-border/50 last:border-0">
                        <td className="py-2.5 pr-3 text-foreground">{c.name}</td>
                        <td className="py-2.5 text-right tabular-nums text-foreground">{num(c.count)}</td>
                        <td className="py-2.5 text-right tabular-nums text-muted-foreground">{c.share}%</td>
                        <td className="py-2.5 text-right tabular-nums text-muted-foreground">{c.falseRate}%</td>
                        <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                          {num(o.currentMonth ? (c.months[o.currentMonth.month] ?? 0) : 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Verdict split */}
          <Card className="border-border/60 shadow-[var(--shadow-card)]">
            <CardContent className="p-4 md:p-6">
              <h3 className="text-sm font-semibold text-foreground">Verdict distribution</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {(["true", "false", "misleading", "partially_true", "unverified"] as VerdictKey[]).map((v) => {
                  const count = o.verdictCounts[v] ?? 0;
                  return (
                    <div key={v} className={`${verdictMeta[v].bg} rounded-xl border-2 p-3`}>
                      <div className="text-xl font-bold tabular-nums text-foreground">{num(count)}</div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">{verdictMeta[v].label}</div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </section>
  );
};

export default LiveObservatorySection;
