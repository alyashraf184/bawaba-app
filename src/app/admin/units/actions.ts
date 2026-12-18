"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { AdminError } from "@/lib/admin/errors";
import { nameSchema, parseLabels } from "@/lib/admin/labels";
import { floorUnitLabels, MAX_UNITS_AT_ONCE } from "@/lib/admin/unit-names";
import { renameItem, setItemActive, type ItemState } from "@/lib/admin/named-items";
import { requireRole } from "@/lib/auth/session";
import { unexpected } from "@/lib/errors";
import { formValues } from "@/lib/form-values";
import { wholeNumberSchema } from "@/lib/whole-number";
import { createClient } from "@/lib/supabase/server";

export type AddUnitsState = {
  error?: AdminError;
  added?: number;
  skipped?: string[];
  /** What was sent, returned on an error so the admin does not retype it. */
  values?: Record<string, string>;
};

/**
 * Adds units in ONE statement. Names that already exist are skipped by the
 * database (ON CONFLICT DO NOTHING), so two admins adding at once cannot clash.
 */
async function insertUnits(compoundId: string, labels: string[]): Promise<AddUnitsState> {
  const supabase = await createClient();
  const { data: inserted, error } = await supabase
    .from("units")
    .upsert(
      labels.map((label) => ({ compound_id: compoundId, label })),
      { onConflict: "compound_id,label", ignoreDuplicates: true },
    )
    .select("label");
  if (error) return { error: unexpected("add units", error) };

  const added = new Set(inserted.map((u) => u.label));
  revalidatePath("/admin/units");
  return { added: added.size, skipped: labels.filter((l) => !added.has(l)) };
}

/** Adds many units at once (one name per line); names that already exist are skipped. */
export async function addUnits(_prev: AddUnitsState, formData: FormData): Promise<AddUnitsState> {
  const profile = await requireRole("admin");
  const values = formValues(formData, ["labels"], 50_000);
  const labels = parseLabels(values.labels);
  if (labels.length > MAX_UNITS_AT_ONCE) return { error: "too_many", values };
  if (!z.array(nameSchema).min(1).safeParse(labels).success) {
    return { error: "invalid_label", values };
  }

  const result = await insertUnits(profile.compoundId, labels);
  return result.error ? { ...result, values } : result;
}

const building = wholeNumberSchema({ min: 1, max: 9999 });
const rangeSchema = z
  .object({
    fromBuilding: building,
    toBuilding: building,
    floors: wholeNumberSchema({ min: 1, max: 20 }),
  })
  .refine((r) => r.toBuilding >= r.fromBuilding);

/** Adds every floor of a range of buildings: buildings 1-120, 4 floors = 1-101 … 120-401. */
export async function generateUnits(
  _prev: AddUnitsState,
  formData: FormData,
): Promise<AddUnitsState> {
  const profile = await requireRole("admin");
  const values = formValues(formData, ["fromBuilding", "toBuilding", "floors"], 10);
  const range = rangeSchema.safeParse(values);
  if (!range.success) return { error: "invalid_range", values };
  const { fromBuilding, toBuilding, floors } = range.data;
  if ((toBuilding - fromBuilding + 1) * floors > MAX_UNITS_AT_ONCE)
    return { error: "too_many", values };

  const result = await insertUnits(
    profile.compoundId,
    floorUnitLabels(fromBuilding, toBuilding, floors),
  );
  return result.error ? { ...result, values } : result;
}

export async function renameUnit(_prev: ItemState, formData: FormData): Promise<ItemState> {
  return renameItem("units", formData);
}

export async function setUnitActive(_prev: ItemState, formData: FormData): Promise<ItemState> {
  return setItemActive("units", formData);
}
