import "server-only";

import { byName } from "@/lib/sort";
import { createClient } from "@/lib/supabase/server";

/**
 * Everything the guard screen needs, fetched in parallel (Row Level Security
 * limits each to this guard and compound). An open shift is always at an
 * active gate: switching a gate off ends its shifts (end_stale_shifts migration).
 */
export async function getGuardScreen(guardId: string) {
  const supabase = await createClient();
  const [shift, gates, scans] = await Promise.all([
    supabase
      .from("guard_shifts")
      .select("id, started_at, gates(name)")
      .eq("guard_id", guardId)
      .is("ended_at", null)
      .maybeSingle(),
    supabase.from("gates").select("id, name").eq("is_active", true),
    supabase
      .from("access_events")
      .select("id, scanned_at, method, result")
      .eq("guard_id", guardId)
      .order("scanned_at", { ascending: false })
      .limit(15),
  ]);
  for (const r of [shift, gates, scans]) if (r.error) throw r.error;

  return {
    shift: shift.data
      ? { startedAt: shift.data.started_at, gateName: shift.data.gates.name }
      : null,
    // "Gate 2" before "Gate 10", like every other list.
    gates: (gates.data ?? []).sort(byName((g) => g.name)),
    recentScans: scans.data ?? [],
  };
}
