import { describe, expect, it } from "vitest";

import { parseSettings, settingsValuesFrom } from "./settings";

const ok = { name: "Demo", passDays: "30", retentionDays: "90" };

describe("parseSettings", () => {
  it("accepts and cleans valid settings", () => {
    expect(
      parseSettings({ name: "  Demo   Compound ", passDays: "٣٠", retentionDays: " 90 " }),
    ).toEqual({
      settings: { name: "Demo Compound", maxPassDays: 30, retentionDays: 90 },
    });
  });

  it("refuses an empty or too long name", () => {
    expect(parseSettings({ ...ok, name: "   " })).toEqual({ error: "invalid_name" });
    expect(parseSettings({ ...ok, name: "x".repeat(101) })).toEqual({ error: "invalid_name" });
    expect(parseSettings({ ...ok, name: "Demo\u0000" })).toEqual({ error: "invalid_name" });
  });

  it("keeps pass days between 1 and 365 whole days", () => {
    for (const passDays of ["0", "366", "2.5", "", "-3", "1e2", "ten"]) {
      expect(parseSettings({ ...ok, passDays })).toEqual({ error: "invalid_pass_days" });
    }
    expect(parseSettings({ ...ok, passDays: "365" })).toHaveProperty("settings.maxPassDays", 365);
  });

  it("keeps visitor details between 7 and 3650 days", () => {
    for (const retentionDays of ["6", "3651", "", "99999"]) {
      expect(parseSettings({ ...ok, retentionDays })).toEqual({ error: "invalid_retention_days" });
    }
    expect(parseSettings({ ...ok, retentionDays: "7" })).toHaveProperty(
      "settings.retentionDays",
      7,
    );
  });
});

describe("settingsValuesFrom", () => {
  it("reads missing fields as empty and cuts very long input", () => {
    const form = new FormData();
    form.set("name", "x".repeat(1000));
    expect(settingsValuesFrom(form)).toEqual({
      name: "x".repeat(200),
      passDays: "",
      retentionDays: "",
    });
  });
});
