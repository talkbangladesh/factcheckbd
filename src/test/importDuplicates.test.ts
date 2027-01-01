import { describe, it, expect, beforeEach, vi } from "vitest";
import { validateRecord } from "@/lib/bulkImport";

/** Regression: duplicate detection must page past the 1000-row API cap. */
type Row = Record<string, any>;
const db: { fact_checks: Row[] } = { fact_checks: [] };
const PAGE = 1000;

const makeBuilder = () => {
  const state: any = { range: null, filters: [] as [string, any][] };
  const builder: any = {
    select: () => builder,
    order: () => builder,
    limit: () => builder,
    eq: (c: string, v: any) => (state.filters.push([c, v]), builder),
    in: (c: string, values: any[]) => (state.filters.push([c, values]), builder),
    maybeSingle: async () => ({ data: null, error: null }),
    range: (a: number, b: number) => ((state.range = [a, b]), builder),
    insert: (payload: Row | Row[]) => {
      const saved = (Array.isArray(payload) ? payload : [payload]).map((r) => ({
        id: crypto.randomUUID(),
        ...r,
      }));
      db.fact_checks.push(...saved);
      return {
        ...builder,
        select: () => ({
          ...builder,
          maybeSingle: async () => ({ data: saved[0] ?? null, error: null }),
          then: (resolve: any) => resolve({ data: saved, error: null }),
        }),
      };
    },
    update: (patch: Row) => ((state.patch = patch), builder),
    then: (resolve: any) => {
      if (state.patch) return resolve({ data: null, error: null });
      let rows = db.fact_checks.filter((r) =>
        state.filters.every(([c, v]) => (Array.isArray(v) ? v.includes(r[c]) : r[c] === v)),
      );
      // Emulate PostgREST: never return more than PAGE rows.
      const [from, to] = state.range ?? [0, PAGE - 1];
      rows = rows.slice(from, Math.min(to + 1, from + PAGE));
      return resolve({ data: rows, error: null });
    },
  };
  return builder;
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (t: string) => {
      if (t === "import_runs") {
        const s: any = {
          insert: () => s, update: () => s, select: () => s,
          eq: async () => ({ data: null, error: null }),
          maybeSingle: async () => ({ data: { id: "run-1" }, error: null }),
          then: (r: any) => r({ data: null, error: null }),
        };
        return s;
      }
      return makeBuilder();
    },
  },
}));

const { startImportJob } = await import("@/lib/importJob");

describe("duplicate detection at scale", () => {
  beforeEach(() => {
    db.fact_checks = Array.from({ length: 1500 }, (_, i) => ({
      id: `id-${i}`,
      slug: `existing-fact-${i}`,
      title: `Existing fact ${i}`,
      published: true,
    }));
  });

  it("detects duplicates stored beyond the 1000-row API page cap", async () => {
    const rows = [
      { title: "Existing fact 1400", claim: "c", verdict: "true", slug: "existing-fact-1400" },
      { title: "Brand new claim here", claim: "c", verdict: "false" },
    ].map((r, i) => validateRecord(r, i + 1));

    const summary = await startImportJob({ records: rows, fileName: "dupes.csv", dupeMode: "skip" });
    expect(summary!.skipped).toBe(1);
    expect(summary!.imported).toBe(1);
    expect(db.fact_checks.length).toBe(1501);
  });

  it("matches duplicate titles case/whitespace-insensitively", async () => {
    const rows = [{ title: "  EXISTING FACT 1200  ", claim: "c", verdict: "true" }].map((r, i) =>
      validateRecord(r, i + 1),
    );
    const summary = await startImportJob({ records: rows, fileName: "t.csv", dupeMode: "skip" });
    expect(summary!.skipped).toBe(1);
    expect(summary!.imported).toBe(0);
  });
});

describe("validation rules", () => {
  it("rejects unknown verdicts and missing fields, but auto-corrects soft issues", () => {
    const recs = [
      { title: "Good row", claim: "c", verdict: "false", publication_date: "2026-01-15" },
      { title: "Bad verdict", claim: "c", verdict: "definitely-maybe" },
      { title: "Bad date", claim: "c", verdict: "true", publication_date: "not-a-date" },
      { claim: "no title", verdict: "true" },
    ].map((r, i) => validateRecord(r, i + 1));
    expect(recs[0].data).toBeTruthy();
    expect(recs[1].errors[0]).toContain("Unknown verdict");
    expect(recs[2].data).toBeTruthy();
    expect(recs[2].warnings?.join()).toContain("Unreadable date");
    expect(recs[3].errors).toContain("Missing title");
    expect(recs.filter((r) => r.data).length).toBe(2);
  });

  it("reads Excel-style headers, DD/MM/YYYY dates and language aliases", () => {
    const rec = validateRecord(
      {
        "\uFEFFTitle ": "Excel row",
        Claim: "c",
        Verdict: "MISLEADING",
        "Publication Date": "15/01/2026",
        Language: "Bangla",
        Confidence: "85%",
      },
      1,
    );
    expect(rec.errors).toEqual([]);
    expect(rec.data!.verdict).toBe("misleading");
    expect(rec.data!.language).toBe("bn");
    expect(rec.data!.confidence).toBe(85);
    expect(rec.data!.created_at?.slice(0, 10)).toBe("2026-01-15");
  });

  it("reports the exact field when a required claim is missing", () => {
    const rec = validateRecord({ title: "Has a title", verdict: "true" }, 7);
    expect(rec.data).toBeUndefined();
    expect(rec.errors).toContain("Missing claim (field: claim)");
  });
});

