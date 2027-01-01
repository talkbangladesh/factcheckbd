import type { VerdictKey } from "@/lib/verdict";

export interface ObsRow {
  id: string;
  slug: string | null;
  title: string;
  claim: string | null;
  summary: string | null;
  keywords: string | null;
  tags: string[] | null;
  category: string | null;
  verdict: VerdictKey;
  confidence: number;
  created_at: string;
}

/** Analysis window: the collected dataset period. */
export const DATA_START = "2026-05-01T00:00:00.000Z";

const text = (r: ObsRow) =>
  [r.title, r.claim, r.summary, r.keywords, (r.tags ?? []).join(" ")]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const has = (t: string, terms: string[]) => terms.some((k) => t.includes(k.toLowerCase()));

/** Topic taxonomy — bilingual keyword matching, applied to every record. */
const TOPICS: { name: string; terms: string[] }[] = [
  { name: "Politics & Elections", terms: ["রাজনীতি", "নির্বাচন", "ভোট", "দল", "বিএনপি", "আওয়ামী", "জামায়াত", "এমপি", "সংসদ", "politic", "election", "vote", "party", "minister", "মন্ত্রী", "সরকার", "government"] },
  { name: "Health & Public Safety", terms: ["স্বাস্থ্য", "ভ্যাকসিন", "টিকা", "ওষুধ", "হাসপাতাল", "ডেঙ্গু", "করোনা", "health", "vaccine", "covid", "dengue", "hospital", "medicine", "disease"] },
  { name: "Religion & Communal", terms: ["ধর্ম", "মসজিদ", "মন্দির", "হিন্দু", "মুসলিম", "ইসলাম", "communal", "religio", "mosque", "temple", "hindu", "muslim"] },
  { name: "International & Geopolitics", terms: ["আন্তর্জাতিক", "ভারত", "পাকিস্তান", "চীন", "যুক্তরাষ্ট্র", "ইসরায়েল", "গাজা", "india", "pakistan", "china", "us ", "israel", "gaza", "united nations"] },
  { name: "Crime, Law & Security", terms: ["পুলিশ", "গ্রেপ্তার", "মামলা", "হত্যা", "সেনা", "আদালত", "crime", "police", "arrest", "court", "army", "murder", "attack", "হামলা"] },
  { name: "Economy & Livelihood", terms: ["অর্থনীতি", "টাকা", "ব্যাংক", "দাম", "বাজার", "চাকরি", "economy", "bank", "price", "market", "loan", "salary", "tax"] },
  { name: "Disaster & Infrastructure", terms: ["বন্যা", "আগুন", "ভূমিকম্প", "দুর্ঘটনা", "সেতু", "রাস্তা", "flood", "fire", "earthquake", "accident", "bridge", "infrastructure", "cyclone", "ঘূর্ণিঝড়"] },
  { name: "Education & Youth", terms: ["শিক্ষা", "শিক্ষার্থী", "পরীক্ষা", "বিশ্ববিদ্যালয়", "স্কুল", "education", "student", "exam", "university", "school"] },
  { name: "Viral Media & Celebrity", terms: ["ভাইরাল", "ভিডিও", "ছবি", "নায়ক", "অভিনেত্রী", "ক্রিকেট", "viral", "video", "photo", "actor", "cricket", "celebrity", "sport"] },
];

export const AI_TERMS = ["ডিপফেক", "deepfake", "এআই", " ai ", "ai-", "ai generated", "ai-generated", "কৃত্রিম বুদ্ধিমত্তা", "artificial intelligence", "সিনথেটিক", "synthetic", "ফটোশপ", "photoshop", "edited image", "সম্পাদিত ছবি", "ভুয়া ছবি", "morphed"];

const PLATFORMS: { name: string; terms: string[] }[] = [
  { name: "Facebook", terms: ["facebook", "ফেসবুক", "fb post", "মেসেঞ্জার", "messenger"] },
  { name: "YouTube", terms: ["youtube", "ইউটিউব"] },
  { name: "TikTok", terms: ["tiktok", "টিকটক"] },
  { name: "WhatsApp", terms: ["whatsapp", "হোয়াটসঅ্যাপ"] },
  { name: "X / Twitter", terms: ["twitter", "টুইটার", " x post", "এক্স "] },
  { name: "News websites", terms: ["সংবাদমাধ্যম", "নিউজ পোর্টাল", "news site", "portal", "পত্রিকা", "newspaper"] },
];

export const MISLEADING_VERDICTS: VerdictKey[] = ["false", "misleading", "partially_true"];

export const monthKey = (iso: string) => iso.slice(0, 7);
export const monthLabel = (key: string) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

export interface MonthlyPoint {
  month: string;
  label: string;
  total: number;
  false: number;
  misleading: number;
  partially_true: number;
  unverified: number;
  true: number;
}

const BN_STOP = new Set([
  "এই","একটি","করে","হয়েছে","হয়","নয়","কি","না","ও","এর","যে","থেকে","জন্য","সাথে","কোনো","কোন","সব","আর","তার","তারা","দাবি","দাবিটি","ভিডিও","ছবি","পোস্ট","ভাইরাল","সত্য","মিথ্যা","বাংলাদেশ","নিয়ে","হচ্ছে","করা","হবে","গেছে","বলে","এক","দুই","আছে","নেই",
  "the","a","an","of","in","on","to","is","are","was","were","and","or","for","with","that","this","by","from","claim","claims","video","photo","image","post","viral","true","false","said","says","new","has","have","not","fact","check",
]);

export interface Narrative {
  term: string;
  count: number;
  share: number;
  firstSeen: string;
  lastSeen: string;
  falseShare: number;
  example: { title: string; slug: string | null; id: string };
}

export interface Observatory {
  rows: ObsRow[];
  total: number;
  lastUpdated: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  verdictCounts: Record<string, number>;
  falseRate: number;
  monthly: MonthlyPoint[];
  peakMonth: MonthlyPoint | null;
  topics: { name: string; count: number; share: number }[];
  narratives: Narrative[];
  aiCount: number;
  aiShare: number;
  aiMonthly: { month: string; label: string; count: number }[];
  platforms: { name: string; count: number; share: number }[];
  emerging: { month: string; label: string; count: number; terms: string[]; headline: string }[];
  avgPerWeek: number;
  avgConfidence: number;
}

export function buildObservatory(all: ObsRow[]): Observatory {
  const rows = all
    .filter((r) => r.created_at >= DATA_START)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const total = rows.length;
  const empty: Observatory = {
    rows, total, lastUpdated: null, periodStart: null, periodEnd: null,
    verdictCounts: {}, falseRate: 0, monthly: [], peakMonth: null, topics: [], narratives: [],
    aiCount: 0, aiShare: 0, aiMonthly: [], platforms: [], emerging: [], avgPerWeek: 0, avgConfidence: 0,
  };
  if (!total) return empty;

  const periodStart = rows[0].created_at;
  const periodEnd = rows[total - 1].created_at;

  const verdictCounts: Record<string, number> = {};
  rows.forEach((r) => { verdictCounts[r.verdict] = (verdictCounts[r.verdict] ?? 0) + 1; });

  const misleadingTotal = MISLEADING_VERDICTS.reduce((s, v) => s + (verdictCounts[v] ?? 0), 0);
  const falseRate = Math.round((misleadingTotal / total) * 100);

  // Monthly trend
  const mMap = new Map<string, MonthlyPoint>();
  rows.forEach((r) => {
    const k = monthKey(r.created_at);
    const p = mMap.get(k) ?? { month: k, label: monthLabel(k), total: 0, false: 0, misleading: 0, partially_true: 0, unverified: 0, true: 0 };
    p.total += 1;
    (p as unknown as Record<string, number>)[r.verdict] += 1;
    mMap.set(k, p);
  });
  const monthly = [...mMap.values()].sort((a, b) => a.month.localeCompare(b.month));
  const peakMonth = monthly.reduce<MonthlyPoint | null>((best, m) => (!best || m.total > best.total ? m : best), null);

  // Topics
  const tCount = new Map<string, number>();
  rows.forEach((r) => {
    const t = text(r);
    const hits = TOPICS.filter((topic) => has(t, topic.terms));
    const names = hits.length ? hits.slice(0, 2).map((h) => h.name) : ["Uncategorised / Other"];
    names.forEach((n) => tCount.set(n, (tCount.get(n) ?? 0) + 1));
  });
  const topicTotal = [...tCount.values()].reduce((a, b) => a + b, 0) || 1;
  const topics = [...tCount.entries()]
    .map(([name, count]) => ({ name, count, share: Math.round((count / topicTotal) * 100) }))
    .sort((a, b) => b.count - a.count);

  // Narratives: recurring salient terms across claim text
  const nMap = new Map<string, { count: number; first: string; last: string; falseHits: number; example: ObsRow }>();
  rows.forEach((r) => {
    const raw = [r.title, r.claim, (r.tags ?? []).join(" ")].filter(Boolean).join(" ");
    const tokens = new Set(
      raw
        .split(/[\s,।!?.:;"'()\[\]{}\-–—/\\|]+/u)
        .map((w) => w.replace(/[^\p{L}\p{N}\p{M}]/gu, "").toLowerCase())
        .filter((w) => w.length >= 3 && !BN_STOP.has(w) && !/^\d+$/.test(w)),
    );
    tokens.forEach((tk) => {
      const e = nMap.get(tk);
      const isFalse = MISLEADING_VERDICTS.includes(r.verdict);
      if (e) {
        e.count += 1; e.last = r.created_at; if (isFalse) e.falseHits += 1;
      } else {
        nMap.set(tk, { count: 1, first: r.created_at, last: r.created_at, falseHits: isFalse ? 1 : 0, example: r });
      }
    });
  });
  const narratives: Narrative[] = [...nMap.entries()]
    .filter(([, v]) => v.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 10)
    .map(([term, v]) => ({
      term,
      count: v.count,
      share: Math.round((v.count / total) * 100),
      firstSeen: v.first,
      lastSeen: v.last,
      falseShare: Math.round((v.falseHits / v.count) * 100),
      example: { title: v.example.title, slug: v.example.slug, id: v.example.id },
    }));

  // AI / deepfake watch
  const aiRows = rows.filter((r) => has(text(r), AI_TERMS));
  const aiMonthly = monthly.map((m) => ({
    month: m.month,
    label: m.label,
    count: aiRows.filter((r) => monthKey(r.created_at) === m.month).length,
  }));

  // Platforms
  const platforms = PLATFORMS.map((p) => {
    const count = rows.filter((r) => has(text(r), p.terms)).length;
    return { name: p.name, count, share: Math.round((count / total) * 100) };
  })
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count);

  // Emerging narratives: terms whose first appearance falls in each month
  const emerging = monthly.map((m) => {
    const inMonth = rows.filter((r) => monthKey(r.created_at) === m.month);
    const terms = narratives
      .filter((n) => monthKey(n.firstSeen) === m.month)
      .slice(0, 4)
      .map((n) => n.term);
    const topOfMonth = inMonth.find((r) => MISLEADING_VERDICTS.includes(r.verdict)) ?? inMonth[0];
    return { month: m.month, label: m.label, count: m.total, terms, headline: topOfMonth?.title ?? "" };
  }).reverse();

  const days = Math.max(1, (new Date(periodEnd).getTime() - new Date(periodStart).getTime()) / 86400000);
  const avgPerWeek = Math.round((total / days) * 7 * 10) / 10;
  const avgConfidence = Math.round(rows.reduce((s, r) => s + (r.confidence ?? 0), 0) / total);

  return {
    rows, total, lastUpdated: periodEnd, periodStart, periodEnd,
    verdictCounts, falseRate, monthly, peakMonth, topics, narratives,
    aiCount: aiRows.length,
    aiShare: Math.round((aiRows.length / total) * 100),
    aiMonthly, platforms, emerging, avgPerWeek, avgConfidence,
  };
}
