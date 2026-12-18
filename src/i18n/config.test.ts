import { describe, expect, it } from "vitest";

import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

import { localeDirection, resolveLocale } from "./config";

describe("resolveLocale", () => {
  it("prefers a valid cookie over the browser header", () => {
    expect(resolveLocale("en", "ar-EG,ar;q=0.9")).toBe("en");
  });

  it("ignores an invalid cookie", () => {
    expect(resolveLocale("fr", "en-US,en;q=0.9")).toBe("en");
  });

  it("follows Accept-Language quality order", () => {
    expect(resolveLocale(undefined, "fr;q=1, en;q=0.5, ar;q=0.8")).toBe("ar");
  });

  it("skips languages with q=0", () => {
    expect(resolveLocale(undefined, "en;q=0, ar;q=0.1")).toBe("ar");
  });

  it("defaults to Arabic", () => {
    expect(resolveLocale(undefined, null)).toBe("ar");
    expect(resolveLocale(undefined, "de-DE")).toBe("ar");
    expect(resolveLocale(undefined, "")).toBe("ar");
  });
});

describe("localeDirection", () => {
  it("is RTL for Arabic and LTR for English", () => {
    expect(localeDirection("ar")).toBe("rtl");
    expect(localeDirection("en")).toBe("ltr");
  });
});

function keyPaths(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? keyPaths(value as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

function texts(obj: object): string[] {
  return Object.values(obj).flatMap((value) =>
    typeof value === "object" && value !== null ? texts(value as object) : [String(value)],
  );
}

describe("message files", () => {
  it("Arabic and English define exactly the same keys", () => {
    expect(keyPaths(ar).sort()).toEqual(keyPaths(en).sort());
  });

  // In Arabic text, "52-101" shows as "101-52" and "010 1234 5678" as
  // "5678 1234 010" unless the example is isolated left-to-right: wrap it in
  // U+2066 ... U+2069 (invisible), or a <bdi> tag for t.rich.
  it("Arabic messages isolate number examples left-to-right", () => {
    const exposed = texts(ar)
      .map((text) => text.replace(/\u2066[^\u2069]*\u2069|<bdi>.*?<\/bdi>/g, ""))
      .filter((text) => /[0-9]+(?:[-/: ][0-9]+)+/.test(text));
    expect(exposed).toEqual([]);
  });
});
