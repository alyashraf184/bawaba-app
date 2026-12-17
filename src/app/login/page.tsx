import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { getSession, landingPathFor } from "@/lib/auth/session";

import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const session = await getSession();
  if (session.state !== "signed-out") redirect(landingPathFor(session));

  const { next, error } = await searchParams;
  const t = await getTranslations("signIn");

  return (
    <AuthCard title={t("title")} description={t("description")}>
      {/* `next` is checked again on the server after sign-in (safeNextPath). */}
      <LoginForm
        next={typeof next === "string" ? next : undefined}
        linkInvalid={error === "link"}
      />
      <p className="mt-6 text-center text-sm text-muted-foreground">{t("noAccount")}</p>
    </AuthCard>
  );
}
