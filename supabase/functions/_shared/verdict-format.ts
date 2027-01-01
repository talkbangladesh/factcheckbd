/**
 * Shared verdict presentation for FactCheckBD messaging channels
 * (Telegram + Facebook Messenger). One taxonomy, one format, one wording.
 */

export type ChannelVerdict =
  | "true" | "false" | "misleading" | "partially_true" | "unverified" | "not_a_claim";

export const VERDICT_LABEL: Record<string, string> = {
  true: "✅ TRUE — সত্য",
  false: "❌ FALSE — মিথ্যা",
  misleading: "⚠️ MISLEADING — বিভ্রান্তিকর",
  partially_true: "🟡 PARTLY TRUE — আংশিক সত্য",
  unverified: "🔎 UNVERIFIED — যাচাই করা যায়নি",
  not_a_claim: "🚫 NOT A FACTUAL CLAIM — যাচাইযোগ্য দাবি নয়",
};

export const INSUFFICIENT_EVIDENCE_BN =
  "এই দাবির পক্ষে পর্যাপ্ত নির্ভরযোগ্য প্রমাণ পাওয়া যায়নি। তাই এটিকে নিশ্চিতভাবে সত্য বা মিথ্যা বলা যাচ্ছে না।";

export function confidenceBand(c: unknown): "High" | "Moderate" | "Low" {
  const n = Number(c);
  if (!Number.isFinite(n)) return "Low";
  if (n >= 80) return "High";
  if (n >= 55) return "Moderate";
  return "Low";
}

export type FactCheckResult = {
  verdict?: string;
  confidence?: number;
  title?: string;
  summary?: string;
  claim_normalized?: string;
  why?: string;
  context?: string;
  sources?: { title?: string; url: string }[];
  human_verified?: boolean;
  requires_human_review?: boolean;
  reused?: boolean;
  extra_claims?: { claim: string; verdict: string }[];
};

export const WELCOME_TELEGRAM =
  "👋 FactCheckBD Telegram Bot-এ স্বাগতম 🇧🇩\n\n" +
  "🔎 AI-Assisted. Human-Verified. Evidence-Based.\n\n" +
  "কোনো দাবি, সংবাদ, ছবি, ভিডিও, লিংক বা ভাইরাল পোস্ট নিয়ে সন্দিহান?\n\n" +
  "📩 এখানেই পাঠিয়ে দিন।\n\n" +
  "🤖 AI তথ্য ও প্রমাণ বিশ্লেষণে সহায়তা করবে।\n" +
  "👤 প্রয়োজন অনুযায়ী মানব যাচাই করা হবে।\n\n" +
  "শেয়ার করার আগে যাচাই করুন।\n\n" +
  "🇧🇩 FactCheckBD — Verify Before You Share.";

export const WELCOME_MESSENGER =
  "👋 FactCheckBD-তে স্বাগতম 🇧🇩\n\n" +
  "🔎 AI-Assisted. Human-Verified. Evidence-Based.\n\n" +
  "কোনো দাবি, সংবাদ, ছবি, ভিডিও বা ভাইরাল পোস্ট সন্দেহজনক মনে হলে এখানে পাঠান।\n\n" +
  "🤖 AI বিশ্লেষণে সহায়তা করবে এবং প্রয়োজন অনুযায়ী মানব যাচাই করা হবে।\n\n" +
  "📩 কিছু সন্দেহ হলে পাঠিয়ে দিন।\n\n" +
  "শেয়ার করার আগে যাচাই করুন।";

function esc(s: string) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Build the shared verdict blocks. `html` = Telegram HTML, otherwise plain text. */
export function buildVerdictMessage(claim: string, r: FactCheckResult, html: boolean): string {
  const e = html ? esc : (s: string) => String(s ?? "");
  const b = (s: string) => (html ? `<b>${s}</b>` : s);
  const verdict = String(r?.verdict ?? "unverified");
  const label = VERDICT_LABEL[verdict] ?? VERDICT_LABEL.unverified;
  const normalized = (r?.claim_normalized || claim || "").slice(0, 300);
  const why = (r?.why || r?.summary || "").trim() ||
    (verdict === "unverified" ? INSUFFICIENT_EVIDENCE_BN : "");
  const sources = (Array.isArray(r?.sources) ? r!.sources! : []).filter((s) => s?.url).slice(0, 3);

  const lines: string[] = [];
  lines.push(b("🔎 FactCheckBD Verdict"));
  lines.push("");
  lines.push(`${b("দাবি:")} ${e(normalized)}`);
  lines.push("");
  lines.push(`${b("রায়:")} ${label}`);
  if (why) {
    lines.push("");
    lines.push(b("কেন:"));
    lines.push(e(why));
  }
  if (sources.length) {
    lines.push("");
    lines.push(b("সূত্র:"));
    sources.forEach((s, i) => {
      const title = String(s.title ?? s.url).slice(0, 80);
      lines.push(html ? `${i + 1}. <a href="${e(s.url)}">${e(title)}</a>` : `${i + 1}. ${title}\n${s.url}`);
    });
  }
  if (r?.context) {
    lines.push("");
    lines.push(b("প্রেক্ষাপট:"));
    lines.push(e(String(r.context)));
  }
  if (Array.isArray(r?.extra_claims) && r.extra_claims.length) {
    lines.push("");
    lines.push(b("অন্যান্য দাবি:"));
    r.extra_claims.slice(0, 3).forEach((c, i) =>
      lines.push(`${i + 1}. ${e(String(c.claim).slice(0, 140))} — ${VERDICT_LABEL[c.verdict] ?? VERDICT_LABEL.unverified}`)
    );
  }
  lines.push("");
  if (verdict !== "not_a_claim") lines.push(`Confidence: ${confidenceBand(r?.confidence)}`);
  lines.push(
    `Verification: ${r?.human_verified ? "Human-Verified" : "AI-Assisted"}${
      !r?.human_verified && r?.requires_human_review ? " (মানব যাচাইয়ের জন্য পাঠানো হয়েছে)" : ""
    }`,
  );
  lines.push("");
  lines.push("— FactCheckBD | factcheckbd.org");
  return lines.join("\n");
}

export const WELCOME_WHATSAPP =
  "👋 FactCheckBD WhatsApp Bot-এ স্বাগতম 🇧🇩\n\n" +
  "🔎 AI-Assisted. Human-Verified. Evidence-Based.\n\n" +
  "কোনো দাবি, সংবাদ বা ভাইরাল পোস্ট সন্দেহজনক মনে হলে এখানে লিখে পাঠান।\n\n" +
  "🤖 AI প্রমাণ বিশ্লেষণ করবে, প্রয়োজনে মানব যাচাই করা হবে।\n" +
  "🖼️ ছবি/ডিপফেক যাচাই: factcheckbd.org/forensic\n\n" +
  "শেয়ার করার আগে যাচাই করুন।";
