"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { SubmitButton } from "@/components/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { requestPasswordReset } from "./actions";

export function ForgotPasswordForm() {
  const t = useTranslations();
  const [state, formAction] = useActionState(requestPasswordReset, { sent: false });

  return (
    <div className="space-y-4">
      {state.sent ? (
        <Alert>
          <AlertDescription>{t("forgotPassword.sent")}</AlertDescription>
        </Alert>
      ) : (
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("common.email")}</Label>
            <Input id="email" name="email" type="email" autoComplete="email" dir="ltr" required />
          </div>
          <SubmitButton>{t("forgotPassword.submit")}</SubmitButton>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="underline underline-offset-4">
          {t("common.backToSignIn")}
        </Link>
      </p>
    </div>
  );
}
