import { describe, expect, it } from "vitest";

import { cleanCodeInput, tokenFromScan } from "./scan-input";

const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_abcde";

describe("tokenFromScan", () => {
  it("accepts a bare token", () => {
    expect(TOKEN).toHaveLength(43);
    expect(tokenFromScan(TOKEN)).toBe(TOKEN);
    expect(tokenFromScan(` ${TOKEN}\n`)).toBe(TOKEN);
  });

  it("takes the token from a pass link", () => {
    expect(tokenFromScan(`https://gate.example.com/p/${TOKEN}`)).toBe(TOKEN);
    expect(tokenFromScan(`https://gate.example.com/p/${TOKEN}?utm=x`)).toBe(TOKEN);
  });

  it("rejects anything else", () => {
    for (const text of ["", "hello", TOKEN.slice(1), `${TOKEN}x`, `https://x.com/q/${TOKEN}`]) {
      expect(tokenFromScan(text)).toBeNull();
    }
  });
});

describe("cleanCodeInput", () => {
  it("keeps up to six digits", () => {
    expect(cleanCodeInput("12 34-567")).toBe("123456");
  });

  it("converts Arabic-Indic and Persian digits", () => {
    expect(cleanCodeInput("٤١٨٢٦٧")).toBe("418267");
    expect(cleanCodeInput("۴۱۸")).toBe("418");
  });
});
