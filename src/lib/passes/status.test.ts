import { describe, expect, it } from "vitest";

import { displayStatus } from "./status";

const now = new Date("2026-12-17T10:00:00Z");
const pass = (status: "active" | "used" | "revoked" | "expired", from: string, until: string) => ({
  status,
  valid_from: from,
  valid_until: until,
});

describe("displayStatus", () => {
  it("shows stored final states as they are", () => {
    expect(displayStatus(pass("used", "2026-12-17T00:00Z", "2026-12-18T00:00Z"), now)).toBe("used");
    expect(displayStatus(pass("revoked", "2026-12-17T00:00Z", "2026-12-18T00:00Z"), now)).toBe(
      "revoked",
    );
  });

  it("treats an active pass past its end as expired", () => {
    expect(displayStatus(pass("active", "2026-12-16T00:00Z", "2026-12-17T09:00Z"), now)).toBe(
      "expired",
    );
  });

  it("knows passes that have not started yet", () => {
    expect(displayStatus(pass("active", "2026-12-18T00:00Z", "2026-12-19T00:00Z"), now)).toBe(
      "upcoming",
    );
    expect(displayStatus(pass("active", "2026-12-17T00:00Z", "2026-12-18T00:00Z"), now)).toBe(
      "active",
    );
  });
});
