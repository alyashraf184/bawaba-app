"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { AdminError } from "@/components/admin/admin-error";
import { Field } from "@/components/field";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { latinDigits } from "@/lib/digits";
import type { CompoundSettings } from "@/lib/admin/settings";
import { PASS_DAYS, RETENTION_DAYS } from "@/lib/admin/settings-limits";

import { saveSettings, type SettingsState } from "./actions";

export function SettingsForm({ current }: { current: CompoundSettings }) {
  const t = useTranslations("admin.settings");
  const [state, formAction, pending] = useActionState(saveSettings, {} satisfies SettingsState);
  // After an error, show what was typed; otherwise the saved settings.
  const v = state.values;

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        // Fewer days deletes older visitor details at tonight's cleanup, for good.
        const typed = Number(
          latinDigits(String(new FormData(e.currentTarget).get("retentionDays"))),
        );
        if (
          typed < current.retentionDays &&
          !window.confirm(t("retentionLowerConfirm", { days: typed }))
        ) {
          e.preventDefault();
        }
      }}
      className="space-y-5"
    >
      {state.error && <AdminError error={state.error} />}
      <Field id="name" label={t("name")}>
        <Input
          id="name"
          name="name"
          defaultValue={v?.name ?? current.name}
          maxLength={100}
          required
          autoComplete="off"
        />
      </Field>
      <Field
        id="passDays"
        label={t("passDays")}
        hint={t("passDaysHint", { min: PASS_DAYS.min, max: PASS_DAYS.max })}
      >
        <Input
          id="passDays"
          name="passDays"
          inputMode="numeric"
          dir="ltr"
          defaultValue={v?.passDays ?? current.maxPassDays}
          required
          autoComplete="off"
          className="max-w-32"
        />
      </Field>
      <Field
        id="retentionDays"
        label={t("retentionDays")}
        hint={t("retentionDaysHint", { min: RETENTION_DAYS.min, max: RETENTION_DAYS.max })}
      >
        <Input
          id="retentionDays"
          name="retentionDays"
          inputMode="numeric"
          dir="ltr"
          defaultValue={v?.retentionDays ?? current.retentionDays}
          required
          autoComplete="off"
          className="max-w-32"
        />
      </Field>
      {state.saved && !pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("saved")}
        </p>
      )}
      <SubmitButton>{t("save")}</SubmitButton>
    </form>
  );
}
