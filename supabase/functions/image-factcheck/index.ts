/**
 * FactCheckBD — Multimodal image fact-checking pipeline.
 *
 * IMAGE -> OCR + VISUAL ANALYSIS -> CLAIM EXTRACTION -> ARCHIVE SEARCH ->
 * EVIDENCE DISCOVERY -> VERIFICATION -> DRAFT -> (human review happens in /admin)
 *
 * The function never publishes. It only produces a reviewable case.
 */
import {
  corsHeaders, json, sb, audit, callModel, discoverEvidence, searchArchive,
  getCaller, normalizeVerdict, caseId, sniffMime, rateLimited, PipelineError,
  LOVABLE_API_KEY,
} from "../_shared/factcheck-core.ts";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

const EXTRACT_TOOL = {
  type: "function",
  function: {
    name: "report_image_reading",
    description: "Return OCR text, visual content description and the claim(s) the image makes.",
    parameters: {
      type: "object",
      properties: {
        ocr_text: { type: "string", description: "Verbatim text visible in the image, original script preserved." },
        ocr_language: { type: "string", enum: ["bn", "en", "mixed", "none", "other"] },
        detected_entities: { type: "array", items: { type: "string" } },
        dates: { type: "array", items: { type: "string" } },
        locations: { type: "array", items: { type: "string" } },
        organizations: { type: "array", items: { type: "string" } },
        people: { type: "array", items: { type: "string" } },
        visual_description: { type: "string" },
        visual_elements: { type: "array", items: { type: "string" } },
        image_kind: {
          type: "string",
          enum: ["photograph", "screenshot", "social_media_post", "news_screenshot", "poster", "meme", "document", "chart", "illustration", "other"],
        },
        manipulation_indicators: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              detail: { type: "string" },
              severity: { type: "string", enum: ["none", "low", "medium", "high"] },
            },
            required: ["label", "detail", "severity"],
            additionalProperties: false,
          },
        },
        ai_generation_probability: { type: "integer" },
        manipulation_probability: { type: "integer" },
        image_assessment_confidence: { type: "string", enum: ["high", "medium", "low"] },
        primary_claim: { type: "string", description: "The main fact-checkable claim, in the image's language." },
        secondary_claims: { type: "array", items: { type: "string" } },
        claim_type: { type: "string", enum: ["explicit", "implicit", "contextual", "none"] },
        claim_entities: { type: "array", items: { type: "string" } },
        claim_date: { type: "string" },
        claim_location: { type: "string" },
        search_query: { type: "string", description: "Best web search query in the claim's language to verify it." },
        search_query_en: { type: "string", description: "English translation of the search query." },
      },
      required: ["ocr_text", "ocr_language", "visual_description", "image_kind", "primary_claim", "claim_type", "search_query"],
      additionalProperties: false,
    },
  },
};

const VERIFY_TOOL = {
  type: "function",
  function: {
    name: "report_verification",
    description: "Return the verification conclusion and a publication-ready fact-check draft.",
    parameters: {
      type: "object",
      properties: {
        verdict: { type: "string", enum: ["true", "false", "misleading", "partially_true", "unverified"] },
        confidence: { type: "integer" },
        insufficient_evidence: { type: "boolean" },
        reasoning_summary: { type: "string" },
        image_context_finding: {
          type: "string",
          enum: ["authentic_and_correct_context", "authentic_but_false_context", "possibly_altered", "possibly_ai_generated", "original_source_found", "undetermined"],
        },
        image_investigation: { type: "string" },
        evidence: {
          type: "array",
          items: {
            type: "object",
            properties: {
              source_url: { type: "string" },
              source_title: { type: "string" },
              source_type: { type: "string", enum: ["news", "government", "fact_check", "social_media", "academic", "archive", "other"] },
              published_at: { type: "string" },
              supports_claim: { type: "boolean" },
              contradicts_claim: { type: "boolean" },
              relevance_score: { type: "integer" },
              summary: { type: "string" },
            },
            required: ["source_url", "source_title", "supports_claim", "contradicts_claim", "summary"],
            additionalProperties: false,
          },
        },
        draft_title: { type: "string" },
        draft_summary: { type: "string" },
        draft_body: { type: "string" },
        draft_category: { type: "string" },
        draft_tags: { type: "array", items: { type: "string" } },
        seo_title: { type: "string" },
        meta_description: { type: "string" },
        social_copy: { type: "string" },
        duplicate_of_existing: { type: "boolean" },
      },
      required: ["verdict", "confidence", "reasoning_summary", "image_investigation", "evidence", "draft_title", "draft_summary", "draft_body"],
      additionalProperties: false,
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) throw new PipelineError("ai_unavailable", "AI service is not configured.", 503);

    const caller = await getCaller(req);
    if (!caller) {
      return json({ error: "unauthorized", message: "Please sign in to fact-check an image." }, 401);
    }
    if (rateLimited(caller.id, 8)) {
      return json({ error: "rate_limited", message: "Too many image fact-checks. Please try again in a few minutes." }, 429);
    }

    const body = await req.json().catch(() => null);
    const dataUrl: unknown = body?.image;
    const userContext = String(body?.user_context ?? "").slice(0, 2000);

    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
      return json({ error: "invalid_input", message: "This file could not be processed as a valid image." }, 400);
    }
    const b64 = dataUrl.split(",")[1] ?? "";
    if (b64.length * 0.75 > MAX_BYTES) {
      return json({ error: "too_large", message: "Image exceeds the 8MB upload limit." }, 400);
    }
    let bytes: Uint8Array;
    try {
      const bin = atob(b64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      return json({ error: "invalid_input", message: "This file could not be processed as a valid image." }, 400);
    }
    const sniffed = sniffMime(bytes);
    if (!sniffed || !ALLOWED.includes(sniffed)) {
      return json({ error: "invalid_input", message: "Unsupported image format. Please upload JPG, JPEG, PNG or WEBP." }, 400);
    }

    const imageHash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    ).map((x) => x.toString(16).padStart(2, "0")).join("");

    // --- Duplicate image detection -------------------------------------------------
    const dupRes = await sb(
      `image_fact_checks?image_hash=eq.${imageHash}&select=id,case_id,status,draft_title,ai_verdict,fact_check_id&order=created_at.desc&limit=1`,
    );
    const dupRows = dupRes.ok ? await dupRes.json() : [];
    if (dupRows[0]) {
      return json({ duplicate: true, existing_case: dupRows[0] }, 200);
    }

    const todayISO = new Date().toISOString().slice(0, 10);

    // === STEP 1 — OCR, visual analysis and claim extraction ========================
    const readSystem = `You are FactCheckBD's multimodal image analyst (Bangladesh, IFCN-style newsroom).
Today is ${todayISO} (Asia/Dhaka).
Read the image carefully and return structured findings.
OCR: transcribe ALL visible text verbatim — Bangla, English or mixed. Preserve the original script, numbers and dates. Never translate inside ocr_text.
CLAIM EXTRACTION: identify what the image asserts. A claim may be
 - explicit (text in the image states it),
 - implicit (an old/unrelated photo presented as a current event),
 - contextual (the photo is real but its date, place or event is wrong).
If the user supplied context, treat it as the claim being circulated.
MANIPULATION: report only signals you actually observe. Missing metadata is NEVER evidence of manipulation.
Use probabilistic language. Never assert that an image is definitely fake or definitely AI-generated.
If there is no readable text, return ocr_text as an empty string and ocr_language "none" — do not invent text.`;

    const read = await callModel({
      system: readSystem,
      toolName: "report_image_reading",
      tool: EXTRACT_TOOL,
      content: [
        {
          type: "text",
          text:
            `Analyse this image for fact-checking.\n` +
            (userContext ? `User-supplied context / claim: ${userContext}\n` : "User supplied no context.\n") +
            `File signals: ${JSON.stringify({ format: sniffed, bytes: bytes.byteLength, metadata: body?.metadata ?? {} })}`,
        },
        { type: "image_url", image_url: { url: dataUrl } },
      ],
    });

    const r = read.parsed;
    const primaryClaim = String(r.primary_claim ?? userContext ?? "").trim();
    const ocrText = String(r.ocr_text ?? "");

    // === STEP 2 — existing FactCheckBD archive search ==============================
    const matches = await searchArchive(primaryClaim || userContext, ocrText);

    // === STEP 3 — evidence discovery ===============================================
    const queries = [r.search_query, r.search_query_en].filter(Boolean).slice(0, 2) as string[];
    const evidenceRaw: any[] = [];
    for (const q of queries) {
      const found = await discoverEvidence(q, 5);
      for (const f of found) {
        if (!evidenceRaw.some((e) => e.source_url === f.source_url)) evidenceRaw.push(f);
      }
    }

    // === STEP 4 — verification + draft generation ==================================
    const verifySystem = `You are FactCheckBD's senior verification editor. Today is ${todayISO} (Asia/Dhaka).
You receive: the image reading (OCR, visual analysis, extracted claim), previously published FactCheckBD fact-checks, and web evidence.

RULES
- Use ONLY the supplied web evidence and archive entries as sources. NEVER invent a URL, outlet or date.
- Distinguish image authenticity from claim accuracy. A real photograph presented with a false date, place or event is "misleading" (real image, false context) — say so explicitly in image_investigation.
- A claim is "true" only when the evidence confirms the SAME event at the SAME time and place.
- If evidence is insufficient, contradictory or absent: set insufficient_evidence true, verdict "unverified", and keep confidence low. Never invent a verdict.
- confidence is your confidence in the verification conclusion, not in the image being unusual.
- Never make definitive statements about AI generation, face identity or allegations against individuals; use probabilistic wording.

DRAFT (FactCheckBD house format, written in Bangla when the claim is Bangla, otherwise English)
- draft_title: clear, non-sensational, max 14 words.
- draft_summary: one short sentence explaining the verdict.
- draft_body: markdown with these sections in order — "## দাবি"/"## Claim", "## অনুসন্ধান"/"## Analysis", "## ছবি যাচাই"/"## Image investigation", "## উপসংহার"/"## Conclusion". State plainly what the image really shows and whether it is authentic, old, miscontextualised, altered or possibly AI-generated.
- draft_category: pick one of রাজনীতি (Politics), সরকার (Government), স্বাস্থ্য (Health), ভাইরাল ভিডিও, সোশ্যাল মিডিয়া, ধর্মীয়, আন্তর্জাতিক.
- Only include evidence entries that came from the supplied list.`;

    const verify = await callModel({
      system: verifySystem,
      toolName: "report_verification",
      tool: VERIFY_TOOL,
      content: JSON.stringify({
        image_reading: r,
        user_context: userContext || null,
        existing_factchecks: matches,
        web_evidence: evidenceRaw,
      }),
    });

    const v = verify.parsed;
    const allowedUrls = new Set(evidenceRaw.map((e) => e.source_url));
    const evidence = (Array.isArray(v.evidence) ? v.evidence : [])
      .filter((e: any) => e?.source_url && allowedUrls.has(e.source_url))
      .slice(0, 8);

    const insufficient = Boolean(v.insufficient_evidence) || evidence.length === 0;
    const verdict = insufficient ? "unverified" : normalizeVerdict(v.verdict);
    const confidence = insufficient
      ? Math.min(40, Math.max(0, Number(v.confidence) || 0))
      : Math.max(0, Math.min(100, Number(v.confidence) || 0));

    const id = caseId();
    const insertRes = await sb("image_fact_checks", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        case_id: id,
        user_id: caller.id,
        image_path: body?.image_path ?? null,
        image_url: body?.image_url ?? null,
        thumbnail_url: body?.thumbnail_url ?? null,
        image_hash: imageHash,
        file_name: body?.file_name ?? null,
        file_size: bytes.byteLength,
        mime_type: sniffed,
        image_metadata: body?.metadata ?? {},
        user_context: userContext || null,
        ocr_text: ocrText,
        ocr_language: r.ocr_language ?? null,
        ocr_entities: {
          detected_entities: r.detected_entities ?? [],
          dates: r.dates ?? [],
          locations: r.locations ?? [],
          organizations: r.organizations ?? [],
          people: r.people ?? [],
        },
        extracted_claim: primaryClaim || null,
        secondary_claims: r.secondary_claims ?? [],
        claim_type: r.claim_type ?? null,
        claim_date: r.claim_date ?? null,
        claim_location: r.claim_location ?? null,
        image_analysis: {
          visual_description: r.visual_description ?? "",
          visual_elements: r.visual_elements ?? [],
          image_kind: r.image_kind ?? null,
          manipulation_indicators: r.manipulation_indicators ?? [],
          ai_generation_probability: r.ai_generation_probability ?? null,
          manipulation_probability: r.manipulation_probability ?? null,
          assessment_confidence: r.image_assessment_confidence ?? "low",
        },
        source_analysis: {
          image_context_finding: v.image_context_finding ?? "undetermined",
          image_investigation: v.image_investigation ?? "",
          search_queries: queries,
        },
        db_matches: matches,
        ai_verdict: verdict,
        confidence,
        reasoning_summary: v.reasoning_summary ?? "",
        evidence_count: evidence.length,
        draft_title: v.draft_title ?? null,
        draft_summary: v.draft_summary ?? null,
        draft_body: v.draft_body ?? null,
        draft_category: v.draft_category ?? null,
        draft_tags: Array.isArray(v.draft_tags) ? v.draft_tags.slice(0, 8) : [],
        seo_title: v.seo_title ?? v.draft_title ?? null,
        meta_description: v.meta_description ?? v.draft_summary ?? null,
        social_copy: v.social_copy ?? null,
        analysis_status: insufficient ? "insufficient_evidence" : "completed",
        status: "pending_review",
        provider: "lovable-ai-gateway",
        model: verify.model,
      }),
    });

    if (!insertRes.ok) {
      console.error("case insert failed", insertRes.status, await insertRes.text());
      throw new PipelineError("save_failed", "The analysis finished but the case could not be saved.", 500);
    }
    const saved = (await insertRes.json())[0];

    if (evidence.length) {
      await sb("image_evidence", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(
          evidence.map((e: any) => ({
            image_fact_check_id: saved.id,
            source_url: e.source_url,
            source_title: e.source_title ?? null,
            source_type: e.source_type ?? "other",
            published_at: e.published_at ?? null,
            supports_claim: Boolean(e.supports_claim),
            contradicts_claim: Boolean(e.contradicts_claim),
            relevance_score: Math.max(0, Math.min(100, Number(e.relevance_score) || 0)),
            summary: e.summary ?? null,
          })),
        ),
      });
    }

    await audit({
      action: "image_case_analyzed",
      actor: caller.id,
      actor_email: caller.email,
      image_fact_check_id: saved.id,
      metadata: {
        image_hash: imageHash,
        model: verify.model,
        provider_response_id: verify.responseId,
        verdict,
        confidence,
        evidence_count: evidence.length,
        archive_matches: matches.length,
        search_queries: queries,
        analysis_status: insufficient ? "insufficient_evidence" : "completed",
      },
    });

    return json({ case: saved, evidence, matches, insufficient_evidence: insufficient });
  } catch (e) {
    if (e instanceof PipelineError) {
      return json({ error: e.code, message: e.message }, e.status);
    }
    console.error("image-factcheck failed", e);
    return json({ error: "analysis_error", message: "We couldn't complete the image fact-check. Please try again." }, 502);
  }
});