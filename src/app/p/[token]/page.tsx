import type { Metadata } from "next";
import { getFormatter, getTimeZone, getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/language-switcher";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { qrDataUrl } from "@/lib/passes/qr";
import { displayStatus } from "@/lib/passes/status";
import { displayEnd } from "@/lib/passes/time";
import { createClient } from "@/lib/supabase/server";

// SECURITY: pass pages must never show up in search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

/**
 * The page a visitor opens from WhatsApp. No login: knowing the 256-bit
 * token in the link IS the permission. get_public_pass returns only what the
 * visitor needs, and the gate code only while the pass can still be used.
 */
export default async function PublicPassPage({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const t = await getTranslations("publicPass");

  const supabase = await createClient();
  const { data, error } = TOKEN_RE.test(token)
    ? await supabase.rpc("get_public_pass", { p_token: token }).maybeSingle()
    : { data: null, error: null };
  // A database problem is NOT "this link is invalid": that would send the
  // host to make a new link and kill this one. Show "Try again" instead.
  if (error) throw error;

  const status = data ? displayStatus(data, new Date()) : null;
  const usable = status === "active" || status === "upcoming";
  const [format, timeZone, tp] = await Promise.all([
    getFormatter(),
    getTimeZone(),
    getTranslations("passes"),
  ]);
  const when = (date: string | Date) =>
    format.dateTime(new Date(date), { dateStyle: "full", timeStyle: "short" });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{data ? data.compound_name : t("title")}</h1>
          </CardTitle>
          <CardDescription>{data ? t("title") : t("notFound")}</CardDescription>
        </CardHeader>
        {data && (
          <CardContent className="space-y-6">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">{t("visitor")}</dt>
              <dd className="font-medium">{data.visitor_name}</dd>
              <dt className="text-muted-foreground">{t("valid")}</dt>
              <dd>
                {tp("validity", {
                  from: when(data.valid_from),
                  until: when(displayEnd(data.valid_until, timeZone)),
                })}
              </dd>
            </dl>
            {usable && data.short_code ? (
              <div className="space-y-4 text-center">
                <p className="text-sm">{t("showAtGate")}</p>
                {/* eslint-disable-next-line @next/next/no-img-element -- inline data: URL */}
                <img
                  src={await qrDataUrl(token)}
                  alt=""
                  className="mx-auto size-64 rounded-lg border bg-white"
                />
                <p>
                  <span className="block text-sm text-muted-foreground">{t("code")}</span>
                  <span className="font-mono text-4xl font-bold tracking-[0.3em]" dir="ltr">
                    {data.short_code}
                  </span>
                </p>
              </div>
            ) : (
              status !== "active" &&
              status !== "upcoming" &&
              status && (
                <p className="rounded-lg bg-muted p-4 text-center font-medium">
                  {t(`notUsable.${status}`)}
                </p>
              )
            )}
          </CardContent>
        )}
      </Card>
    </main>
  );
}
