/**
 * FactCheckBD — human editorial review actions for image fact-check cases.
 * Actions: approve (publish through the existing fact_checks pipeline), save, reject, reanalyze-flag.
 * Publication authority stays with admins/editors only.
 */
import {
  corsHeaders, json, sb, audit, getCaller, isStaff, normalizeVerdict, PipelineError,
} from "../_shared/factcheck-core.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const caller = await getCaller(req);
    if (!caller) return json({ error: "unauthorized", message: "Sign in required." }, 401);
    if (!(await isStaff(caller.id))) {
      return json({ error: "forbidden", message: "Editor or admin access required." }, 403);
    }

    const body = await req.json().catch(() => null);
    const action = String(body?.action ?? "");
    const id = String(body?.id ?? "");
    if (!id) return json({ error: "invalid_input", message: "Missing case id." }, 400);

    const caseRes = await sb(`image_fact_checks?id=eq.${id}&select=*&limit=1`);
    const rows = caseRes.ok ? await caseRes.json() : [];
    const c = rows[0];
    if (!c) return json({ error: "not_found", message: "Case not found." }, 404);

    const edits = body?.edits ?? {};
    const patch: Record<string, unknown> = {};
    for (const k of ["draft_title", "draft_summary", "draft_body", "draft_category", "ocr_text", "extracted_claim", "seo_title", "meta_description", "social_copy", "reviewer_notes"]) {
      if (typeof edits[k] === "string") patch[k] = edits[k];
    }
    if (typeof edits.ai_verdict === "string") patch.ai_verdict = normalizeVerdict(edits.ai_verdict);
    if (edits.confidence != null) patch.confidence = Math.max(0, Math.min(100, Number(edits.confidence) || 0));
    if (Array.isArray(edits.draft_tags)) patch.draft_tags = edits.draft_tags.slice(0, 8);

    const changedFields = Object.keys(patch);

    if (action === "save") {
      patch.reviewer_id = caller.id;
      await sb(`image_fact_checks?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(patch) });
      await audit({ action: "image_case_edited", actor: caller.id, actor_email: caller.email, image_fact_check_id: id, metadata: { changed_fields: changedFields } });
      return json({ ok: true, status: c.status });
    }

    if (action === "reject") {
      await sb(`image_fact_checks?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...patch, status: "rejected", reviewer_id: caller.id, reviewed_at: new Date().toISOString() }),
      });
      await audit({ action: "image_case_rejected", actor: caller.id, actor_email: caller.email, image_fact_check_id: id, metadata: { notes: patch.reviewer_notes ?? null } });
      return json({ ok: true, status: "rejected" });
    }

    if (action === "reanalyze") {
      await sb(`image_fact_checks?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...patch, status: "reanalysis_requested", reviewer_id: caller.id }),
      });
      await audit({ action: "image_case_reanalysis_requested", actor: caller.id, actor_email: caller.email, image_fact_check_id: id, metadata: {} });
      return json({ ok: true, status: "reanalysis_requested" });
    }

    if (action !== "approve") return json({ error: "invalid_input", message: "Unknown action." }, 400);

    // ---------------- APPROVE & PUBLISH (reuses the existing fact_checks pipeline) ----
    if (c.status === "published" && c.fact_check_id) {
      return json({ error: "already_published", message: "This case is already published." }, 409);
    }

    const merged = { ...c, ...patch };
    const title = String(merged.draft_title ?? "").trim();
    const claim = String(merged.extracted_claim ?? merged.user_context ?? "").trim();
    if (!title || !claim) {
      return json({ error: "invalid_draft", message: "A title and a claim are required before publishing." }, 400);
    }

    const evRes = await sb(`image_evidence?image_fact_check_id=eq.${id}&select=source_url,source_title&order=relevance_score.desc`);
    const ev = evRes.ok ? await evRes.json() : [];
    const sources = ev.map((e: any) => ({ title: e.source_title ?? e.source_url, url: e.source_url }));

    const pubRes = await sb("fact_checks", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        title,
        claim,
        verdict: normalizeVerdict(merged.ai_verdict),
        summary: merged.draft_summary ?? null,
        body: merged.draft_body ?? null,
        category: merged.draft_category ?? null,
        tags: merged.draft_tags ?? [],
        sources,
        confidence: Math.max(0, Math.min(100, Number(merged.confidence) || 0)),
        language: merged.ocr_language === "en" ? "en" : "bn",
        image_url: merged.image_url ?? null,
        seo_title: merged.seo_title ?? title,
        meta_description: merged.meta_description ?? merged.draft_summary ?? null,
        author_id: caller.id,
        author_name: caller.email,
        published: true,
        slug: "",
      }),
    });

    if (!pubRes.ok) {
      const detail = await pubRes.text();
      console.error("publish failed", pubRes.status, detail);
      throw new PipelineError("publish_failed", "Publishing failed. The fact-check was not saved.", 500);
    }
    const published = (await pubRes.json())[0];

    await sb(`image_fact_checks?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...patch,
        status: "published",
        fact_check_id: published.id,
        reviewer_id: caller.id,
        reviewed_at: new Date().toISOString(),
        published_at: new Date().toISOString(),
      }),
    });

    await audit({
      action: "image_case_approved_published",
      actor: caller.id,
      actor_email: caller.email,
      image_fact_check_id: id,
      fact_check_id: published.id,
      metadata: {
        slug: published.slug,
        verdict: published.verdict,
        confidence: published.confidence,
        source_count: sources.length,
        editor_changed_fields: changedFields,
      },
    });

    return json({ ok: true, status: "published", fact_check: { id: published.id, slug: published.slug, title: published.title } });
  } catch (e) {
    if (e instanceof PipelineError) return json({ error: e.code, message: e.message }, e.status);
    console.error("image-review failed", e);
    return json({ error: "review_error", message: "The review action failed. Please try again." }, 500);
  }
});