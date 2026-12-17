import { getTranslations } from "next-intl/server";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { getMyCompound } from "@/lib/passes/queries";
import { todayIn } from "@/lib/passes/time";

import { NewPassForm } from "./new-pass-form";

export default async function NewPassPage() {
  const profile = await requireRole("resident");
  const compound = await getMyCompound(profile.compoundId);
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
            today={todayIn(compound.time_zone, new Date())}
            maxDays={compound.max_pass_duration_days}
          />
        </CardContent>
      </Card>
    </main>
  );
}
