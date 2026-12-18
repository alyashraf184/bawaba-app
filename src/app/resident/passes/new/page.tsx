import { getTranslations } from "next-intl/server";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { todayIn } from "@/lib/passes/time";

import { NewPassForm } from "./new-pass-form";

export default async function NewPassPage() {
  const profile = await requireRole("resident");
  const t = await getTranslations("passes.form");

  return (
    <main className="mx-auto max-w-lg p-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{t("title")}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <NewPassForm
            today={todayIn(profile.compound.timeZone, new Date())}
            maxDays={profile.compound.maxPassDays}
          />
        </CardContent>
      </Card>
    </main>
  );
}
