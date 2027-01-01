import { describe, expect, it } from "vitest";
import { safeAuthDestination, rememberAuthDestination, readAuthDestination, clearAuthDestination } from "@/lib/authRedirect";

describe("admin sign-in destination", () => {
  it("preserves /admin including query and fragment", () => {
    expect(safeAuthDestination("/admin?tab=images#queue")).toBe("/admin?tab=images#queue");
  });
  it("rejects external redirects and auth loops", () => {
    for (const path of ["https://evil.test", "//evil.test", "/\\evil.test", "/auth", "/auth?next=/admin"]) {
      expect(safeAuthDestination(path)).toBe("/");
    }
  });
  it("retains the admin destination across OAuth navigation then clears it", () => {
    rememberAuthDestination("/admin");
    expect(readAuthDestination()).toBe("/admin");
    clearAuthDestination();
    expect(readAuthDestination()).toBe("/");
  });
});