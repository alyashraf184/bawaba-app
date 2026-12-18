import { describe, expect, it } from "vitest";

import { isPlainText } from "./text";

describe("isPlainText", () => {
  it("accepts names in any script", () => {
    expect(isPlainText("Nour H.")).toBe(true);
    expect(isPlainText("نور حسن")).toBe(true);
    expect(isPlainText("52-101")).toBe(true);
  });

  it("refuses control characters", () => {
    for (const text of ["a\u0000", "a\tb", "a\nb", "\u001f", "a\u007f", "a\u0085"]) {
      expect(isPlainText(text)).toBe(false);
    }
  });
});
