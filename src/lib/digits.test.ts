import { describe, expect, it } from "vitest";

import { latinDigits } from "./digits";

describe("latinDigits", () => {
  it("converts Arabic-Indic and Persian digits and keeps everything else", () => {
    expect(latinDigits("٥٢-١٠١")).toBe("52-101");
    expect(latinDigits("۵۲-۴۰۱")).toBe("52-401");
    expect(latinDigits("Gate 3")).toBe("Gate 3");
  });
});
