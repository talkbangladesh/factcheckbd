import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://factcheckbd.org";

const esc = (s: string) =>
  (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok");

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data, error } = await supabase
    .from("fact_checks")
    .select("slug,id,title,summary,claim,verdict,category,created_at")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return new Response(`error: ${error.message}`, { status: 500 });

  const items = (data ?? [])
    .map((r) => {
      const link = `${SITE}/fact/${esc(r.slug || r.id)}`;
      return [
        "    <item>",
        `      <title>${esc(r.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <description>${esc(r.summary || r.claim || "")}</description>`,
        r.category ? `      <category>${esc(r.category)}</category>` : "",
        `      <pubDate>${new Date(r.created_at).toUTCString()}</pubDate>`,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>FactCheckBD — Latest Fact-Checks</title>
    <link>${SITE}</link>
    <description>AI-assisted, human-reviewed fact-checks from Bangladesh.</description>
    <language>bn</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=60",
      "Access-Control-Allow-Origin": "*",
    },
  });
});