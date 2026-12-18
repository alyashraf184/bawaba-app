import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { PassStatusBadge } from "@/components/passes/pass-status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { idSchema } from "@/lib/ids";
import { PASS_COLUMNS } from "@/lib/passes/queries";
import { displayStatus } from "@/lib/passes/status";
import { displayEnd } from "@/lib/passes/time";
import { createClient } from "@/lib/supabase/server";

import { PassActions } from "./pass-actions";

export default async function PassPage({
  params,
  searchParams,
}: PageProps<"/resident/passes/[id]">) {
  const profile = await requireRole("resident");
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  // Row Level Security: a pass from another unit simply is not found.
  const { data: pass, error } = await supabase
    .from("visitor_passes")
    .select(PASS_COLUMNS)
    .eq("id", id.data)
    .maybeSingle();
  if (error) throw error;
  if (!pass) notFound();

  const [t, tCommon, format] = await Promise.all([
    getTranslations("passes"),
    getTranslations("common"),
    getFormatter(),
  ]);
  const when = (date: string | Date) =>
    format.dateTime(new Date(date), { dateStyle: "medium", timeStyle: "short" });
  const status = displayStatus(pass, new Date());
  const justRevoked = (await searchParams).revoked === "1" && status === "revoked";

  return (
    <main className="mx-auto max-w-lg space-y-4 p-6">
      <Link
        href="/resident"
        className="inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t("detail.back")}
      </Link>
      {justRevoked && (
        <Alert>
          <AlertDescription>{t("detail.revoked")}</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <CardTitle>
              <h1>{pass.visitor_name ?? tCommon("visitorNameRemoved")}</h1>
            </CardTitle>
            <PassStatusBadge status={status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{t("form.type")}</dt>
            <dd>{t(`type.${pass.pass_type}`)}</dd>
            <dt className="text-muted-foreground">{t("detail.validity")}</dt>
            <dd>
              {t("validity", {
                from: when(pass.valid_from),
                until: when(displayEnd(pass.valid_until, profile.compound.timeZone)),
              })}
            </dd>
            <dt className="text-muted-foreground">{t("share.code")}</dt>
            <dd className="font-mono" dir="ltr">
              {pass.short_code}
            </dd>
            <dt className="text-muted-foreground">{t("detail.entries")}</dt>
            <dd>
              {pass.max_uses === null
                ? t("usesUnlimited", { count: pass.uses_count })
                : t("uses", { count: pass.uses_count, max: pass.max_uses })}
            </dd>
            {pass.visitor_phone && (
              <>
                <dt className="text-muted-foreground">{t("detail.phone")}</dt>
                <dd dir="ltr" className="text-start">
                  {pass.visitor_phone}
                </dd>
              </>
            )}
            {pass.note && (
              <>
                <dt className="text-muted-foreground">{t("detail.note")}</dt>
                <dd>{pass.note}</dd>
              </>
            )}
          </dl>
          <p className="text-xs text-muted-foreground">
            {t("detail.created", { date: when(pass.created_at) })}
          </p>
          {(status === "active" || status === "upcoming") && (
            <PassActions passId={pass.id} maxDays={profile.compound.maxPassDays} />
          )}
        </CardContent>
      </Card>
    </main>
  );
}
