import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Columns a resident's screens show. Never the token hash. */
export const PASS_COLUMNS =
  "id, visitor_name, visitor_phone, note, pass_type, valid_from, valid_until, max_uses, uses_count, status, short_code, created_at" as const;

/** The signed-in user's compound settings (Row Level Security limits it to their own). */
export async function getMyCompound(compoundId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("compounds")
    .select("name, time_zone, max_pass_duration_days")
    .eq("id", compoundId)
    .single();
  if (error) throw error;
  return data;
}
