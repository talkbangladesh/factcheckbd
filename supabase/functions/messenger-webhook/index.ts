// Facebook Messenger webhook for FactCheckBD
// Required secrets (add later, no code change needed):
//   META_VERIFY_TOKEN        - any string you also type in Meta webhook setup
//   META_PAGE_ACCESS_TOKEN   - Page access token from Meta app
//   META_APP_SECRET          - App secret (optional but recommended: enables signature check)
import { buildVerdictMessage, WELCOME_MESSENGER } from "../_shared/verdict-format.ts";

const VERIFY_TOKEN = Deno.env.get("META_VERIFY_TOKEN");
const PAGE_ACCESS_TOKEN = Deno.env.get("META_PAGE_ACCESS_TOKEN");
const APP_SECRET = Deno.env.get("META_APP_SECRET");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const GRAPH = "https://graph.facebook.com/v21.0";

async function callSendAPI(payload: unknown) {
  const res = await fetch(`${GRAPH}/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) console.error(`Messenger send failed [${res.status}]:`, JSON.stringify(json));
  return json;
}

const sendText = (psid: string, text: string) =>
  callSendAPI({ recipient: { id: psid }, messaging_type: "RESPONSE", message: { text: text.slice(0, 1990) } });

const sendAction = (psid: string, action: "typing_on" | "typing_off" | "mark_seen") =>
  callSendAPI({ recipient: { id: psid }, sender_action: action });

async function verifySignature(raw: string, header: string | null): Promise<boolean> {
  if (!APP_SECRET) return true; // signature check disabled until app secret is provided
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

async function factCheck(claim: string, clarification?: string) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/fact-check-ai`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: SUPABASE_SERVICE_ROLE_KEY!,
    },
    body: JSON.stringify({ claim, clarification, channel: "messenger" }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`fact-check-ai [${res.status}]: ${body}`);
  return JSON.parse(body);
}

function formatResult(claim: string, r: any) {
  return buildVerdictMessage(claim, r, false);
}

const WELCOME = WELCOME_MESSENGER;

async function handleMessage(psid: string, text: string, clarification?: string) {
  const claim = text.slice(0, 1000);
  await sendAction(psid, "mark_seen");
  await sendAction(psid, "typing_on");
  const result = await factCheck(claim, clarification);

  if (result?.needs_clarification && !clarification) {
    const options: string[] = Array.isArray(result.options) ? result.options.slice(0, 6) : [];
    await callSendAPI({
      recipient: { id: psid },
      messaging_type: "RESPONSE",
      message: {
        text: `❓ ${String(result.question ?? "দাবিটি আরেকটু স্পষ্ট করুন").slice(0, 600)}`,
        quick_replies: options.map((o) => ({
          content_type: "text",
          title: o.slice(0, 20),
          payload: JSON.stringify({ c: claim.slice(0, 500), o: o.slice(0, 200) }).slice(0, 1000),
        })),
      },
    });
    return;
  }
  await sendText(psid, formatResult(claim, result));
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Config status helper: GET ?status=1
  if (req.method === "GET" && url.searchParams.get("status") === "1") {
    return new Response(
      JSON.stringify(
        {
          ready: Boolean(VERIFY_TOKEN && PAGE_ACCESS_TOKEN),
          webhook_url: `${SUPABASE_URL}/functions/v1/messenger-webhook`,
          secrets: {
            META_VERIFY_TOKEN: Boolean(VERIFY_TOKEN),
            META_PAGE_ACCESS_TOKEN: Boolean(PAGE_ACCESS_TOKEN),
            META_APP_SECRET: Boolean(APP_SECRET),
          },
          subscribe_fields: ["messages", "messaging_postbacks", "messaging_optins"],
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
    if (!VERIFY_TOKEN) return new Response("META_VERIFY_TOKEN not configured", { status: 500 });
    if (mode === "subscribe" && token === VERIFY_TOKEN) return new Response(challenge, { status: 200 });
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const raw = await req.text();
  if (!(await verifySignature(raw, req.headers.get("x-hub-signature-256")))) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!PAGE_ACCESS_TOKEN) {
    console.error("META_PAGE_ACCESS_TOKEN not configured — cannot reply");
    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  let body: any;
  try { body = JSON.parse(raw); } catch { return new Response("EVENT_RECEIVED", { status: 200 }); }
  if (body?.object !== "page") return new Response("EVENT_RECEIVED", { status: 200 });

  // Respond fast, process in background (Meta requires <20s ack)
  const work = (async () => {
    for (const entry of body.entry ?? []) {
      for (const event of entry.messaging ?? []) {
        const psid = event?.sender?.id;
        if (!psid || event.message?.is_echo) continue;
        try {
          const qr = event.message?.quick_reply?.payload;
          if (qr) {
            let parsed: any = null;
            try { parsed = JSON.parse(qr); } catch { /* ignore */ }
            if (parsed?.c) { await handleMessage(psid, parsed.c, parsed.o); continue; }
          }
          if (event.postback) { await sendText(psid, WELCOME); continue; }

          const text: string = (event.message?.text ?? "").trim();
          if (!text) {
            if (event.message?.attachments?.length) {
              await sendText(psid, "বটে ছবি বা ভিডিও যাচাই করা যায় না। ছবি/ডিপফেক যাচাই করতে আমাদের সাইটে যান: factcheckbd.org/forensic");
            }
            continue;
          }
          if (/^(start|hi|hello|help|হাই|হ্যালো|শুরু)$/i.test(text)) { await sendText(psid, WELCOME); continue; }
          if (text.length < 5) { await sendText(psid, "অনুগ্রহ করে যাচাই করার জন্য একটি দাবি লিখুন (কমপক্ষে ৫ অক্ষর)।"); continue; }

          await handleMessage(psid, text);
        } catch (e) {
          console.error("messenger-webhook error:", e);
          await sendText(psid, "⚠️ দুঃখিত, এই মুহূর্তে যাচাই করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
        }
      }
    }
  })();
  // @ts-ignore EdgeRuntime is available in Supabase functions runtime
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work); else await work;

  return new Response("EVENT_RECEIVED", { status: 200 });
});
