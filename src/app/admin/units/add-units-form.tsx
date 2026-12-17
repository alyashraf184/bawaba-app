"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useActionState } from "react";

import { AdminError } from "@/components/admin/admin-error";
import { SubmitButton } from "@/components/submit-button";
import { Label } from "@/components/ui/label";

import { addUnits, type AddUnitsState } from "./actions";

const SHOW_SKIPPED = 10;

export function AddUnitsForm() {
  const t = useTranslations("admin.units");
  const format = useFormatter();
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
          defaultValue={state.labels}
          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        />
        <p className="text-xs text-muted-foreground">{t("addHint")}</p>
      </div>
      {state.error && <AdminError error={state.error} />}
      {state.added !== undefined && (
        <p role="status" className="text-sm">
          {t("added", { count: state.added })}
          {state.skipped?.length
            ? ` ${t("skipped", {
                count: state.skipped.length,
                // The first few names are enough to recognise a mistake.
                labels:
                  format.list(state.skipped.slice(0, SHOW_SKIPPED), { type: "unit" }) +
                  (state.skipped.length > SHOW_SKIPPED ? "…" : ""),
              })}`
            : ""}
        </p>
      )}
      <SubmitButton>{t("add")}</SubmitButton>
    </form>
  );
}
