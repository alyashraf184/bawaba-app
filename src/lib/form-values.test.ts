import { describe, expect, it } from "vitest";

import { formValues } from "./form-values";

describe("formValues", () => {
  it("reads the named fields as text, missing ones as empty", () => {
    const form = new FormData();
    form.set("name", "Gate 1");
    form.set("other", "ignored");
    expect(formValues(form, ["name", "missing"])).toEqual({ name: "Gate 1", missing: "" });
  });

  it("caps long text and ignores uploaded files", () => {
    const form = new FormData();
    form.set("note", "x".repeat(1000));
    form.set("file", new Blob(["data"]));
    expect(formValues(form, ["note", "file"], 10)).toEqual({ note: "x".repeat(10), file: "" });
  });
});
