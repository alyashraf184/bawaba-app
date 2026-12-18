"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { floorUnitLabels, MAX_UNITS_AT_ONCE } from "@/lib/admin/unit-names";
import { latinDigits } from "@/lib/digits";

import { generateUnits, type AddUnitsState } from "./actions";
import { AddResult } from "./add-result";

const FIELDS = ["fromBuilding", "toBuilding", "floors"] as const;
type Field = (typeof FIELDS)[number];
const MAX = { fromBuilding: 9999, toBuilding: 9999, floors: 20 } satisfies Record<Field, number>;
const EMPTY = { fromBuilding: "", toBuilding: "", floors: "" } satisfies Record<Field, string>;
const EXAMPLE = { fromBuilding: "1", toBuilding: "120", floors: "4" } satisfies Record<
  Field,
  string
>;

/** Buildings × floors: buildings 1 to 120 with 4 floors make 1-101 … 120-401. */
export function GenerateUnitsForm() {
  const t = useTranslations("admin.units");
  const [state, formAction] = useActionState(generateUnits, {} satisfies AddUnitsState);
  const [typed, setTyped] = useState<Record<Field, string>>(EMPTY);
  // After each send React empties the inputs (or refills them on an error):
  // keep the preview in step with what they now show.
  const [shownState, setShownState] = useState(state);
  if (state !== shownState) {
    setShownState(state);
    setTyped({ ...EMPTY, ...state.values });
  }

  const n = (f: Field) => Number(latinDigits(typed[f]));
  const ready = FIELDS.every((f) => /^\d+$/.test(latinDigits(typed[f])) && n(f) >= 1);
  const count = ready ? Math.max(0, n("toBuilding") - n("fromBuilding") + 1) * n("floors") : 0;
  const preview =
    count > 0 && count <= MAX_UNITS_AT_ONCE
      ? floorUnitLabels(n("fromBuilding"), n("toBuilding"), n("floors"))
      : [];

  return (
    // React empties the form after each send: the values come back on an error.
    <form action={formAction} className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        {FIELDS.map((f) => (
          <div key={f} className="space-y-2">
            <Label htmlFor={f}>{t(`range.${f}`)}</Label>
            <Input
              id={f}
              name={f}
              inputMode="numeric"
              placeholder={EXAMPLE[f]}
              maxLength={String(MAX[f]).length}
              defaultValue={state.values?.[f]}
              onChange={(e) => setTyped((prev) => ({ ...prev, [f]: e.target.value }))}
              required
              autoComplete="off"
            />
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {preview.length > 0
          ? t.rich("range.preview", {
              count: preview.length,
              first: preview[0]!,
              last: preview.at(-1)!,
              // Unit names here are digits only: set them left-to-right.
              bdi: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
            })
          : count > MAX_UNITS_AT_ONCE
            ? t("range.tooMany", { count })
            : t("range.hint")}
      </p>
      <AddResult state={state} />
      <SubmitButton>{t("range.submit")}</SubmitButton>
    </form>
  );
}
