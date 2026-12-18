import "server-only";

import { createClient } from "@/lib/supabase/server";

/**
 * Everything the guard screen needs, fetched in parallel (Row Level Security
 * limits each to this guard and compound).
 */
export async function getGuardScreen(guardId: string) {
  const supabase = await createClient();
  const [shift, gates, scans] = await Promise.all([
    supabase
      .from("guard_shifts")
      .select("id, started_at, gates(name, is_active)")
      .eq("guard_id", guardId)
      .is("ended_at", null)
      .maybeSingle(),
    supabase.from("gates").select("id, name").eq("is_active", true).order("name"),
    supabase
      .from("access_events")
      .select("id, scanned_at, method, result, deny_reason")
      .eq("guard_id", guardId)
      .order("scanned_at", { ascending: false })
      .limit(15),
  ]);
  for (const r of [shift, gates, scans]) if (r.error) throw r.error;

  return {
    // A shift at a gate an admin switched off cannot check passes: show the
    // gate list instead (starting a new shift closes the old one).
    shift: shift.data?.gates.is_active
      ? { startedAt: shift.data.started_at, gateName: shift.data.gates.name }
      : null,
    gates: gates.data ?? [],
    recentScans: scans.data ?? [],
  };
}
