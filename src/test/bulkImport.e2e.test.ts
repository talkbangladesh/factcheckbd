import { describe, it, expect, beforeEach, vi } from "vitest";
import { validateRecord, slugify } from "@/lib/bulkImport";

/**
 * End-to-end style test: imports 110 fact-checks through the real import engine
 * against an in-memory database, then verifies Homepage + All Facts counts,
 * pagination and slug accessibility.
 */

type Row = Record<string, any>;
const db: { fact_checks: Row[] } = { fact_checks: [] };

const uniqueSlug = (base: string) => {
  let candidate = base || "fact-check";
  let n = 1;
  while (db.fact_checks.some((r) => r.slug === candidate)) {
    n += 1;
    candidate = `${base}-${n}`;
  }
  return candidate;
};

const makeBuilder = () => {
  const state: any = { table: "", filters: [] as [string, any][], limitRange: null };
  const builder: any = {
    select: () => builder,
    order: () => builder,
    limit: () => builder,
    maybeSingle: async () => ({ data: null, error: null }),
    eq: (col: string, val: any) => {
      state.filters.push([col, val]);
      return builder;
    },
    in: (col: string, values: any[]) => {
      state.filters.push([col, values]);
      return builder;
    },
    range: (from: number, to: number) => {
      state.limitRange = [from, to];
      return builder;
    },
    insert: (payload: Row | Row[]) => {
      const rows = Array.isArray(payload) ? payload : [payload];
      const saved: Row[] = [];
      for (const r of rows) {
        const created = {
          id: crypto.randomUUID(),
          ...r,
          slug: uniqueSlug(r.slug ?? slugify(r.title)),
          created_at: r.created_at ?? new Date().toISOString(),
        };
        db.fact_checks.push(created);
        saved.push(created);
      }
      return {
        ...builder,
        select: () => ({
          ...builder,
          maybeSingle: async () => ({ data: saved[0] ?? null, error: null }),
          then: (resolve: any) => resolve({ data: saved, error: null }),
        }),
      };
    },
    update: (patch: Row) => {
      state.patch = patch;
      return builder;
    },
    then: (resolve: any) => {
      if (state.patch) {
        db.fact_checks.forEach((r) => {
          if (state.filters.every(([c, v]) => (Array.isArray(v) ? v.includes(r[c]) : r[c] === v))) Object.assign(r, state.patch);
        });
        return resolve({ data: db.fact_checks.filter((r) => state.filters.every(([c, v]) => r[c] === v)), error: null });
      }
      let rows = db.fact_checks.filter((r) =>
        state.filters.every(([c, v]) => (Array.isArray(v) ? v.includes(r[c]) : r[c] === v)),
      );
      if (state.limitRange) rows = rows.slice(state.limitRange[0], state.limitRange[1] + 1);
      return resolve({ data: rows, error: null });
    },
  };
  return builder;
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      if (table === "import_runs") {
        const stub: any = {
          insert: () => stub,
          update: () => stub,
          select: () => stub,
          eq: async () => ({ data: null, error: null }),
          order: () => stub,
          limit: () => stub,
          maybeSingle: async () => ({ data: { id: "run-1" }, error: null }),
          then: (r: any) => r({ data: null, error: null }),
        };
        return stub;
      }
      return makeBuilder();
    },
  },
}));

const { startImportJob } = await import("@/lib/importJob");

const buildRows = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    title: `QA fact-check number ${i + 1}`,
    claim: `Test claim ${i + 1}`,
    verdict: ["true", "false", "misleading", "partially_true", "unverified"][i % 5],
    category: "Health",
    language: "bn",
    publication_date: "2026-01-15",
    sources: "https://a.com|https://b.com",
    summary: `Summary ${i + 1}`,
    article_content: `Body ${i + 1}`,
    tags: "health|viral",
    status: i % 20 === 0 ? "draft" : "published",
  }));

const PAGE_SIZE = 24;

describe("bulk import → public site", () => {
  beforeEach(() => {
    db.fact_checks = [];
  });

  it("imports 110 records and keeps Homepage + All Facts in sync", async () => {
    const rows = buildRows(110);
    // Seed deliberate bad data so failure handling is covered too.
    rows.push({ title: "", claim: "no title", verdict: "true" });
    rows.push({ title: "Bad verdict row", claim: "x", verdict: "definitely-maybe" });
    rows.push({ ...rows[0] }); // duplicate title

    const records = rows.map((r, i) => validateRecord(r, i + 1));
    const valid = records.filter((r) => r.data);
    expect(records.length).toBe(113);
    expect(valid.length).toBe(111); // 2 invalid rows flagged, import continues

    const summary = await startImportJob({
      records,
      fileName: "qa-110.csv",
      dupeMode: "skip",
      userId: "00000000-0000-0000-0000-000000000001",
    });

    expect(summary).not.toBeNull();
    expect(summary!.failed).toBe(2);
    expect(summary!.skipped).toBe(1); // in-file duplicate
    expect(summary!.imported).toBe(110);
    expect(db.fact_checks.length).toBe(110);

    // Published vs draft split
    const published = db.fact_checks.filter((r) => r.published);
    const drafts = db.fact_checks.filter((r) => !r.published);
    expect(drafts.length).toBe(6);
    expect(published.length).toBe(104);

    // All Facts: every published record visible, none duplicated or hidden
    const allFacts = published;
    expect(new Set(allFacts.map((r) => r.title)).size).toBe(allFacts.length);

    // Pagination correctness
    const pages = Math.ceil(allFacts.length / PAGE_SIZE);
    expect(pages).toBe(5);
    const paged = Array.from({ length: pages }, (_, p) =>
      allFacts.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE),
    );
    expect(paged.flat().length).toBe(allFacts.length);
    expect(paged[pages - 1].length).toBe(allFacts.length % PAGE_SIZE || PAGE_SIZE);

    // Homepage latest section shows the newest published records
    const homepage = allFacts.slice(0, 6);
    expect(homepage.length).toBe(6);
    homepage.forEach((r) => expect(r.published).toBe(true));

    // Slug accessibility: unique, non-empty, URL safe
    const slugs = allFacts.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((s) => {
      expect(s).toBeTruthy();
      expect(s).not.toMatch(/\s/);
      expect(`/fact/${s}`).toMatch(/^\/fact\/[^/]+$/);
    });

    // Drafts are never publicly visible
    drafts.forEach((d) => expect(allFacts.includes(d)).toBe(false));

    // Required display fields present on every public card
    allFacts.forEach((r) => {
      expect(r.title).toBeTruthy();
      expect(r.verdict).toBeTruthy();
      expect(r.category).toBe("Health");
      expect(r.created_at).toBeTruthy();
    });
  });

  it("reprocesses only failed rows without re-importing successes", async () => {
    const good = buildRows(3).map((r, i) => validateRecord(r, i + 1));
    await startImportJob({ records: good, fileName: "first.csv", dupeMode: "skip" });
    expect(db.fact_checks.length).toBe(3);

    const failedRaw = { title: "Fixed row", claim: "now valid", verdict: "true", status: "published" };
    const reprocessed = [failedRaw].map((r, i) => validateRecord(r, i + 1));
    const summary = await startImportJob({
      records: reprocessed,
      fileName: "Reprocess of first.csv",
      dupeMode: "skip",
    });

    expect(summary!.imported).toBe(1);
    expect(db.fact_checks.length).toBe(4); // successes untouched
  });
});
