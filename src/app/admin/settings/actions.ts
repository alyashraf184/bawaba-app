"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/session";
import type { AdminError } from "@/lib/admin/errors";
import { unexpected } from "@/lib/errors";
import { parseSettings, settingsValuesFrom, type SettingsValues } from "@/lib/admin/settings";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { error?: AdminError; saved?: boolean; values?: SettingsValues };

/** Saves the compound's settings with the admin's own client (RLS + audit trigger apply). */
export async function saveSettings(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const profile = await requireRole("admin");
  const values = settingsValuesFrom(formData);
  const parsed = parseSettings(values);
  if ("error" in parsed) return { error: parsed.error, values };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("compounds")
    .update({
      name: parsed.settings.name,
      max_pass_duration_days: parsed.settings.maxPassDays,
      retention_days: parsed.settings.retentionDays,
    })
    .eq("id", profile.compoundId)
    .select("id");
  if (error) return { error: unexpected("save settings", error), values };
  if (data.length === 0) return { error: "not_found", values };

  // The compound's name is in every page's header.
  revalidatePath("/", "layout");
  return { saved: true };
}
