import { describe, expect, it } from "vitest";

import { nameSchema, parseLabels } from "./labels";
import { cleanLabel, floorUnitLabels } from "./unit-names";

describe("parseLabels", () => {
  it("splits lines, trims, collapses spaces and drops blanks and repeats", () => {
    expect(parseLabels(" Villa 21 \r\n\nVilla   22\nVilla 21\n  \nB2-04")).toEqual([
      "Villa 21",
      "Villa 22",
      "B2-04",
    ]);
  });

  it("treats Arabic digits as the same name", () => {
    expect(parseLabels("52-101\n٥٢-١٠١\n۵۲-۲۰۱")).toEqual(["52-101", "52-201"]);
  });

  it("returns nothing for empty input", () => {
    expect(parseLabels("\n \n")).toEqual([]);
  });
});

describe("cleanLabel", () => {
  it("cleans one name", () => {
    expect(cleanLabel("  ٥٢-١٠١ ")).toBe("52-101");
  });
});

describe("floorUnitLabels", () => {
  it("names each floor building-floor01", () => {
    expect(floorUnitLabels(52, 53, 4)).toEqual([
      "52-101",
      "52-201",
      "52-301",
      "52-401",
      "53-101",
      "53-201",
      "53-301",
      "53-401",
    ]);
  });

  it("makes 480 units for 120 buildings of 4 floors", () => {
    const labels = floorUnitLabels(1, 120, 4);
    expect(labels).toHaveLength(480);
    expect(labels.at(-1)).toBe("120-401");
  });

  it("makes nothing for an empty range", () => {
    expect(floorUnitLabels(5, 4, 4)).toEqual([]);
  });
});

describe("nameSchema", () => {
  it("accepts a clean name and refuses hidden control characters", () => {
    expect(nameSchema.parse(" ٥٢-١٠١ ")).toBe("52-101");
    expect(nameSchema.safeParse("Gate\u00001").success).toBe(false);
  });
});
