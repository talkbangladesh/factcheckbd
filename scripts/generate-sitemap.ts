// Runs before `vite dev` and `vite build` (predev/prebuild hooks).
// Writes public/sitemap.xml and public/rss.xml from published fact-checks.
// Live, always-current versions are also served by the `sitemap` and `rss` edge functions.

import { writeFileSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";

const BASE_URL = "https://factcheckbd.org";

const STATIC_PATHS = [
  "/",
  "/all-facts",
  "/search",
  "/forensic",
  "/about",
  "/methodology",
  "/transparency",
  "/funding",
  "/impact",
  "/dataset",
  "/join-with-us",
];

const esc = (s: string) =>
  (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function main() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  let rows: any[] = [];
  if (url && key) {
    try {
      const supabase = createClient(url, key);
      const { data } = await supabase
        .from("fact_checks")
        .select("slug,id,title,summary,claim,category,created_at,updated_at")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(5000);
      rows = data ?? [];
    } catch (e) {
      console.warn("sitemap: could not fetch fact-checks", e);
    }
  }

  const urls = [
    ...STATIC_PATHS.map((p) => `  <url>\n    <loc>${BASE_URL}${p}</loc>\n    <changefreq>daily</changefreq>\n  </url>`),
    ...rows.map((r) => {
      const lastmod = r.updated_at ? `\n    <lastmod>${new Date(r.updated_at).toISOString()}</lastmod>` : "";
      return `  <url>\n    <loc>${BASE_URL}/fact/${esc(r.slug || r.id)}</loc>${lastmod}\n  </url>`;
    }),
  ];

  writeFileSync(
    resolve("public/sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  );

  const items = rows
    .slice(0, 100)
    .map((r) => {
      const link = `${BASE_URL}/fact/${esc(r.slug || r.id)}`;
      return `    <item>\n      <title>${esc(r.title)}</title>\n      <link>${link}</link>\n      <guid isPermaLink="true">${link}</guid>\n      <description>${esc(r.summary || r.claim || "")}</description>\n      <pubDate>${new Date(r.created_at).toUTCString()}</pubDate>\n    </item>`;
    })
    .join("\n");

  writeFileSync(
    resolve("public/rss.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>FactCheckBD — Latest Fact-Checks</title>\n    <link>${BASE_URL}</link>\n    <description>AI-assisted, human-reviewed fact-checks from Bangladesh.</description>\n    <language>bn</language>\n${items}\n  </channel>\n</rss>\n`,
  );

  console.log(`sitemap.xml + rss.xml written (${rows.length} fact-checks)`);
}

main();