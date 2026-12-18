import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { PassStatusBadge } from "@/components/passes/pass-status-badge";
import { TypedText } from "@/components/typed-text";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/session";
import { PASS_COLUMNS } from "@/lib/passes/queries";
import { displayStatus } from "@/lib/passes/status";
import { displayEnd } from "@/lib/passes/time";
import { createClient } from "@/lib/supabase/server";

export default async function ResidentHome() {
  const profile = await requireRole("resident");
  const supabase = await createClient();
  // Row Level Security returns only this resident's unit's passes.
  const { data: passes, error } = await supabase
    .from("visitor_passes")
    .select(PASS_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;

  const [t, tCommon, format] = await Promise.all([
    getTranslations("passes"),
    getTranslations("common"),
    getFormatter(),
  ]);
  const now = new Date();
  const when = (date: string | Date) =>
    format.dateTime(new Date(date), { dateStyle: "medium", timeStyle: "short" });

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <Button asChild>
          <Link href="/resident/passes/new">{t("new")}</Link>
        </Button>
      </div>

      {passes.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {passes.map((pass) => (
            <li key={pass.id}>
              <Link
                href={`/resident/passes/${pass.id}`}
                className="flex items-start justify-between gap-4 p-4 hover:bg-muted/50"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-medium">
                    {pass.visitor_name ? (
                      <TypedText>{pass.visitor_name}</TypedText>
                    ) : (
                      <span className="text-muted-foreground">{tCommon("visitorNameRemoved")}</span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("validity", {
                      from: when(pass.valid_from),
                      until: when(displayEnd(pass.valid_until, profile.compound.timeZone)),
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">{t(`type.${pass.pass_type}`)}</p>
                </div>
                <PassStatusBadge status={displayStatus(pass, now)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
