import { describe, expect, it } from "vitest";

import { clientIp } from "./client-ip";

describe("clientIp", () => {
  it("prefers x-real-ip", () => {
    expect(
      clientIp(new Headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1" })),
    ).toBe("203.0.113.7");
  });

  it("takes the first x-forwarded-for address (the visitor)", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": " 2001:db8::1 , 10.0.0.1" }))).toBe(
      "2001:db8::1",
    );
  });

  it("returns null when there is no usable address", () => {
    expect(clientIp(new Headers())).toBeNull();
    expect(clientIp(new Headers({ "x-forwarded-for": "not an ip; drop table" }))).toBeNull();
  });
});
