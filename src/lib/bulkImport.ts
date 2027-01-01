import Papa from "papaparse";
import { VerdictKey } from "@/lib/verdict";

export type ImportRow = {
  title: string;
  claim: string;
  verdict: VerdictKey;
  summary: string | null;
  body: string | null;
  category: string | null;
  language: string;
  slug: string;
  tags: string[];
  sources: any[];
  published: boolean;
  confidence: number;
  created_at: string | null;
};

export type ParsedRecord = {
  index: number;
  raw: Record<string, any>;
  data?: ImportRow;
  errors: string[];
  warnings?: string[];
};

const VERDICTS: VerdictKey[] = ["true", "false", "misleading", "partially_true", "unverified"];

const VERDICT_ALIASES: Record<string, VerdictKey> = {
  true: "true",
  correct: "true",
  সত্য: "true",
  false: "false",
  fake: "false",
  incorrect: "false",
  মিথ্যা: "false",
  misleading: "misleading",
  missleading: "misleading",
  বিভ্রান্তিকর: "misleading",
  partially_true: "partially_true",
  "partially true": "partially_true",
  partial: "partially_true",
  mixture: "partially_true",
  unverified: "unverified",
  unproven: "unverified",
  unknown: "unverified",
  যাচাই_অযোগ্য: "unverified",
};

export const slugify = (txt: string) =>
  (txt || "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || "fact-check";

/** Normalise a header/key: strip BOM, quotes, punctuation and spacing. */
const normKey = (k: string) =>
  String(k ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/["']/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s.\-/]+/g, "_")
    .replace(/^_+|_+$/g, "");

const pick = (row: Record<string, any>, keys: string[]) => {
  for (const k of keys) {
    const found = Object.keys(row).find((rk) => normKey(rk) === normKey(k));
    if (found !== undefined) {
      const v = row[found];
      if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
    }
  }
  return "";
};

const BN_DIGITS: Record<string, string> = {
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};
const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => BN_DIGITS[d] ?? d);

/** Accepts ISO, DD/MM/YYYY, DD-MM-YYYY, MM/DD/YYYY and common text dates. */
export const parseFlexibleDate = (input: string): Date | null => {
  const raw = toAsciiDigits(String(input ?? "").trim());
  if (!raw) return null;

  const iso = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) {
    const d = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3]));
    return isNaN(d.getTime()) ? null : d;
  }

  const dmy = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmy) {
    let [, a, b, y] = dmy;
    let day = +a;
    let month = +b;
    // Fall back to US ordering when the first part cannot be a day.
    if (day > 12 && month > 12) return null;
    if (day > 31 || (month > 12 && day <= 12)) {
      day = +b;
      month = +a;
    }
    const year = y.length === 2 ? 2000 + +y : +y;
    const d = new Date(Date.UTC(year, month - 1, day));
    return isNaN(d.getTime()) ? null : d;
  }

  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
};

const LANGUAGE_ALIASES: Record<string, string> = {
  bn: "bn", bangla: "bn", bengali: "bn", bd: "bn", "bn-bd": "bn", bn_bd: "bn", বাংলা: "bn",
  en: "en", eng: "en", english: "en", "en-us": "en", en_us: "en", "en-gb": "en",
};


const parseList = (v: string): string[] => {
  if (!v) return [];
  try {
    const j = JSON.parse(v);
    if (Array.isArray(j)) return j.map((x) => String(x).trim()).filter(Boolean);
  } catch {
    /* not json */
  }
  return v
    .split(/[,|;]/)
    .map((s) => s.trim())
    .filter(Boolean);
};

const parseSources = (v: string): any[] => {
  if (!v) return [];
  try {
    const j = JSON.parse(v);
    if (Array.isArray(j)) return j;
    if (j && typeof j === "object") return [j];
  } catch {
    /* fallthrough */
  }
  return parseList(v).map((url) => ({ title: url, url }));
};

const parseBool = (v: string, fallback: boolean) => {
  if (!v) return fallback;
  const s = v.toLowerCase();
  if (["true", "1", "yes", "published", "live", "publish"].includes(s)) return true;
  if (["false", "0", "no", "draft", "unpublished", "hidden"].includes(s)) return false;
  return fallback;
};

export const validateRecord = (raw: Record<string, any>, index: number): ParsedRecord => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const title = pick(raw, ["title", "headline", "heading", "শিরোনাম"]);
  const claim = pick(raw, ["claim", "statement", "দাবি"]);
  const verdictRaw = pick(raw, ["verdict", "rating", "status_verdict", "রায়"]).toLowerCase();
  const languageRaw = (pick(raw, ["language", "lang"]) || "bn").toLowerCase();
  const dateRaw = pick(raw, ["publication_date", "published_at", "date", "created_at"]);
  const confidenceRaw = pick(raw, ["confidence", "score"]);
  const statusRaw = pick(raw, ["status", "published", "state"]);

  if (!title) errors.push("Missing title");
  else if (title.length > 300) errors.push("Title too long (field: title, max 300 characters)");
  if (!claim) errors.push("Missing claim (field: claim)");
  else if (claim.length > 10000) errors.push("Claim too long (field: claim, max 10,000 characters)");

  let verdict: VerdictKey = "unverified";
  if (verdictRaw) {
    const normalized = verdictRaw.replace(/[\s-]+/g, "_");
    const mapped: VerdictKey | undefined =
      VERDICT_ALIASES[verdictRaw] ??
      VERDICT_ALIASES[normalized] ??
      ((VERDICTS as string[]).includes(normalized) ? (normalized as VerdictKey) : undefined);
    if (!mapped) errors.push(`Unknown verdict "${verdictRaw}" (field: verdict)`);
    else verdict = mapped;
  }

  // Language and date problems must never block an import — fall back safely.
  const language = LANGUAGE_ALIASES[languageRaw] ?? "";
  if (!language) warnings.push(`Unknown language "${languageRaw}" — imported as bn`);

  let created_at: string | null = null;
  if (dateRaw) {
    const d = parseFlexibleDate(dateRaw);
    if (!d) warnings.push(`Unreadable date "${dateRaw}" — using today`);
    else created_at = d.toISOString();
  }

  let confidence = 80;
  if (confidenceRaw) {
    const n = Number(toAsciiDigits(confidenceRaw).replace(/[%\s]/g, ""));
    if (isNaN(n)) warnings.push(`Unreadable confidence "${confidenceRaw}" — using 80`);
    else confidence = Math.max(0, Math.min(100, Math.round(n)));
  }

  const data: ImportRow = {
    title,
    claim,
    verdict,
    summary: pick(raw, ["summary", "description", "excerpt"]) || null,
    body: pick(raw, ["article_content", "body", "content", "article"]) || null,
    category: pick(raw, ["category", "topic"]) || null,
    language: language || "bn",
    slug: slugify(pick(raw, ["slug", "permalink"]) || title),
    tags: parseList(pick(raw, ["tags", "keywords"])),
    sources: parseSources(pick(raw, ["sources", "source", "source_urls", "references"])),
    published: parseBool(statusRaw, true),
    confidence,
    created_at,
  };

  return { index, raw, data: errors.length ? undefined : data, errors, warnings };
};

export const parseFile = async (file: File): Promise<ParsedRecord[]> => {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx") || name.endsWith(".xls"))
    throw new Error("Excel files aren't supported — save the sheet as CSV (UTF-8) and re-upload.");

  const text = (await file.text()).replace(/^\uFEFF/, "");
  let rows: Record<string, any>[] = [];

  if (name.endsWith(".json")) {
    const json = JSON.parse(text);
    const arr = Array.isArray(json)
      ? json
      : Array.isArray(json?.records)
      ? json.records
      : Array.isArray(json?.data)
      ? json.data
      : null;
    if (!arr) throw new Error("JSON must be an array of records (or { records: [...] }).");
    rows = arr;
  } else {
    const result = Papa.parse<Record<string, any>>(text, {
      header: true,
      skipEmptyLines: "greedy",
      delimitersToGuess: [",", ";", "\t", "|"],
      transformHeader: (h) => normKey(h),
    });
    const fatal = result.errors.filter((e) => e.type === "Delimiter" || e.type === "Quotes");
    if (fatal.length > 0) {
      const first = fatal[0];
      const row = typeof first.row === "number" ? ` at CSV row ${first.row + 2}` : "";
      throw new Error(`CSV formatting error${row}: ${first.message}`);
    }
    if (result.data.length === 0)
      throw new Error(result.errors[0]?.message || "Could not parse CSV file.");
    rows = result.data;
  }

  // Drop fully blank rows (trailing newlines in exported sheets).
  rows = rows.filter(
    (r) => r && Object.values(r).some((v) => v !== null && v !== undefined && String(v).trim() !== ""),
  );

  if (rows.length === 0) throw new Error("No records found in file.");
  return rows.map((r, i) => validateRecord(r ?? {}, name.endsWith(".json") ? i + 1 : i + 2));
};


export const SAMPLE_CSV = `title,claim,verdict,category,language,publication_date,sources,summary,article_content,tags,slug,status
Sample headline,The claim being checked,false,স্বাস্থ্য (Health),bn,2026-01-15,"https://a.com|https://b.com",Short summary,Full article body,"health|viral",sample-headline,published`;