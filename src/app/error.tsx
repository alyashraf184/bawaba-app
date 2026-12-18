"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";

/**
 * Shown when a page fails to render (e.g. the database could not be reached).
 * SECURITY: never show `error` itself; in production it carries no details
 * anyway, and the real error is in the server logs.
 */
export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations("errorPage");
  return (
    <AuthCard title={t("title")} description={t("description")}>
      <div className="flex flex-col gap-2">
        <Button className="w-full" onClick={() => retry()}>
          {t("retry")}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/">{t("home")}</Link>
        </Button>
      </div>
    </AuthCard>
  );
}
