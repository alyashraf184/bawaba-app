import { describe, expect, it } from "vitest";

import { parsePersonFields } from "./person";

const UNIT = "b0000000-0000-4000-8000-000000000001";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("parsePersonFields", () => {
  it("accepts a resident with a unit and normalises the phone", () => {
    expect(
      parsePersonFields(
        form({ fullName: "  Mona  ", phone: "010 1234 5678", unitId: UNIT }),
        "resident",
      ),
    ).toEqual({ data: { fullName: "Mona", phone: "+201012345678", unitId: UNIT } });
  });

  it("treats an empty phone as no phone", () => {
    expect(parsePersonFields(form({ fullName: "Sami", phone: " " }), "guard")).toEqual({
      data: { fullName: "Sami", phone: null, unitId: null },
    });
  });

  it("ignores a unit for guards and admins", () => {
    expect(parsePersonFields(form({ fullName: "Sami", unitId: UNIT }), "admin")).toEqual({
      data: { fullName: "Sami", phone: null, unitId: null },
    });
  });

  it("rejects a missing name, a bad phone and a resident without a unit", () => {
    expect(parsePersonFields(form({ fullName: " " }), "guard")).toEqual({ error: "invalid_name" });
    expect(parsePersonFields(form({ fullName: "A", phone: "123" }), "guard")).toEqual({
      error: "invalid_phone",
    });
    expect(parsePersonFields(form({ fullName: "A", unitId: "x" }), "resident")).toEqual({
      error: "unit_required",
    });
  });
});
