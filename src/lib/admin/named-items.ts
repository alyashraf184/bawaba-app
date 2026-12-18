import "server-only";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/session";
import { isUniqueViolation, unexpected } from "@/lib/errors";
import { formValues } from "@/lib/form-values";
import { idSchema } from "@/lib/ids";
import { createClient } from "@/lib/supabase/server";

import type { AdminError } from "./errors";
import { nameSchema } from "./labels";

/**
 * Units and gates are both "a named thing that can be switched off". These
 * helpers update either one with the admin's OWN client, so Row Level
 * Security limits it to their compound and the audit log records who did it.
 * Nothing is ever deleted: switching off keeps history (passes, entries) intact.
 * Both check the caller is an admin and refresh the list after a change.
 */
type Table = "units" | "gates";

export type ItemState = {
  error?: AdminError;
  saved?: boolean;
  /** The name sent, returned on an error so the form can show it again. */
  name?: string;
};

export async function renameItem(table: Table, formData: FormData): Promise<ItemState> {
  await requireRole("admin");
  const typed = formValues(formData, ["name"]).name;
  const id = idSchema.safeParse(formData.get("id"));
  const name = nameSchema.safeParse(typed);
  if (!id.success) return { error: "not_found" };
  if (!name.success) return { error: "invalid_label", name: typed };

  const supabase = await createClient();
  const { data, error } =
    table === "units"
      ? await supabase.from("units").update({ label: name.data }).eq("id", id.data).select("id")
      : await supabase.from("gates").update({ name: name.data }).eq("id", id.data).select("id");
  if (isUniqueViolation(error)) return { error: "label_taken", name: typed };
  if (error) return { error: unexpected(`rename ${table}`, error), name: typed };
  if (!data.length) return { error: "not_found" };
  revalidatePath(`/admin/${table}`);
  return { saved: true };
}

export async function setItemActive(table: Table, formData: FormData): Promise<ItemState> {
  await requireRole("admin");
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return { error: "not_found" };
  const active = formData.get("active") === "true";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from(table)
    .update({ is_active: active })
    .eq("id", id.data)
    .select("id");
  if (error) return { error: unexpected(`toggle ${table}`, error) };
  if (!data.length) return { error: "not_found" };
  revalidatePath(`/admin/${table}`);
  return {};
}
