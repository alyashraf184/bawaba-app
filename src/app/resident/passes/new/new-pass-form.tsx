"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { PassError } from "@/components/passes/pass-error";
import { SharePanel } from "@/components/passes/share-panel";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createPass, type PassActionState } from "../actions";

export function NewPassForm({ today, maxDays }: { today: string; maxDays: number }) {
  const t = useTranslations("passes");
  const [state, formAction] = useActionState(createPass, {} satisfies PassActionState);
  const v = state.values ?? {};
  const [passType, setPassType] = useState<"single" | "multi">("single");

  if (state.share) {
    return (
      <div className="space-y-4">
        <SharePanel share={state.share} />
        <Button asChild variant="ghost" className="w-full">
          <Link href="/resident">{t("share.done")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <PassError error={state.error} maxDays={maxDays} />}

      <Field id="visitorName" label={t("form.visitorName")}>
        <Input
          id="visitorName"
          name="visitorName"
          defaultValue={v.visitorName}
          maxLength={100}
          required
          autoComplete="off"
        />
      </Field>

      <Field id="visitorPhone" label={t("form.visitorPhone")} hint={t("form.visitorPhoneHint")}>
        <Input
          id="visitorPhone"
          name="visitorPhone"
          defaultValue={v.visitorPhone}
          type="tel"
          dir="ltr"
          autoComplete="off"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="date" label={t("form.date")}>
          <Input
            id="date"
            name="date"
            type="date"
            min={today}
            defaultValue={v.date ?? today}
            required
          />
        </Field>
        <Field id="days" label={t("form.days")} hint={t("form.daysHint", { max: maxDays })}>
          <Input
            id="days"
            name="days"
            type="number"
            min={1}
            max={maxDays}
            defaultValue={v.days ?? 1}
            required
          />
        </Field>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("form.type")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["single", "multi"] as const).map((type) => (
            <label
              key={type}
              className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 has-checked:border-primary has-checked:bg-muted"
            >
              <input
                type="radio"
                name="passType"
                value={type}
                // Not "checked": React empties a form after each send and
                // puts back only the defaults, so the default follows the choice.
                defaultChecked={passType === type}
                onChange={() => setPassType(type)}
              />
              {t(`type.${type}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {passType === "multi" && (
        <Field id="maxUses" label={t("form.maxUses")} hint={t("form.maxUsesHint")}>
          <Input
            id="maxUses"
            name="maxUses"
            defaultValue={v.maxUses}
            type="number"
            min={1}
            max={100}
          />
        </Field>
      )}

      <Field id="note" label={t("form.note")} hint={t("form.noteHint")}>
        <Input id="note" name="note" defaultValue={v.note} maxLength={200} autoComplete="off" />
      </Field>

      <SubmitButton>{t("form.submit")}</SubmitButton>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
