import { describe, expect, it } from "vitest";

import { parseLabels } from "./labels";

describe("parseLabels", () => {
  it("splits lines, trims, collapses spaces and drops blanks and repeats", () => {
    expect(parseLabels(" Villa 21 \r\n\nVilla   22\nVilla 21\n  \nB2-04")).toEqual([
      "Villa 21",
      "Villa 22",
      "B2-04",
    ]);
  });

  it("returns nothing for empty input", () => {
    expect(parseLabels("\n \n")).toEqual([]);
  });
});
