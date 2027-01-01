import { buildVerdictMessage, WELCOME_TELEGRAM } from "../_shared/verdict-format.ts";

const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const TG = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

async function deriveSecret(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`telegram-webhook:${token}`));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeEqual(a: string | null, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function tg(method: string, payload: unknown) {
  const res = await fetch(`${TG}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) console.error(`Telegram ${method} failed [${res.status}]:`, JSON.stringify(json));
  return json;
}

function esc(s: string) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function factCheck(claim: string, clarification?: string) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/fact-check-ai`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: SUPABASE_SERVICE_ROLE_KEY!,
    },
    body: JSON.stringify({ claim, clarification, channel: "telegram" }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`fact-check-ai [${res.status}]: ${body}`);
  return JSON.parse(body);
}

Deno.serve(async (req) => {
  if (!TELEGRAM_BOT_TOKEN) return new Response("TELEGRAM_BOT_TOKEN not configured", { status: 500 });
  const secret = await deriveSecret(TELEGRAM_BOT_TOKEN);
  const url = new URL(req.url);

  // One-time setup: register webhook with Telegram
  if (req.method === "GET" && url.searchParams.get("setup") === "1") {
    const hook = `${SUPABASE_URL}/functions/v1/telegram-webhook`;
    const out = await tg("setWebhook", {
      url: hook,
      secret_token: secret,
      allowed_updates: ["message", "edited_message", "callback_query"],
      drop_pending_updates: true,
    });
    const info = await tg("getWebhookInfo", {});
    const me = await tg("getMe", {});
    return new Response(JSON.stringify({ setWebhook: out, info, me }, null, 2), {
      headers: { "Content-Type": "application/json" },
    });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!safeEqual(req.headers.get("X-Telegram-Bot-Api-Secret-Token"), secret)) {
    return new Response("Unauthorized", { status: 401 });
  }

  let update: any;
  try { update = await req.json(); } catch { return new Response(JSON.stringify({ ok: true }), { status: 200 }); }

  try {
    // Clarification option tapped
    if (update.callback_query) {
      const cq = update.callback_query;
      const chatId = cq.message?.chat?.id;
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      const [, claimB64, optionB64] = String(cq.data ?? "").split("|");
      if (chatId && claimB64) {
        const claim = decodeURIComponent(atob(claimB64));
        const option = optionB64 ? decodeURIComponent(atob(optionB64)) : "";
        await tg("sendChatAction", { chat_id: chatId, action: "typing" });
        const r = await factCheck(claim, option);
        await sendResult(chatId, claim, r);
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const msg = update.message ?? update.edited_message;
    const chatId = msg?.chat?.id;
    const chatType: string = msg?.chat?.type ?? "private";
    let text: string = (msg?.text ?? msg?.caption ?? "").trim();
    if (!chatId) return new Response(JSON.stringify({ ok: true }), { status: 200 });

    // In groups: only respond to @mentions, /commands, or replies to the bot
    const botUsername: string = (await tg("getMe", {}))?.result?.username ?? "";
    const isGroup = chatType === "group" || chatType === "supergroup";
    if (isGroup) {
      const mentioned = botUsername && text.toLowerCase().includes(`@${botUsername.toLowerCase()}`);
      const isReplyToBot = msg?.reply_to_message?.from?.username === botUsername;
      const isCommand = text.startsWith("/");
      if (!mentioned && !isReplyToBot && !isCommand) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (botUsername) text = text.replace(new RegExp(`@${botUsername}`, "gi"), "").trim();
    }
    if (botUsername) text = text.replace(new RegExp(`^(/\\w+)@${botUsername}`, "i"), "$1").trim();

    if (text === "/start" || text === "/help") {
      await tg("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: WELCOME_TELEGRAM,
      });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    // Image/video/link-only messages: guide the user to the forensic tool.
    if (!text && (msg?.photo || msg?.video || msg?.document || msg?.animation)) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "বটে ছবি বা ভিডিও যাচাই করা যায় না। ছবি/ডিপফেক যাচাই করতে আমাদের সাইটে যান: factcheckbd.org/forensic",
      });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    if (!text || text.length < 5) {
      await tg("sendMessage", { chat_id: chatId, text: "অনুগ্রহ করে যাচাই করার জন্য একটি দাবি লিখুন (কমপক্ষে ৫ অক্ষর)।" });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const claim = text.slice(0, 1000);
    await tg("sendChatAction", { chat_id: chatId, action: "typing" });
    const pending = await tg("sendMessage", { chat_id: chatId, text: "🔎 যাচাই করা হচ্ছে..." });
    const result = await factCheck(claim);
    const pendingId = pending?.result?.message_id;
    if (pendingId) await tg("deleteMessage", { chat_id: chatId, message_id: pendingId });

    if (result?.needs_clarification) {
      const claimB64 = btoa(encodeURIComponent(claim));
      const options: string[] = Array.isArray(result.options) ? result.options.slice(0, 4) : [];
      await tg("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: `❓ <b>${esc(result.question ?? "দাবিটি আরেকটু স্পষ্ট করুন")}</b>`,
        reply_markup: options.length
          ? { inline_keyboard: options.map((o) => [{ text: o.slice(0, 60), callback_data: `c|${claimB64}|${btoa(encodeURIComponent(o))}`.slice(0, 64) }]) }
          : undefined,
      });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    await sendResult(chatId, claim, result);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    console.error("telegram-webhook error:", e);
    const chatId = update?.message?.chat?.id ?? update?.callback_query?.message?.chat?.id;
    if (chatId) await tg("sendMessage", { chat_id: chatId, text: "⚠️ দুঃখিত, এই মুহূর্তে যাচাই করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }
});

async function sendResult(chatId: number, claim: string, r: any) {
  const text = buildVerdictMessage(claim, r, true);
  await tg("sendMessage", { chat_id: chatId, parse_mode: "HTML", text, link_preview_options: { is_disabled: true } });
}
