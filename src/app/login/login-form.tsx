"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { SubmitButton } from "@/components/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { signIn, type SignInState } from "./actions";

export function LoginForm({ next, linkInvalid }: { next?: string; linkInvalid: boolean }) {
  const t = useTranslations();
  const [state, formAction] = useActionState(signIn, {} satisfies SignInState);

  const message =
    state.error === "invalid"
      ? t("signIn.errors.invalid")
      : state.error === "tooManyAttempts"
        ? t("signIn.errors.tooManyAttempts", { minutes: state.retryMinutes ?? 15 })
        : state.error === "rateLimited"
          ? t("signIn.errors.rateLimited")
          : state.error === "unexpected"
            ? t("common.unexpectedError")
            : linkInvalid
              ? t("signIn.errors.linkInvalid")
              : null;

  return (
    <form action={formAction} className="space-y-4">
      {message && (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      {next && <input type="hidden" name="next" value={next} />}
      <div className="space-y-2">
        <Label htmlFor="email">{t("common.email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          dir="ltr"
          required
          defaultValue={state.email}
          aria-invalid={state.error === "invalid" || undefined}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">{t("common.password")}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          dir="ltr"
          required
          aria-invalid={state.error === "invalid" || undefined}
        />
      </div>
      <SubmitButton>{t("signIn.submit")}</SubmitButton>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="underline underline-offset-4">
          {t("signIn.forgotPassword")}
        </Link>
      </p>
    </form>
  );
}
