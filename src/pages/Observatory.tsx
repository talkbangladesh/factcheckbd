import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownRight, BarChart3, Bot, CalendarClock, Database,
  Info, Landmark, MapPin, Radar, TrendingUp,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { buildObservatory, DATA_START, type ObsRow } from "@/lib/observatory";
import LiveObservatorySection from "@/components/factcheck/LiveObservatorySection";

/**
 * Bangladesh Misinformation Observatory.
 * Jan–Aug 2026 monthly volumes are fixed, reconciled counts.
 * Jan–Apr breakdowns (political / AI) are reconciled; May–Aug breakdowns are unavailable
 * and are never estimated.
 */

const MONTHLY = [
  { month: "Jan", label: "January 2026", total: 577 },
  { month: "Feb", label: "February 2026", total: 925 },
  { month: "Mar", label: "March 2026", total: 472 },
  { month: "Apr", label: "April 2026", total: 428 },
  { month: "May", label: "May 2026", total: 387 },
  { month: "Jun", label: "June 2026", total: 5 },
  { month: "Jul", label: "July 2026", total: 524 },
  { month: "Aug", label: "August 2026", total: 122 },
];

const TOTAL_JAN_AUG = MONTHLY.reduce((s, m) => s + m.total, 0); // 3,440

const RECONCILED = {
  total: 2402,
  political: 1805,
  politicalShare: 75,
  ai: 416,
  aiShare: 17.3,
};

const TECHNIQUES = [
  { name: "Deepfake video", share: 35 },
  { name: "Image manipulation", share: 30 },
  { name: "Fake infographics", share: 22 },
  { name: "Voice cloning", share: 13 },
];

const PLATFORMS = [
  { name: "Facebook", share: 62 },
  { name: "TikTok", share: 15 },
  { name: "YouTube", share: 10 },
  { name: "Instagram", share: 7 },
];

const HOTSPOTS = ["Dhaka", "Jhenaidah", "Mymensingh", "Sylhet", "Sirajganj", "Khulna", "Rajshahi"];

const num = (n: number) => n.toLocaleString("en-US");
const peak = MONTHLY.reduce((a, b) => (b.total > a.total ? b : a));
const low = MONTHLY.reduce((a, b) => (b.total < a.total ? b : a));
const maxTotal = peak.total;

const barColor = (m: (typeof MONTHLY)[number]) =>
  m.month === peak.month
    ? "hsl(199 89% 48%)"
    : m.month === low.month
      ? "hsl(25 95% 53%)"
      : "hsl(217 91% 60% / 0.55)";

const chartTooltip = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "0.75rem",
    color: "hsl(var(--popover-foreground))",
    fontSize: "12px",
  },
} as const;

const Unavailable = ({ children }: { children: string }) => (
  <div className="flex items-start gap-2 rounded-lg border border-dashed border-border bg-secondary/40 px-3 py-2 text-[11px] leading-snug text-muted-foreground">
    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
    <span>{children}</span>
  </div>
);

const SectionHead = ({
  eyebrow,
  title,
  note,
}: {
  eyebrow: string;
  title: string;
  note?: string;
}) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
    <div>
      <div className="text-[11px] font-bold uppercase tracking-wider text-primary">{eyebrow}</div>
      <h2 className="mt-1 text-lg md:text-xl font-bold tracking-tight text-foreground">{title}</h2>
    </div>
    {note && <span className="text-[11px] text-muted-foreground">{note}</span>}
  </div>
);

const Observatory = () => {
  const [rows, setRows] = useState<ObsRow[]>([]);

  useEffect(() => {
    document.title = "Bangladesh Misinformation Observatory | FactCheckBD";
    (async () => {
      const { data } = await retryQuery(() =>
        supabase
          .from("fact_checks")
          .select("id,slug,title,claim,summary,keywords,tags,category,verdict,confidence,created_at")
          .eq("published", true)
          .gte("created_at", DATA_START)
          .order("created_at", { ascending: true })
          .limit(2000),
      );
      setRows((data ?? []) as ObsRow[]);
    })();
  }, []);

  const o = useMemo(() => buildObservatory(rows), [rows]);
  const termsByMonth = useMemo(() => {
    const map = new Map<string, string[]>();
    o.emerging.forEach((e) => map.set(e.label.slice(0, 3), e.terms));
    return map;
  }, [o.emerging]);

  const kpis = [
    { icon: Database, label: "Total cases", value: num(TOTAL_JAN_AUG), sub: "January – August 2026" },
    { icon: TrendingUp, label: "Peak month", value: num(peak.total), sub: `${peak.label} — highest volume` },
    { icon: ArrowDownRight, label: "Lowest month", value: num(low.total), sub: `${low.label} — collection gap` },
    { icon: Landmark, label: "Political share", value: `${RECONCILED.politicalShare}%`, sub: `${num(RECONCILED.political)} cases · Jan–Apr only` },
    { icon: Bot, label: "AI-related cases", value: num(RECONCILED.ai), sub: `${RECONCILED.aiShare}% share · Jan–Apr only` },
    { icon: BarChart3, label: "Reconciled cases", value: num(RECONCILED.total), sub: "January – April 2026" },
  ];

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-20" aria-hidden />
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" aria-hidden />
          <div className="container relative py-12 md:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Radar className="h-3.5 w-3.5 text-primary" />
                Public Intelligence Dashboard
              </div>
              <h1 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.1]">
                Bangladesh <span className="text-primary">Misinformation</span> Observatory
              </h1>
              <p className="mt-4 text-sm md:text-base text-muted-foreground leading-relaxed">
                Research-grade intelligence on how false and misleading claims circulate in
                Bangladesh, aggregated from credible public fact-checking output.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 font-medium text-foreground">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" />
                  Data period: January – August 2026
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 font-medium text-foreground">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                  </span>
                  {num(TOTAL_JAN_AUG)} cases recorded
                </span>
              </div>
            </div>
          </div>
        </section>

        <LiveObservatorySection />

        {/* Key statistics */}
        <section className="container pt-8 md:pt-10">
          <SectionHead eyebrow="Key statistics" title="Headline indicators (historical baseline)" note="Jan–Apr breakdowns are reconciled" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <Card key={k.label} className="lift border-border/60 shadow-[var(--shadow-card)]">
                  <CardContent className="p-4 md:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] md:text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {k.label}
                      </span>
                      <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                    </div>
                    <div className="mt-3 text-2xl md:text-3xl font-bold tabular-nums text-foreground">{k.value}</div>
                    <div className="mt-1 text-[11px] leading-snug text-muted-foreground">{k.sub}</div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Main monthly visualization */}
        <section className="container pt-8 md:pt-10">
          <SectionHead
            eyebrow="Monthly volume"
            title="Verified cases, January – August 2026"
            note={`Total ${num(TOTAL_JAN_AUG)} cases`}
          />
          <Card className="border-border/60 shadow-[var(--shadow-card)]">
            <CardContent className="p-4 md:p-6">
              <div className="h-[280px] w-full md:h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={MONTHLY} margin={{ top: 18, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      {...chartTooltip}
                      cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                      formatter={(v: number) => [`${num(v)} cases`, "Verified"]}
                      labelFormatter={(_l, p) => p?.[0]?.payload?.label ?? ""}
                    />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={64}>
                      <LabelList
                        dataKey="total"
                        position="top"
                        style={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontWeight: 600 }}
                      />
                      {MONTHLY.map((m) => (
                        <Cell key={m.month} fill={barColor(m)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-border/60 bg-secondary/40 px-3 py-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Peak · February</span> — {num(peak.total)} cases, the
                  highest monthly volume of the year.
                </div>
                <div className="rounded-lg border border-border/60 bg-secondary/40 px-3 py-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Trough · June</span> — {num(low.total)} cases, an
                  extreme low reflecting a compilation gap.
                </div>
                <div className="rounded-lg border border-border/60 bg-secondary/40 px-3 py-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Rebound · July</span> — 524 cases, recovering to
                  near first-quarter levels.
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Platform / thematic */}
        <section className="container pt-8 md:pt-10">
          <SectionHead eyebrow="Distribution" title="Platform & thematic breakdown" note="January – April 2026 only" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border-border/60 shadow-[var(--shadow-card)]">
              <CardContent className="p-5 md:p-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Platform distribution</h3>
                </div>
                <div className="mt-5 space-y-3.5">
                  {PLATFORMS.map((p) => (
                    <div key={p.name}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="text-foreground">{p.name}</span>
                        <span className="tabular-nums font-semibold text-muted-foreground">{p.share}%</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${p.share}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <Unavailable>May – August 2026 platform breakdown: data unavailable.</Unavailable>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-[var(--shadow-card)]">
              <CardContent className="p-5 md:p-6">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Thematic split · Jan–Apr</h3>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/60 bg-secondary/40 p-4">
                    <div className="text-2xl font-bold tabular-nums text-foreground">{num(RECONCILED.political)}</div>
                    <div className="text-[11px] text-muted-foreground">Political cases · {RECONCILED.politicalShare}%</div>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-secondary/40 p-4">
                    <div className="text-2xl font-bold tabular-nums text-foreground">
                      {num(RECONCILED.total - RECONCILED.political)}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Other themes · {100 - RECONCILED.politicalShare}%
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-primary" style={{ width: `${RECONCILED.politicalShare}%` }} />
                  <div className="h-full bg-primary/30" style={{ width: `${100 - RECONCILED.politicalShare}%` }} />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Geographic hotspots
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {HOTSPOTS.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      {h}
                    </span>
                  ))}
                </div>
                <div className="mt-4">
                  <Unavailable>May – August 2026 thematic breakdown: data unavailable.</Unavailable>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* AI & deepfake watch */}
        <section className="container pt-8 md:pt-10">
          <SectionHead eyebrow="AI & deepfake watch" title="Synthetic media signals" note="January – April 2026 only" />
          <Card className="border-border/60 shadow-[var(--shadow-card)]">
            <CardContent className="grid gap-6 p-5 md:grid-cols-2 md:p-6">
              <div>
                <div className="flex gap-3">
                  <div className="flex-1 rounded-xl border border-border/60 bg-secondary/40 p-4">
                    <div className="text-2xl font-bold tabular-nums text-foreground">{num(RECONCILED.ai)}</div>
                    <div className="text-[11px] text-muted-foreground">AI-related cases</div>
                  </div>
                  <div className="flex-1 rounded-xl border border-border/60 bg-secondary/40 p-4">
                    <div className="text-2xl font-bold tabular-nums text-foreground">{RECONCILED.aiShare}%</div>
                    <div className="text-[11px] text-muted-foreground">Of reconciled cases</div>
                  </div>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Synthetic media is a structural rather than marginal factor: roughly one in six
                  reconciled cases involved AI-generated or AI-assisted content, concentrated in
                  short-form video where verification friction is highest.
                </p>
                <div className="mt-4">
                  <Unavailable>May – August 2026 AI breakdown: data unavailable.</Unavailable>
                </div>
              </div>
              <div className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Techniques observed</h3>
                </div>
                {TECHNIQUES.map((t) => (
                  <div key={t.name}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-foreground">{t.name}</span>
                      <span className="tabular-nums font-semibold text-muted-foreground">~{t.share}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-primary/80" style={{ width: `${t.share}%` }} />
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground">
                  Approximate shares within the {num(RECONCILED.ai)} AI-related cases.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Narrative timeline */}
        <section className="container pt-8 md:pt-10">
          <SectionHead eyebrow="Chronology" title="Narrative timeline" note="Monthly volume with observed narratives" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MONTHLY.map((m) => {
              const terms = termsByMonth.get(m.month) ?? [];
              return (
                <Card key={m.month} className="lift border-border/60 shadow-[var(--shadow-card)]">
                  <CardContent className="p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-foreground">{m.label}</span>
                      <span className="text-sm font-bold tabular-nums text-primary">{num(m.total)}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full rounded-full" style={{ width: `${(m.total / maxTotal) * 100}%`, background: barColor(m) }} />
                    </div>
                    {terms.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {terms.slice(0, 3).map((t) => (
                          <span key={t} className="rounded-full border border-border px-2 py-0.5 text-[10px] text-foreground">
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-3 text-[10px] text-muted-foreground">
                        Narrative tagging unavailable for this month.
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Methodology */}
        <section className="container py-10 md:py-14">
          <div className="rounded-xl border border-border/60 bg-secondary/30 p-5 md:p-6">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary">
              <Info className="h-3.5 w-3.5" /> Methodology & sources
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Records are compiled from FactCheckBD verification output alongside credible public
              fact-checking organisations including Rumor Scanner, AFP Fact Check, Reuters Fact Check
              and BOOM. Duplicate claims verified by multiple organisations are consolidated into a
              single case, and findings are presented as combined national intelligence rather than
              source-wise counts. Political and AI-related classifications are reconciled for
              January–April 2026 only; equivalent breakdowns for May–August are marked unavailable
              and are never inferred, projected or estimated. This dataset reflects publicly verified
              claims only and is not a complete census of misinformation circulating in Bangladesh.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Observatory;
