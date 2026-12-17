"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { setLocale } from "@/i18n/actions";

export function LanguageSwitcher() {
  const t = useTranslations("language");
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      await setLocale(locale === "ar" ? "en" : "ar");
      router.refresh();
    });
  }

  return (
    <Button variant="outline" onClick={toggle} disabled={isPending} aria-label={t("label")}>
      <Languages data-icon="inline-start" />
      {t("switchTo")}
    </Button>
  );
}
