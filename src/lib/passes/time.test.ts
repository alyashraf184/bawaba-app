import { describe, expect, it } from "vitest";

import { addDays, displayEnd, passWindow, startOfDay, todayIn } from "./time";

const CAIRO = "Africa/Cairo";

describe("startOfDay", () => {
  it("finds Cairo midnight in winter (UTC+2)", () => {
    expect(startOfDay("2026-12-17", CAIRO).toISOString()).toBe("2026-12-16T22:00:00.000Z");
  });

  it("finds Cairo midnight in summer (UTC+3)", () => {
    expect(startOfDay("2026-07-01", CAIRO).toISOString()).toBe("2026-06-30T21:00:00.000Z");
  });

  it("rejects malformed dates", () => {
    expect(() => startOfDay("17/12/2026", CAIRO)).toThrow();
  });
});

describe("todayIn", () => {
  it("uses the compound's date, not UTC's", () => {
    // 23:30 UTC on the 16th is already the 17th in Cairo.
    expect(todayIn(CAIRO, new Date("2026-12-16T23:30:00Z"))).toBe("2026-12-17");
  });
});

describe("addDays", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });
});

describe("passWindow", () => {
  it("starts now when the day has already begun", () => {
    const now = new Date("2026-12-17T10:00:00Z");
    const w = passWindow("2026-12-17", 1, CAIRO, now);
    expect(w.validFrom).toEqual(now);
    expect(w.validUntil.toISOString()).toBe("2026-12-17T22:00:00.000Z");
  });

  it("starts at midnight for a future day and covers whole days", () => {
    const now = new Date("2026-12-17T10:00:00Z");
    const w = passWindow("2026-12-20", 3, CAIRO, now);
    expect(w.validFrom.toISOString()).toBe("2026-12-19T22:00:00.000Z");
    expect(w.validUntil.toISOString()).toBe("2026-12-22T22:00:00.000Z");
  });
});

describe("displayEnd", () => {
  it("shows a midnight end as the last minute of the day before", () => {
    // 2026-12-18 00:00 in Cairo
    expect(displayEnd("2026-12-17T22:00:00Z", CAIRO).toISOString()).toBe(
      "2026-12-17T21:59:00.000Z",
    );
  });

  it("leaves other times alone", () => {
    expect(displayEnd("2026-12-17T10:30:00Z", CAIRO).toISOString()).toBe(
      "2026-12-17T10:30:00.000Z",
    );
  });
});
