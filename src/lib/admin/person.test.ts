import { describe, expect, it } from "vitest";

import { parsePersonFields } from "./person";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("parsePersonFields", () => {
  it("accepts a resident with a unit and cleans the phone and unit name", () => {
    expect(
      parsePersonFields(
        form({ fullName: "  Mona  ", phone: "010 1234 5678", unit: " ٥٢-١٠١ " }),
        "resident",
      ),
    ).toEqual({ data: { fullName: "Mona", phone: "+201012345678", unitLabel: "52-101" } });
  });

  it("treats an empty phone as no phone", () => {
    expect(parsePersonFields(form({ fullName: "Sami", phone: " " }), "guard")).toEqual({
      data: { fullName: "Sami", phone: null, unitLabel: null },
    });
  });

  it("ignores a unit for guards and admins", () => {
    expect(parsePersonFields(form({ fullName: "Sami", unit: "52-101" }), "admin")).toEqual({
      data: { fullName: "Sami", phone: null, unitLabel: null },
    });
  });

  it("rejects a missing name, a bad phone and a resident without a unit", () => {
    expect(parsePersonFields(form({ fullName: " " }), "guard")).toEqual({ error: "invalid_name" });
    expect(parsePersonFields(form({ fullName: "A", phone: "123" }), "guard")).toEqual({
      error: "invalid_phone",
    });
    expect(parsePersonFields(form({ fullName: "A", unit: "  " }), "resident")).toEqual({
      error: "unit_required",
    });
  });

  it("rejects hidden control characters in a name or unit", () => {
    expect(parsePersonFields(form({ fullName: "a\u0000" }), "guard")).toEqual({
      error: "invalid_name",
    });
    expect(parsePersonFields(form({ fullName: "A", unit: "52-101\u0000" }), "resident")).toEqual({
      error: "unit_required",
    });
  });
});
