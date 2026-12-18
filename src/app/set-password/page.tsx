import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { getSession } from "@/lib/auth/session";

import { SetPasswordForm } from "./set-password-form";

/** Reached from an invite or reset email (via /auth/confirm), or by a signed-in user. */
export default async function SetPasswordPage() {
  const session = await getSession();
  if (session.state === "signed-out") redirect("/login");

  const t = await getTranslations("setPassword");
  return (
    <AuthCard title={t("title")} description={t("description")}>
      <SetPasswordForm />
    </AuthCard>
  );
}
