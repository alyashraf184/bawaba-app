"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { SubmitButton } from "@/components/submit-button";
import { Label } from "@/components/ui/label";

import { addUnits, type AddUnitsState } from "./actions";
import { AddResult } from "./add-result";

/** Any names, one per line (for units that do not follow building-floor). */
export function AddUnitsForm() {
  const t = useTranslations("admin.units");
  const [state, formAction] = useActionState(addUnits, {} satisfies AddUnitsState);

  return (
    // React empties the form after each send; on an error it refills the box.
    <form action={formAction} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="labels">{t("addLabel")}</Label>
        <textarea
          id="labels"
          name="labels"
          rows={4}
          required
          defaultValue={state.values?.labels}
          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        />
        <p className="text-xs text-muted-foreground">{t("addHint")}</p>
      </div>
      <AddResult state={state} />
      <SubmitButton>{t("add")}</SubmitButton>
    </form>
  );
}
