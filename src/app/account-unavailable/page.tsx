import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { SignOutButton } from "@/components/sign-out-button";
import { getSession, landingPathFor } from "@/lib/auth/session";

/** Shown to someone who signed in but whose account is disabled or has no profile. */
export default async function AccountUnavailablePage() {
  const session = await getSession();
  if (session.state !== "unavailable") redirect(landingPathFor(session));

  const t = await getTranslations("accountUnavailable");
  return (
    <AuthCard title={t("title")} description={t("description")}>
      <SignOutButton />
    </AuthCard>
  );
}
