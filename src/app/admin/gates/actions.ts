"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/session";
import { isUniqueViolation, unexpected } from "@/lib/admin/errors";
import { nameSchema } from "@/lib/admin/labels";
import { renameItem, setItemActive, type ItemState } from "@/lib/admin/named-items";
import { createClient } from "@/lib/supabase/server";

export async function addGate(_prev: ItemState, formData: FormData): Promise<ItemState> {
  const profile = await requireRole("admin");
  const typed = String(formData.get("name") ?? "").slice(0, 200);
  const name = nameSchema.safeParse(typed);
  if (!name.success) return { error: "invalid_label", name: typed };

  const supabase = await createClient();
  const { error } = await supabase
    .from("gates")
    .insert({ compound_id: profile.compoundId, name: name.data });
  if (isUniqueViolation(error)) return { error: "label_taken", name: typed };
  if (error) return { error: unexpected("add gate", error), name: typed };

  revalidatePath("/admin/gates");
  return { saved: true };
}

export async function renameGate(_prev: ItemState, formData: FormData): Promise<ItemState> {
  await requireRole("admin");
  const result = await renameItem("gates", formData);
  revalidatePath("/admin/gates");
  return result;
}

export async function setGateActive(_prev: ItemState, formData: FormData): Promise<ItemState> {
  await requireRole("admin");
  const result = await setItemActive("gates", formData);
  revalidatePath("/admin/gates");
  return result;
}
