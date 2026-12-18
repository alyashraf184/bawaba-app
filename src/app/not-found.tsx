import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";

/** Any unknown address, and every notFound() call. */
export default async function NotFound() {
  const t = await getTranslations("notFoundPage");
  return (
    <AuthCard title={t("title")} description={t("description")}>
      <Button asChild className="w-full">
        <Link href="/">{t("home")}</Link>
      </Button>
    </AuthCard>
  );
}
