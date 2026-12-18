import { describe, expect, it } from "vitest";

import { normalizePhone, passUrl, whatsAppUrl } from "./share";

describe("normalizePhone", () => {
  it("turns Egyptian mobile numbers into international form", () => {
    expect(normalizePhone("010 1234 5678")).toBe("+201012345678");
    expect(normalizePhone("0122-345-6789")).toBe("+201223456789");
  });

  it("accepts Arabic-Indic and Persian digits", () => {
    expect(normalizePhone("٠١٠ ١٢٣٤ ٥٦٧٨")).toBe("+201012345678");
    expect(normalizePhone("+٢٠ ١٠١ ٢٣٤ ٥٦٧٨")).toBe("+201012345678");
    expect(normalizePhone("۰۱۰۱۲۳۴۵۶۷۸")).toBe("+201012345678");
  });

  it("keeps international numbers", () => {
    expect(normalizePhone("+20 101 234 5678")).toBe("+201012345678");
    expect(normalizePhone("00971501234567")).toBe("+971501234567");
  });

  it("rejects anything else", () => {
    for (const bad of ["", "12345", "abc", "+0123456789", "01012345", "+2010123456789012345"]) {
      expect(normalizePhone(bad)).toBeNull();
    }
  });
});

describe("passUrl", () => {
  it("builds the public pass link", () => {
    expect(passUrl("abc_-1", "https://gate.example.com")).toBe("https://gate.example.com/p/abc_-1");
  });
});

describe("whatsAppUrl", () => {
  it("encodes the message and the number", () => {
    expect(whatsAppUrl("Hi & bye", "+201012345678")).toBe(
      "https://wa.me/201012345678?text=Hi%20%26%20bye",
    );
  });

  it("works without a number", () => {
    expect(whatsAppUrl("مرحبا")).toBe("https://wa.me/?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7");
  });
});
