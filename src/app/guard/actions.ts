"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireRole } from "@/lib/auth/session";
import { tokenFromScan } from "@/lib/guard/scan-input";
import { idSchema } from "@/lib/ids";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type Fn = Database["public"]["Functions"];
export type ScanOutcome = Fn["validate_pass"]["Returns"][number];

export type CheckResult =
  | { ok: true; outcome: ScanOutcome; checkedAt: string }
  | { ok: false; error: "no_active_shift" | "not_a_pass" | "unexpected" };

const checkSchema = z.union([
  z.object({ kind: z.literal("qr"), text: z.string().max(2000) }),
  z.object({ kind: z.literal("code"), code: z.string().regex(/^[0-9]{6}$/) }),
]);

/**
 * Checks a scanned QR or a typed code. Speed matters at the gate, so this is
 * ONE database call: validate_pass itself verifies the caller is an active
 * guard on an open shift, locks the pass, counts the entry and logs it.
 */
export async function checkPass(input: unknown): Promise<CheckResult> {
  const parsed = checkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "not_a_pass" };

  const args =
    parsed.data.kind === "code"
      ? { p_code: parsed.data.code }
      : { p_token: tokenFromScan(parsed.data.text) ?? undefined };
  if (!args.p_code && !args.p_token) return { ok: false, error: "not_a_pass" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("validate_pass", args).single();
  if (error) {
    if (error.message === "no_active_shift") return { ok: false, error: "no_active_shift" };
    console.error("validate_pass failed", error.code, error.message);
    return { ok: false, error: "unexpected" };
  }
  return { ok: true, outcome: data, checkedAt: new Date().toISOString() };
}

export type ShiftState = { error?: "gate_not_found" | "unexpected" };

export async function startShift(_prev: ShiftState, formData: FormData): Promise<ShiftState> {
  await requireRole("guard");
  const gateId = idSchema.safeParse(formData.get("gateId"));
  if (!gateId.success) return { error: "gate_not_found" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("start_shift", { p_gate_id: gateId.data });
  if (error) {
    if (error.message === "gate_not_found") return { error: "gate_not_found" };
    console.error("start_shift failed", error.code, error.message);
    return { error: "unexpected" };
  }
  revalidatePath("/guard");
  return {};
}

export async function endShift(): Promise<void> {
  await requireRole("guard");
  const supabase = await createClient();
  const { error } = await supabase.rpc("end_shift");
  if (error) throw error;
  revalidatePath("/guard");
}
