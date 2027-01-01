import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://factcheckbd.org";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok");

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data, error } = await supabase
    .from("fact_checks")
    .select("slug,id,updated_at")
    .eq("published", true)
    .order("updated_at", { ascending: false })
    .limit(5000);

  if (error) {
    return new Response(`error: ${error.message}`, { status: 500 });
  }

  const urls = [
    ...STATIC_PATHS.map((p) => `  <url>\n    <loc>${SITE}${p}</loc>\n    <changefreq>daily</changefreq>\n  </url>`),
    ...(data ?? []).map((r) => {
      const loc = `${SITE}/fact/${esc(r.slug || r.id)}`;
      const lastmod = r.updated_at ? `\n    <lastmod>${new Date(r.updated_at).toISOString()}</lastmod>` : "";
      return `  <url>\n    <loc>${loc}</loc>${lastmod}\n  </url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=60",
      "Access-Control-Allow-Origin": "*",
    },
  });
});