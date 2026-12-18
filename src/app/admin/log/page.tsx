import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { cn } from "cn";

import { TypedText } from "@/components/typed-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { LOG_PAGE_SIZE, logHref, parseLogFilters } from "@/lib/admin/log-filters";
import { byName } from "@/lib/admin/sort";
import { requireRole } from "@/lib/auth/session";
import { addDays, startOfDay, todayIn } from "@/lib/passes/time";
import { createClient } from "@/lib/supabase/server";

export default async function EntryLogPage({ searchParams }: PageProps<"/admin/log">) {
  const profile = await requireRole("admin");
  const timeZone = profile.compound.timeZone;
  const today = todayIn(timeZone, new Date());
  const filters = parseLogFilters(await searchParams, today);

  const supabase = await createClient();
  let events = supabase
    .from("access_events")
    .select(
      "id, scanned_at, method, result, deny_reason, gates(name), profiles(full_name), units(label), visitor_passes(visitor_name)",
      { count: "exact" },
    )
    // One whole day in the compound's time zone.
    .gte("scanned_at", startOfDay(filters.date, timeZone).toISOString())
    .lt("scanned_at", startOfDay(addDays(filters.date, 1), timeZone).toISOString())
    .order("scanned_at", { ascending: false });
  if (filters.gate) events = events.eq("gate_id", filters.gate);
  if (filters.result) events = events.eq("result", filters.result);
  const from = (filters.page - 1) * LOG_PAGE_SIZE;

  const [log, gates] = await Promise.all([
    events.range(from, from + LOG_PAGE_SIZE - 1),
    supabase.from("gates").select("id, name"),
  ]);
  // Asking for a page past the end is "no rows", not an error.
  if (log.error && log.error.code !== "PGRST103") throw log.error;
  if (gates.error) throw gates.error;
  gates.data.sort(byName((g) => g.name));

  const rows = log.data ?? [];
  const total = log.count ?? 0;
  const [t, tGuard, tCommon, format] = await Promise.all([
    getTranslations("admin.log"),
    getTranslations("guard"),
    getTranslations("common"),
    getFormatter(),
  ]);

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>

      {/* A plain GET form: the filters land in the address, no JavaScript needed. */}
      <form action="/admin/log" className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
        <div className="col-span-2 space-y-2 sm:col-span-1">
          <Label htmlFor="date">{t("date")}</Label>
          <Input id="date" name="date" type="date" max={today} defaultValue={filters.date} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gate">{t("gate")}</Label>
          <NativeSelect id="gate" name="gate" defaultValue={filters.gate ?? ""}>
            <option value="">{t("allGates")}</option>
            {gates.data.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="result">{t("result")}</Label>
          <NativeSelect id="result" name="result" defaultValue={filters.result ?? ""}>
            <option value="">{t("allResults")}</option>
            <option value="granted">{tGuard("recent.granted")}</option>
            <option value="denied">{tGuard("recent.denied")}</option>
          </NativeSelect>
        </div>
        <Button type="submit" variant="outline" className="col-span-2 h-10 sm:col-span-1">
          {t("show")}
        </Button>
      </form>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-4 p-4 text-sm">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">
                  {e.visitor_passes && !e.visitor_passes.visitor_name ? (
                    // Cleaned by the nightly retention job.
                    <span className="text-muted-foreground">{tCommon("visitorNameRemoved")}</span>
                  ) : (
                    <TypedText>{e.visitor_passes?.visitor_name ?? "—"}</TypedText>
                  )}
                  {e.units ? (
                    <span className="font-normal text-muted-foreground">
                      {" · "}
                      <TypedText>{e.units.label}</TypedText>
                    </span>
                  ) : null}
                </p>
                <p className="text-muted-foreground">
                  <span className="tabular-nums">
                    {format.dateTime(new Date(e.scanned_at), { timeStyle: "short" })}
                  </span>
                  {" · "}
                  <TypedText>{e.gates.name}</TypedText> · {tGuard(`recent.method.${e.method}`)}
                  {e.profiles && (
                    <>
                      {" · "}
                      <TypedText>{e.profiles.full_name}</TypedText>
                    </>
                  )}
                </p>
                {e.deny_reason && (
                  <p className="text-destructive">{tGuard(`result.reasons.${e.deny_reason}`)}</p>
                )}
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                  e.result === "granted"
                    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                    : "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
                )}
              >
                {tGuard(`recent.${e.result}`)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {total > LOG_PAGE_SIZE && (
        <nav className="flex items-center justify-between gap-4 text-sm">
          <PageLink
            href={logHref({ ...filters, page: filters.page - 1 }, today)}
            show={filters.page > 1}
            label={t("previous")}
          />
          <span className="text-muted-foreground tabular-nums">
            {t("range", {
              from: format.number(Math.min(from + 1, total)),
              to: format.number(Math.min(from + LOG_PAGE_SIZE, total)),
              total: format.number(total),
            })}
          </span>
          <PageLink
            href={logHref({ ...filters, page: filters.page + 1 }, today)}
            show={from + LOG_PAGE_SIZE < total}
            label={t("next")}
          />
        </nav>
      )}
    </main>
  );
}

function PageLink({ href, show, label }: { href: string; show: boolean; label: string }) {
  if (!show) return <span />;
  return (
    <Button asChild variant="outline">
      <Link href={href}>{label}</Link>
    </Button>
  );
}
