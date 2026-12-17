import { useTranslations } from "next-intl";

import { LanguageSwitcher } from "@/components/language-switcher";

export default function Home() {
  const t = useTranslations();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold">{t("app.name")}</h1>
        <p className="text-lg text-muted-foreground">{t("app.tagline")}</p>
      </div>
      <p>{t("home.comingSoon")}</p>
      <div>
        <LanguageSwitcher />
      </div>
    </main>
  );
}
