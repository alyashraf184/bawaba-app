import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { PassStatusBadge } from "@/components/passes/pass-status-badge";
import { VisitorName } from "@/components/passes/visitor-name";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/session";
import { PASS_LIST_COLUMNS } from "@/lib/passes/queries";
import { displayStatus } from "@/lib/passes/status";
import { passTimes } from "@/lib/passes/validity";
import { createClient } from "@/lib/supabase/server";

export default async function ResidentHome() {
  const profile = await requireRole("resident");
  const supabase = await createClient();
  // Row Level Security returns only this resident's unit's passes.
  const { data: passes, error } = await supabase
    .from("visitor_passes")
    .select(PASS_LIST_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;

  const [t, format] = await Promise.all([getTranslations("passes"), getFormatter()]);
  const now = new Date();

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
                    <VisitorName name={pass.visitor_name} />
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "validity",
                      passTimes(
                        format,
                        { validFrom: pass.valid_from, validUntil: pass.valid_until },
                        profile.compound.timeZone,
                      ),
                    )}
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
