import { getTranslations } from "next-intl/server";

import { requireRole } from "@/lib/auth/session";

import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const profile = await requireRole("admin");
  const t = await getTranslations("admin.settings");
  const { name, maxPassDays, retentionDays } = profile.compound;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <section className="rounded-xl border p-4">
        <SettingsForm current={{ name, maxPassDays, retentionDays }} />
      </section>
    </main>
  );
}
