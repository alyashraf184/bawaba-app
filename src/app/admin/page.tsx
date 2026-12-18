import { getFormatter, getTranslations } from "next-intl/server";

import { requireRole } from "@/lib/auth/session";
import { startOfDay, todayIn } from "@/lib/passes/time";
import { createClient } from "@/lib/supabase/server";

// Every page checks the role itself: a layout alone is not enough, because
// Next.js does not re-run layouts when moving between pages under them.
export default async function AdminOverview() {
  const profile = await requireRole("admin");
  const now = new Date();
  const dayStart = startOfDay(todayIn(profile.compound.timeZone, now), profile.compound.timeZone);
  const supabase = await createClient();
  const countOnly = { count: "exact", head: true } as const;

  // All in parallel; Row Level Security keeps each to this compound.
  const [granted, denied, passes, people, shifts] = await Promise.all([
    supabase
      .from("access_events")
      .select("id", countOnly)
      .eq("result", "granted")
      .gte("scanned_at", dayStart.toISOString()),
    supabase
      .from("access_events")
      .select("id", countOnly)
      .eq("result", "denied")
      .gte("scanned_at", dayStart.toISOString()),
    supabase
      .from("visitor_passes")
      .select("id", countOnly)
      .eq("status", "active")
      .lte("valid_from", now.toISOString())
      .gt("valid_until", now.toISOString()),
    supabase
      .rpc("admin_list_people", undefined, countOnly)
      .eq("invite_pending", true)
      .eq("status", "active"),
    supabase
      .from("guard_shifts")
      // Open shifts are always of active guards at active gates (end_stale_shifts).
      .select("id, started_at, gates(name), profiles(full_name)")
      .is("ended_at", null)
      .order("started_at"),
  ]);
  for (const r of [granted, denied, passes, people, shifts]) if (r.error) throw r.error;

  const [t, format] = await Promise.all([getTranslations("admin.overview"), getFormatter()]);
  const stats = [
    { label: t("grantedToday"), value: granted.count ?? 0 },
    { label: t("deniedToday"), value: denied.count ?? 0 },
    { label: t("activePasses"), value: passes.count ?? 0 },
    { label: t("pendingInvites"), value: people.count ?? 0 },
  ];

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>

      <dl className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border p-4">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="text-3xl font-bold tabular-nums">{format.number(s.value)}</dd>
          </div>
        ))}
      </dl>

      <section className="space-y-2">
        <h2 className="font-semibold">{t("onShift")}</h2>
        {shifts.data?.length ? (
          <ul className="divide-y rounded-xl border">
            {shifts.data.map((shift) => (
              <li key={shift.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="min-w-0 truncate">
                  {t.rich("guardAt", {
                    name: shift.profiles.full_name,
                    gate: shift.gates.name,
                    bdi: (chunks) => <bdi>{chunks}</bdi>,
                  })}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {t("since", {
                    // A shift that began before today also shows its date.
                    time: format.dateTime(
                      new Date(shift.started_at),
                      new Date(shift.started_at) < dayStart
                        ? { dateStyle: "medium", timeStyle: "short" }
                        : { timeStyle: "short" },
                    ),
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noneOnShift")}</p>
        )}
      </section>
    </main>
  );
}
