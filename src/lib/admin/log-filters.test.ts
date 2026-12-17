import { describe, expect, it } from "vitest";

import { logHref, parseLogFilters } from "./log-filters";

const TODAY = "2026-12-17";
const GATE = "a0000000-0000-4000-8000-000000000101";

describe("parseLogFilters", () => {
  it("defaults to today, all gates, all results, first page", () => {
    expect(parseLogFilters({}, TODAY)).toEqual({ date: TODAY, gate: null, result: null, page: 1 });
  });

  it("reads valid filters", () => {
    expect(
      parseLogFilters({ date: "2026-12-01", gate: GATE, result: "denied", page: "3" }, TODAY),
    ).toEqual({ date: "2026-12-01", gate: GATE, result: "denied", page: 3 });
  });

  it("ignores invalid or future values", () => {
    expect(
      parseLogFilters(
        { date: "2026-12-18", gate: "x' or 1=1", result: "maybe", page: "-2" },
        TODAY,
      ),
    ).toEqual({ date: TODAY, gate: null, result: null, page: 1 });
    expect(parseLogFilters({ date: "2026-02-30", page: "1.5" }, TODAY)).toMatchObject({
      date: TODAY,
      page: 1,
    });
  });

  it("uses the first value when a filter is repeated", () => {
    expect(parseLogFilters({ result: ["granted", "denied"] }, TODAY).result).toBe("granted");
  });
});

describe("logHref", () => {
  it("leaves defaults out of the address", () => {
    expect(logHref({ date: TODAY, gate: null, result: null, page: 1 }, TODAY)).toBe("/admin/log");
    expect(logHref({ date: "2026-12-01", gate: GATE, result: "granted", page: 2 }, TODAY)).toBe(
      `/admin/log?date=2026-12-01&gate=${GATE}&result=granted&page=2`,
    );
  });
});
