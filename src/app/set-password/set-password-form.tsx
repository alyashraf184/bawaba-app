"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { SubmitButton } from "@/components/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { setPassword, type SetPasswordState } from "./actions";

export function SetPasswordForm() {
  const t = useTranslations();
  const [state, formAction] = useActionState(setPassword, {} satisfies SetPasswordState);

  const message = !state.error
    ? null
    : state.error === "unexpected"
      ? t("common.unexpectedError")
      : t(`setPassword.errors.${state.error}`);

  return (
    <form action={formAction} className="space-y-4">
      {message && (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="password">{t("setPassword.password")}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          dir="ltr"
          minLength={8}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm">{t("setPassword.confirm")}</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          dir="ltr"
          minLength={8}
          required
        />
      </div>
      <SubmitButton>{t("setPassword.submit")}</SubmitButton>
    </form>
  );
}
