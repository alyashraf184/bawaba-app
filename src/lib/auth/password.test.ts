import { describe, expect, it } from "vitest";

import { newPasswordSchema } from "./password";

function problem(password: string, confirm = password) {
  const result = newPasswordSchema.safeParse({ password, confirm });
  return result.success ? null : result.error.issues[0]?.message;
}

describe("newPasswordSchema", () => {
  it("accepts a matching password of 8+ characters", () => {
    expect(problem("correct horse")).toBeNull();
  });

  it("rejects short, mismatched and over-long passwords", () => {
    expect(problem("short")).toBe("tooShort");
    expect(problem("long enough", "different")).toBe("mismatch");
    expect(problem("ك".repeat(40))).toBe("tooLong"); // 80 bytes in UTF-8
  });
});
