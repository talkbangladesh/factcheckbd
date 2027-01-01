import type { VerdictKey } from "@/lib/verdict";
import type { ObsRow } from "@/lib/observatory";
import { MISLEADING_VERDICTS, monthKey, monthLabel } from "@/lib/observatory";

/**
 * Live observatory aggregation.
 *
 * Every published fact-check — AI search, Telegram/Messenger bot, admin manual
 * post or bulk upload — feeds this the moment it lands, so month-wise and
 * category-wise figures stay current with no manual step.
 */

export const UNCATEGORISED = "Uncategorised";

export interface LiveMonth {
  month: string;
  label: string;
  short: string;
  total: number;
  misleading: number;
  /** category -> count for this month */
  categories: Record<string, number>;
}

export interface LiveCategory {
  name: string;
  count: number;
  share: number;
  misleading: number;
  falseRate: number;
  lastSeen: string;
  /** month key -> count */
  months: Record<string, number>;
}

export interface LiveObservatory {
  total: number;
  lastUpdated: string | null;
  months: LiveMonth[];
  categories: LiveCategory[];
  verdictCounts: Record<string, number>;
  falseRate: number;
  currentMonth: LiveMonth | null;
  previousMonth: LiveMonth | null;
  momChange: number | null;
  topCategory: LiveCategory | null;
}

const cat = (r: ObsRow) => (r.category?.trim() ? r.category.trim() : UNCATEGORISED);

export function buildLiveObservatory(all: ObsRow[]): LiveObservatory {
  const rows = [...all].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const total = rows.length;

  const empty: LiveObservatory = {
    total: 0, lastUpdated: null, months: [], categories: [], verdictCounts: {},
    falseRate: 0, currentMonth: null, previousMonth: null, momChange: null, topCategory: null,
  };
  if (!total) return empty;

  const verdictCounts: Record<string, number> = {};
  const mMap = new Map<string, LiveMonth>();
  const cMap = new Map<string, LiveCategory>();

  rows.forEach((r) => {
    const v = r.verdict as VerdictKey;
    verdictCounts[v] = (verdictCounts[v] ?? 0) + 1;
    const isMis = MISLEADING_VERDICTS.includes(v);
    const k = monthKey(r.created_at);
    const c = cat(r);

    const m =
      mMap.get(k) ??
      { month: k, label: monthLabel(k), short: monthLabel(k).split(" ")[0], total: 0, misleading: 0, categories: {} };
    m.total += 1;
    if (isMis) m.misleading += 1;
    m.categories[c] = (m.categories[c] ?? 0) + 1;
    mMap.set(k, m);

    const e =
      cMap.get(c) ??
      { name: c, count: 0, share: 0, misleading: 0, falseRate: 0, lastSeen: r.created_at, months: {} };
    e.count += 1;
    if (isMis) e.misleading += 1;
    e.lastSeen = r.created_at;
    e.months[k] = (e.months[k] ?? 0) + 1;
    cMap.set(c, e);
  });

  const months = [...mMap.values()].sort((a, b) => a.month.localeCompare(b.month));
  const categories = [...cMap.values()]
    .map((c) => ({
      ...c,
      share: Math.round((c.count / total) * 100),
      falseRate: Math.round((c.misleading / c.count) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  const currentMonth = months[months.length - 1] ?? null;
  const previousMonth = months[months.length - 2] ?? null;
  const momChange =
    currentMonth && previousMonth && previousMonth.total > 0
      ? Math.round(((currentMonth.total - previousMonth.total) / previousMonth.total) * 100)
      : null;

  const misTotal = MISLEADING_VERDICTS.reduce((s, v) => s + (verdictCounts[v] ?? 0), 0);

  return {
    total,
    lastUpdated: rows[total - 1].created_at,
    months,
    categories,
    verdictCounts,
    falseRate: Math.round((misTotal / total) * 100),
    currentMonth,
    previousMonth,
    momChange,
    topCategory: categories[0] ?? null,
  };
}
