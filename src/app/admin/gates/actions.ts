"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/session";
import { formValues } from "@/lib/form-values";
import { isUniqueViolation, unexpected } from "@/lib/errors";
import { nameSchema } from "@/lib/admin/labels";
import { renameItem, setItemActive, type ItemState } from "@/lib/admin/named-items";
import { createClient } from "@/lib/supabase/server";

export async function addGate(_prev: ItemState, formData: FormData): Promise<ItemState> {
  const profile = await requireRole("admin");
  const typed = formValues(formData, ["name"]).name;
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
  return renameItem("gates", formData);
}

export async function setGateActive(_prev: ItemState, formData: FormData): Promise<ItemState> {
  return setItemActive("gates", formData);
}
