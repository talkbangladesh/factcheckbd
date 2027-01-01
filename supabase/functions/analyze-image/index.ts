const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const MAX_BYTES = 8 * 1024 * 1024; // 8MB decoded
const MAX_PIXELS = 80_000_000; // decompression-bomb guard
const ALLOWED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const PROVIDER = "lovable-ai-gateway";
const MODEL = "google/gemini-3.6-flash";
const PROCESSING_VERSION = "forensics-2.0";
const TIMEOUT_MS = 60_000;

// --- simple in-memory rate limit: 10 scans / 10 min per IP ---
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 10;
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > LIMIT;
}

/** Detect real container from magic bytes — never trust the client extension/MIME. */
function sniffMime(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (
    b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) return "image/webp";
  return null;
}

/** Intrinsic dimensions straight from the byte stream (bomb protection). */
function readDimensions(b: Uint8Array, mime: string): { width: number; height: number } | null {
  try {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (mime === "image/png") return { width: dv.getUint32(16), height: dv.getUint32(20) };
    if (mime === "image/webp") {
      const fmt = String.fromCharCode(b[12], b[13], b[14], b[15]);
      if (fmt === "VP8X") return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
      if (fmt === "VP8 ") return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
      if (fmt === "VP8L") {
        const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
      return null;
    }
    if (mime === "image/jpeg") {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
        }
        i += 2 + dv.getUint16(i + 2);
      }
    }
  } catch { /* ignore */ }
  return null;
}

const SYSTEM = `You are a digital image forensics analyst for a public-interest fact-checking organisation.
Assess the supplied image for AI-generation signals, manipulation signals and overall authenticity.
Consider: synthetic texture/noise patterns, repetitive generative patterns, lighting and shadow consistency,
anatomical and fine-detail artifacts (hands, teeth, eyes, jewellery, text in image), perspective/geometry errors,
edge/compression inconsistencies, splicing, cloning and resampling traces, local noise inconsistency,
and any visible generator signature or watermark. You are also given client-derived file/EXIF signals.
CRITICAL CALIBRATION RULES:
- Absent or stripped EXIF metadata is NEVER on its own evidence of AI generation or manipulation. Do not treat it as such.
- Probability and confidence are different things. Report low confidence whenever the visual evidence is weak, the image is small/low-resolution, or the signals conflict — even if your probability estimate is not near 50.
- If the forensic signals are insufficient, use verdict "inconclusive", confidence "low", and say so plainly.
- Never claim certainty and never invent findings you did not actually observe.
Probabilities are integers 0-100; ai_probability + authentic_probability must equal 100.
integrity_score is 0-100 describing how technically consistent/undisturbed the file appears (100 = no inconsistencies found); it is NOT an authenticity or AI score.
Write the explanation as a professional forensic note, clear English, 2-4 sentences.`;

const TOOL = {
  type: "function",
  function: {
    name: "report_forensics",
    description: "Return the structured image forensics assessment.",
    parameters: {
      type: "object",
      properties: {
        ai_probability: { type: "integer" },
        authentic_probability: { type: "integer" },
        manipulation_probability: { type: "integer" },
        integrity_score: { type: "integer" },
        confidence: { type: "string", enum: ["high", "medium", "low"] },
        verdict: {
          type: "string",
          enum: ["likely_ai_generated", "possibly_ai_generated", "likely_authentic", "possible_manipulation", "likely_manipulated", "inconclusive"],
        },
        technical_findings: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              detail: { type: "string" },
              severity: { type: "string", enum: ["none", "low", "medium", "high"] },
              category: { type: "string", enum: ["ai_generation", "manipulation", "metadata", "compression", "other"] },
            },
            required: ["label", "detail", "severity"],
            additionalProperties: false,
          },
        },
        explanation: { type: "string" },
        generator_signature: { type: "string" },
      },
      required: [
        "ai_probability",
        "authentic_probability",
        "manipulation_probability",
        "confidence",
        "verdict",
        "technical_findings",
        "explanation",
      ],
      additionalProperties: false,
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  const fail = (error: string, message: string, status: number, analysis_status = "unavailable") =>
    json({ error, message, analysis_status }, status);

  try {
    if (!LOVABLE_API_KEY) {
      return fail("service_unavailable", "Detection service temporarily unavailable. No automated verdict was generated.", 503);
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (rateLimited(ip)) {
      return fail("rate_limited", "Too many analysis requests. Please try again in a few minutes.", 429);
    }

    const body = await req.json().catch(() => null);
    const dataUrl: unknown = body?.image;
    const clientMime: string = String(body?.mime_type ?? "").toLowerCase();
    const fileMeta = body?.metadata && typeof body.metadata === "object" ? body.metadata : {};

    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
      return fail("invalid_input", "This file could not be processed as a valid image.", 400, "error");
    }
    if (clientMime && !ALLOWED.includes(clientMime)) {
      return fail("invalid_input", "Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP.", 400, "error");
    }

    const b64 = dataUrl.split(",")[1] ?? "";
    if (b64.length * 0.75 > MAX_BYTES) {
      return fail("too_large", "Image exceeds the 8MB upload limit.", 400, "error");
    }

    let bytes: Uint8Array;
    try {
      const bin = atob(b64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      return fail("invalid_input", "This file could not be processed as a valid image.", 400, "error");
    }
    if (bytes.byteLength > MAX_BYTES) {
      return fail("too_large", "Image exceeds the 8MB upload limit.", 400, "error");
    }

    // Magic-byte verification — the authoritative format check.
    const sniffed = sniffMime(bytes);
    if (!sniffed || !ALLOWED.includes(sniffed)) {
      return fail("invalid_input", "Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP.", 400, "error");
    }

    const dims = readDimensions(bytes, sniffed);
    if (dims) {
      if (dims.width < 8 || dims.height < 8) {
        return fail("invalid_input", "This file could not be processed as a valid image.", 400, "error");
      }
      if (dims.width * dims.height > MAX_PIXELS) {
        return fail("invalid_input", "Image dimensions are too large to analyse safely.", 400, "error");
      }
    }

    const fileSignals = {
      detected_format: sniffed,
      declared_mime: clientMime || null,
      mime_matches_content: !clientMime || clientMime === sniffed || (clientMime === "image/jpg" && sniffed === "image/jpeg"),
      byte_size: bytes.byteLength,
      intrinsic_dimensions: dims,
      client_metadata: fileMeta,
    };

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        signal: ac.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_API_KEY}` },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: SYSTEM },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text:
                    "Perform a forensic authenticity assessment of this image and call report_forensics with your findings.\n\n" +
                    `File and metadata signals (client-derived, treat as supporting context only): ${JSON.stringify(fileSignals)}`,
                },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
          tools: [TOOL],
          tool_choice: { type: "function", function: { name: "report_forensics" } },
        }),
      });
    } catch (e) {
      clearTimeout(timer);
      const aborted = (e as Error)?.name === "AbortError";
      console.error("gateway request failed", e);
      return fail(
        aborted ? "timeout" : "service_unavailable",
        aborted
          ? "The forensic analysis timed out. Please try again."
          : "Detection service temporarily unavailable. No automated verdict was generated.",
        504,
      );
    }
    clearTimeout(timer);

    if (res.status === 429) return fail("rate_limited", "Detection service is busy. Try again shortly.", 429);
    if (res.status === 402) return fail("service_unavailable", "Detection service credits exhausted.", 402);
    if (!res.ok) {
      console.error("gateway error", res.status, await res.text());
      return fail("service_unavailable", "Detection service temporarily unavailable. No automated verdict was generated.", 502);
    }

    const data = await res.json();
    const call = data?.choices?.[0]?.message?.tool_calls?.[0];
    if (!call?.function?.arguments) {
      return fail("invalid_response", "We couldn't complete the forensic analysis. Please try again.", 502, "error");
    }

    let parsed: any;
    try {
      parsed = JSON.parse(call.function.arguments);
    } catch {
      return fail("invalid_response", "We couldn't complete the forensic analysis. Please try again.", 502, "error");
    }

    const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
    const ai = clamp(parsed.ai_probability);
    const verdicts = [
      "likely_ai_generated", "possibly_ai_generated", "likely_authentic",
      "possible_manipulation", "likely_manipulated", "inconclusive",
    ];
    const verdict = verdicts.includes(parsed.verdict) ? parsed.verdict : "inconclusive";
    const confidence = ["high", "medium", "low"].includes(parsed.confidence) ? parsed.confidence : "low";

    const result = {
      ai_probability: ai,
      authentic_probability: 100 - ai,
      manipulation_probability: clamp(parsed.manipulation_probability),
      integrity_score: parsed.integrity_score == null ? null : clamp(parsed.integrity_score),
      confidence,
      verdict,
      technical_findings: Array.isArray(parsed.technical_findings) ? parsed.technical_findings.slice(0, 10) : [],
      explanation: String(parsed.explanation ?? ""),
      generator_signature: parsed.generator_signature ? String(parsed.generator_signature) : null,
      analysis_status: verdict === "inconclusive" ? "inconclusive" : "completed",
      forensic_maps_available: false,
      file_signals: fileSignals,
      provider: PROVIDER,
      model: MODEL,
      model_version: MODEL,
      processing_version: PROCESSING_VERSION,
      provider_response_id: data?.id ?? null,
      analyzed_at: new Date().toISOString(),
    };

    return json(result);
  } catch (e) {
    console.error("analyze-image failed", e);
    return fail("analysis_error", "We couldn't complete the forensic analysis. Please try again.", 502, "error");
  }
});
