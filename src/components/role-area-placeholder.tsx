import { useTranslations } from "next-intl";

import type { Profile } from "@/lib/auth/session";

type PlaceholderProfile = Profile & { role: "admin" | "guard" };

/** Landing content of a role area until its real screens are built. */
export function RoleAreaPlaceholder({ profile }: { profile: PlaceholderProfile }) {
  const t = useTranslations("areas");

  return (
    <main className="mx-auto max-w-3xl space-y-3 p-6">
      <h1 className="text-2xl font-bold">{t("greeting", { name: profile.fullName })}</h1>
      <p>{t(profile.role)}</p>
      <p className="text-muted-foreground">{t("comingSoon")}</p>
    </main>
  );
}
