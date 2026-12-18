import { describe, expect, it } from "vitest";

import { homePathFor, requiresSignIn, roleForPath, safeNextPath } from "./routes";

describe("roleForPath", () => {
  it("maps each area to its role", () => {
    expect(roleForPath("/admin")).toBe("admin");
    expect(roleForPath("/admin/units")).toBe("admin");
    expect(roleForPath("/resident")).toBe("resident");
    expect(roleForPath("/guard/scan")).toBe("guard");
  });

  it("does not match look-alike paths", () => {
    expect(roleForPath("/administrator")).toBeNull();
    expect(roleForPath("/guards")).toBeNull();
    expect(roleForPath("/login")).toBeNull();
    expect(roleForPath("/")).toBeNull();
    expect(roleForPath("/p/abc")).toBeNull();
  });
});

describe("requiresSignIn", () => {
  it("protects role areas and the set-password page", () => {
    expect(requiresSignIn("/guard")).toBe(true);
    expect(requiresSignIn("/set-password")).toBe(true);
  });

  it("leaves public pages open", () => {
    for (const path of ["/", "/login", "/forgot-password", "/auth/confirm", "/p/token"]) {
      expect(requiresSignIn(path)).toBe(false);
    }
  });
});

describe("safeNextPath", () => {
  it("keeps a path inside the user's own area", () => {
    expect(safeNextPath("/resident/passes", "resident")).toBe("/resident/passes");
  });

  it("falls back to home for another role's area", () => {
    expect(safeNextPath("/admin", "resident")).toBe(homePathFor("resident"));
  });

  it("rejects open-redirect tricks", () => {
    for (const next of [
      "https://evil.com",
      "//evil.com",
      "/\\evil.com",
      "/resident//evil.com",
      "/resident/../admin",
      "/resident?x=1",
      "javascript:alert(1)",
      "",
      undefined,
      null,
      42,
    ]) {
      expect(safeNextPath(next, "resident")).toBe("/resident");
    }
  });
});
