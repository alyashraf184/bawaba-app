import { z } from "zod";

import { normalizePhone } from "@/lib/passes/share";
import { isPlainText } from "@/lib/text";

import type { AdminError } from "./errors";
import { nameSchema } from "./labels";

/**
 * The fields an admin types about a person, checked the same way for an
 * invitation and for later edits. A resident must belong to a unit; guards
 * and admins must not (the database enforces the same rule).
 */
export const ROLES = ["resident", "guard", "admin"] as const;
export type PersonRole = (typeof ROLES)[number];

/** unitLabel is the unit's name as typed (cleaned); the action finds the unit by it. */
export type PersonFields = { fullName: string; phone: string | null; unitLabel: string | null };

export function parsePersonFields(
  formData: FormData,
  role: PersonRole,
): { data: PersonFields } | { error: AdminError } {
  const fullName = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .refine(isPlainText)
    .safeParse(formData.get("fullName"));
  if (!fullName.success) return { error: "invalid_name" };

  const phoneText = String(formData.get("phone") ?? "").trim();
  const phone = phoneText ? normalizePhone(phoneText) : null;
  if (phoneText && !phone) return { error: "invalid_phone" };

  if (role !== "resident") return { data: { fullName: fullName.data, phone, unitLabel: null } };
  const unitLabel = nameSchema.safeParse(formData.get("unit") ?? "");
  if (!unitLabel.success) return { error: "unit_required" };
  return { data: { fullName: fullName.data, phone, unitLabel: unitLabel.data } };
}
