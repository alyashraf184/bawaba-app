"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireRole } from "@/lib/auth/session";
import { unexpected, type AdminError } from "@/lib/admin/errors";
import { parseLabels } from "@/lib/admin/labels";
import { nameSchema, renameItem, setItemActive, type ItemState } from "@/lib/admin/named-items";
import { createClient } from "@/lib/supabase/server";

const MAX_AT_ONCE = 500;

export type AddUnitsState = {
  error?: AdminError;
  added?: number;
  skipped?: string[];
  /** The text sent, returned on an error so the admin does not retype it. */
  labels?: string;
};

/** Adds many units at once (one name per line); names that already exist are skipped. */
export async function addUnits(_prev: AddUnitsState, formData: FormData): Promise<AddUnitsState> {
  const profile = await requireRole("admin");
  const text = String(formData.get("labels") ?? "").slice(0, 50_000);
  const fail = (error: AdminError): AddUnitsState => ({ error, labels: text });
  const labels = parseLabels(text);
  if (labels.length > MAX_AT_ONCE) return fail("too_many");
  if (!z.array(nameSchema).min(1).safeParse(labels).success) return fail("invalid_label");

  // One statement: names that already exist are skipped by the database
  // (ON CONFLICT DO NOTHING), so two admins adding at once cannot clash.
  const supabase = await createClient();
  const { data: inserted, error } = await supabase
    .from("units")
    .upsert(
      labels.map((label) => ({ compound_id: profile.compoundId, label })),
      { onConflict: "compound_id,label", ignoreDuplicates: true },
    )
    .select("label");
  if (error) return fail(unexpected("add units", error));

  const added = new Set(inserted.map((u) => u.label));
  revalidatePath("/admin/units");
  return { added: added.size, skipped: labels.filter((l) => !added.has(l)) };
}

export async function renameUnit(_prev: ItemState, formData: FormData): Promise<ItemState> {
  await requireRole("admin");
  const result = await renameItem("units", formData);
  revalidatePath("/admin/units");
  return result;
}

export async function setUnitActive(_prev: ItemState, formData: FormData): Promise<ItemState> {
  await requireRole("admin");
  const result = await setItemActive("units", formData);
  revalidatePath("/admin/units");
  return result;
}
