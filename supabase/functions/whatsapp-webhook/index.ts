// WhatsApp Cloud API webhook for FactCheckBD
//
// Secrets (all optional at deploy time — the function degrades gracefully):
//   WHATSAPP_VERIFY_TOKEN     - string you also type into Meta webhook setup
//                               (falls back to META_VERIFY_TOKEN)
//   WHATSAPP_ACCESS_TOKEN     - temporary or permanent Meta token
//   WHATSAPP_PHONE_NUMBER_ID  - Cloud API phone number id
//   META_APP_SECRET           - enables X-Hub-Signature-256 verification
//
// Webhook URL: https://<project>.supabase.co/functions/v1/whatsapp-webhook
// Status probe: GET ...?status=1
import { buildVerdictMessage, WELCOME_WHATSAPP } from "../_shared/verdict-format.ts";

const VERIFY_TOKEN = Deno.env.get("WHATSAPP_VERIFY_TOKEN") ?? Deno.env.get("META_VERIFY_TOKEN");
const ACCESS_TOKEN = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
const PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
const APP_SECRET = Deno.env.get("META_APP_SECRET");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const GRAPH = "https://graph.facebook.com/v21.0";

/* ---------------------------------------------------------------- logging */

async function logRequest(row: Record<string, unknown>) {
  if (!SUPABASE_URL || !SERVICE_KEY) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/whatsapp_requests`, {
      method: "POST",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation,resolution=merge-duplicates",
      },
      body: JSON.stringify(row),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      console.error("whatsapp_requests insert failed:", JSON.stringify(data));
      return null;
    }
    return Array.isArray(data) ? data[0]?.id ?? null : null;
  } catch (e) {
    console.error("whatsapp_requests insert error:", e);
    return null;
  }
}

async function patchRequest(id: string | null, patch: Record<string, unknown>) {
  if (!id || !SUPABASE_URL || !SERVICE_KEY) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/whatsapp_requests?id=eq.${id}`, {
      method: "PATCH",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(patch),
    });
  } catch (e) {
    console.error("whatsapp_requests patch error:", e);
  }
}

/* --------------------------------------------------------------- send API */

const configured = () => Boolean(ACCESS_TOKEN && PHONE_NUMBER_ID);

async function sendRaw(payload: Record<string, unknown>) {
  if (!configured()) {
    console.error("WhatsApp credentials missing — skipping send", {
      has_token: Boolean(ACCESS_TOKEN),
      has_phone_number_id: Boolean(PHONE_NUMBER_ID),
    });
    return null;
  }
  try {
    const res = await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) console.error(`WhatsApp send failed [${res.status}]:`, JSON.stringify(json));
    return json;
  } catch (e) {
    console.error("WhatsApp send error:", e);
    return null;
  }
}

const sendText = (to: string, body: string) =>
  sendRaw({ to, type: "text", text: { preview_url: true, body: body.slice(0, 4000) } });

const markRead = (messageId: string) =>
  sendRaw({ status: "read", message_id: messageId });

/** Interactive reply buttons (max 3, 20 chars each). */
const sendButtons = (to: string, body: string, buttons: { id: string; title: string }[]) =>
  sendRaw({
    to,
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: body.slice(0, 1024) },
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: "reply",
          reply: { id: b.id.slice(0, 256), title: b.title.slice(0, 20) },
        })),
      },
    },
  });

const MENU_BUTTONS = [
  { id: "menu:submit", title: "দাবি পাঠান" },
  { id: "menu:latest", title: "সাম্প্রতিক" },
  { id: "menu:help", title: "সহায়তা" },
];

/* ------------------------------------------------------------- signatures */

async function verifySignature(raw: string, header: string | null): Promise<boolean> {
  if (!APP_SECRET) return true; // disabled until app secret is provided
  if (!header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(APP_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const expected = Array.from(sig).map((b) => b.toString(16).padStart(2, "0")).join("");
  const got = header.slice(7);
  if (got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

/* ------------------------------------------------- fact-check integration */

/** Thin, swappable layer over the shared FactCheckBD verdict engine. */
async function factCheck(claim: string, clarification?: string) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/fact-check-ai`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SERVICE_KEY}`,
      apikey: SERVICE_KEY!,
    },
    body: JSON.stringify({ claim, clarification, channel: "whatsapp" }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`fact-check-ai [${res.status}]: ${body}`);
  return JSON.parse(body);
}

async function latestFactChecks(): Promise<string> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/fact_checks?select=title,verdict,slug&published=eq.true&order=created_at.desc&limit=5`,
      { headers: { apikey: SERVICE_KEY!, Authorization: `Bearer ${SERVICE_KEY}` } },
    );
    const rows = (await res.json()) as { title: string; verdict: string; slug: string }[];
    if (!Array.isArray(rows) || !rows.length) return "এখনো কোনো প্রকাশিত ফ্যাক্ট-চেক নেই।";
    return "🗞️ সাম্প্রতিক ফ্যাক্ট-চেক:\n\n" +
      rows.map((r, i) => `${i + 1}. ${r.title}\nhttps://factcheckbd.org/fact/${r.slug}`).join("\n\n");
  } catch {
    return "সাম্প্রতিক ফ্যাক্ট-চেক আনা যায়নি। একটু পরে চেষ্টা করুন।";
  }
}

/* ---------------------------------------------------------- message logic */

async function handleClaim(
  to: string,
  claim: string,
  meta: { waMessageId?: string; profileName?: string; clarification?: string },
) {
  const logId = await logRequest({
    wa_message_id: meta.waMessageId ?? null,
    from_number: to,
    profile_name: meta.profileName ?? null,
    claim: claim.slice(0, 2000),
    message_type: "text",
    status: "processing",
  });

  try {
    const result = await factCheck(claim, meta.clarification);

    if (result?.needs_clarification && !meta.clarification) {
      const options: string[] = Array.isArray(result.options) ? result.options.slice(0, 3) : [];
      const question = String(result.question ?? "দাবিটি আরেকটু স্পষ্ট করুন").slice(0, 900);
      await patchRequest(logId, { status: "clarification_requested" });
      if (options.length) {
        await sendButtons(
          to,
          `❓ ${question}`,
          options.map((o, i) => ({ id: `clr:${i}:${o.slice(0, 120)}`, title: o })),
        );
        pendingClarification.set(to, { claim, options });
      } else {
        await sendText(to, `❓ ${question}`);
      }
      return;
    }

    await sendText(to, buildVerdictMessage(claim, result, false));
    await patchRequest(logId, {
      status: "answered",
      verdict: result?.verdict ?? null,
      confidence: Number.isFinite(Number(result?.confidence)) ? Math.round(Number(result.confidence)) : null,
      summary: (result?.why || result?.summary || "").slice(0, 2000) || null,
      sources: Array.isArray(result?.sources) ? result.sources.slice(0, 5) : [],
      fact_check_id: result?.fact_check_id ?? null,
    });
  } catch (e) {
    console.error("whatsapp handleClaim error:", e);
    await patchRequest(logId, { status: "failed", error_message: String(e).slice(0, 500) });
    await sendText(to, "⚠️ দুঃখিত, এই মুহূর্তে যাচাই করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
  }
}

/** Short-lived in-memory map so button replies can recover the original claim. */
const pendingClarification = new Map<string, { claim: string; options: string[] }>();

/* -------------------------------------------------------------- entrypoint */

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Config status helper: GET ?status=1
  if (req.method === "GET" && url.searchParams.get("status") === "1") {
    return new Response(
      JSON.stringify(
        {
          ready: Boolean(VERIFY_TOKEN && ACCESS_TOKEN && PHONE_NUMBER_ID),
          webhook_url: `${SUPABASE_URL}/functions/v1/whatsapp-webhook`,
          secrets: {
            WHATSAPP_VERIFY_TOKEN: Boolean(Deno.env.get("WHATSAPP_VERIFY_TOKEN")),
            META_VERIFY_TOKEN_fallback: Boolean(Deno.env.get("META_VERIFY_TOKEN")),
            WHATSAPP_ACCESS_TOKEN: Boolean(ACCESS_TOKEN),
            WHATSAPP_PHONE_NUMBER_ID: Boolean(PHONE_NUMBER_ID),
            META_APP_SECRET: Boolean(APP_SECRET),
          },
          subscribe_fields: ["messages"],
        },
        null,
        2,
      ),
      { headers: { "Content-Type": "application/json" } },
    );
  }

  // Meta webhook verification handshake
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge") ?? "";
    if (!VERIFY_TOKEN) return new Response("WHATSAPP_VERIFY_TOKEN not configured", { status: 500 });
    if (mode === "subscribe" && token === VERIFY_TOKEN) return new Response(challenge, { status: 200 });
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const raw = await req.text();
  if (!(await verifySignature(raw, req.headers.get("x-hub-signature-256")))) {
    return new Response("Unauthorized", { status: 401 });
  }

  let body: any;
  try { body = JSON.parse(raw); } catch { return new Response("EVENT_RECEIVED", { status: 200 }); }
  if (body?.object !== "whatsapp_business_account") {
    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  if (!configured()) {
    console.error("WhatsApp credentials missing — event acknowledged but not answered");
    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  // Ack fast, process in the background (Meta requires a quick 200)
  const work = (async () => {
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change?.value ?? {};
        const contactName = value?.contacts?.[0]?.profile?.name as string | undefined;

        for (const msg of value.messages ?? []) {
          const from: string = msg.from;
          if (!from) continue;
          try {
            if (msg.id) await markRead(msg.id);

            // Interactive button replies
            if (msg.type === "interactive") {
              const id: string = msg.interactive?.button_reply?.id ??
                msg.interactive?.list_reply?.id ?? "";
              if (id === "menu:help" || id === "menu:submit") {
                await sendText(from, WELCOME_WHATSAPP);
                continue;
              }
              if (id === "menu:latest") {
                await sendText(from, await latestFactChecks());
                continue;
              }
              if (id.startsWith("clr:")) {
                const option = id.split(":").slice(2).join(":");
                const pending = pendingClarification.get(from);
                pendingClarification.delete(from);
                if (pending) {
                  await handleClaim(from, pending.claim, {
                    waMessageId: msg.id,
                    profileName: contactName,
                    clarification: option,
                  });
                } else {
                  await sendText(from, "দুঃখিত, আগের দাবিটি খুঁজে পাওয়া যায়নি। অনুগ্রহ করে দাবিটি আবার পাঠান।");
                }
                continue;
              }
              await sendButtons(from, WELCOME_WHATSAPP, MENU_BUTTONS);
              continue;
            }

            // Non-text media
            if (msg.type && msg.type !== "text") {
              await logRequest({
                wa_message_id: msg.id ?? null,
                from_number: from,
                profile_name: contactName ?? null,
                claim: `[${msg.type}]`,
                message_type: msg.type,
                status: "unsupported",
              });
              await sendText(
                from,
                "বটে ছবি, ভিডিও বা অডিও যাচাই করা যায় না। ছবি/ডিপফেক যাচাই করতে আমাদের সাইটে যান:\nhttps://factcheckbd.org/forensic",
              );
              continue;
            }

            const text: string = (msg.text?.body ?? "").trim();
            if (!text) continue;

            if (/^(start|hi|hello|help|menu|হাই|হ্যালো|শুরু|সহায়তা)$/i.test(text)) {
              await sendButtons(from, WELCOME_WHATSAPP, MENU_BUTTONS);
              continue;
            }
            if (text.length < 5) {
              await sendText(from, "অনুগ্রহ করে যাচাই করার জন্য একটি দাবি লিখুন (কমপক্ষে ৫ অক্ষর)।");
              continue;
            }

            await handleClaim(from, text.slice(0, 1000), {
              waMessageId: msg.id,
              profileName: contactName,
            });
          } catch (e) {
            console.error("whatsapp-webhook error:", e);
            await sendText(from, "⚠️ দুঃখিত, এই মুহূর্তে যাচাই করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
          }
        }
      }
    }
  })();

  // @ts-ignore EdgeRuntime is available in the Supabase functions runtime
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work); else await work;

  return new Response("EVENT_RECEIVED", { status: 200 });
});
