"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireRole } from "@/lib/auth/session";
import { unexpected } from "@/lib/errors";
import { formValues } from "@/lib/form-values";
import { idSchema } from "@/lib/ids";
import { passErrorFrom, type PassError } from "@/lib/passes/errors";
import { normalizePhone } from "@/lib/passes/share";
import { buildShareData, type ShareData } from "@/lib/passes/share-data";
import { passWindow, todayIn } from "@/lib/passes/time";
import { createClient } from "@/lib/supabase/server";
import { isPlainText } from "@/lib/text";

export type PassActionState = {
  error?: PassError;
  share?: ShareData;
  /** What the person typed, so a form can show it again after an error. */
  values?: Record<string, string>;
};

const optionalText = z
  .string()
  .trim()
  .transform((v) => v || undefined)
  .optional();

const newPassSchema = z
  .object({
    visitorName: z
      .string()
      .trim()
      .min(1, "invalid_visitor_name")
      .max(100, "invalid_visitor_name")
      .refine(isPlainText, "invalid_visitor_name"),
    visitorPhone: optionalText.pipe(
      z
        .string()
        .transform(
          (v, ctx) => normalizePhone(v) ?? (ctx.addIssue("invalid_visitor_phone"), z.NEVER),
        )
        .optional(),
    ),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "invalid_validity_window"),
    days: z.coerce
      .number("invalid_validity_window")
      .int("invalid_validity_window")
      .min(1, "invalid_validity_window")
      .max(365, "pass_too_long"),
    passType: z.enum(["single", "multi"], "invalid_max_uses"),
    maxUses: optionalText.pipe(
      z
        .string()
        .regex(/^[0-9]{1,3}$/, "invalid_max_uses")
        .transform(Number)
        .refine((n) => n >= 1 && n <= 100, "invalid_max_uses")
        .optional(),
    ),
    note: optionalText.pipe(
      z.string().max(200, "invalid_note").refine(isPlainText, "invalid_note").optional(),
    ),
  })
  .refine((v) => v.passType === "multi" || v.maxUses === undefined, {
    message: "invalid_max_uses",
  });

export async function createPass(
  _prev: PassActionState,
  formData: FormData,
): Promise<PassActionState> {
  const profile = await requireRole("resident");
  const values = formValues(
    formData,
    ["visitorName", "visitorPhone", "date", "days", "passType", "maxUses", "note"],
    200,
  );
  const parsed = newPassSchema.safeParse(values);
  if (!parsed.success) return { error: passErrorFrom(parsed.error.issues[0]?.message), values };
  const input = parsed.data;

  const { compound } = profile;
  const now = new Date();
  if (input.date < todayIn(compound.timeZone, now)) {
    return { error: "invalid_validity_window", values };
  }
  const { validFrom, validUntil } = passWindow(input.date, input.days, compound.timeZone, now);

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("create_pass", {
      p_visitor_name: input.visitorName,
      p_pass_type: input.passType,
      p_valid_from: validFrom.toISOString(),
      p_valid_until: validUntil.toISOString(),
      p_visitor_phone: input.visitorPhone,
      p_note: input.note,
      p_max_uses: input.maxUses,
    })
    .single();
  if (error) return { error: logged(passErrorFrom(error.message), error), values };

  revalidatePath("/resident");
  return {
    share: await buildShareData({
      token: data.token,
      code: data.short_code,
      visitorName: input.visitorName,
      visitorPhone: input.visitorPhone ?? null,
      compoundName: compound.name,
      timeZone: compound.timeZone,
      validFrom: validFrom.toISOString(),
      validUntil: validUntil.toISOString(),
    }),
  };
}

export async function resharePass(
  _prev: PassActionState,
  formData: FormData,
): Promise<PassActionState> {
  const profile = await requireRole("resident");
  const passId = idSchema.safeParse(formData.get("passId"));
  if (!passId.success) return { error: "pass_not_found" };

  const supabase = await createClient();
  // The pass details do not change on re-share, so read them at the same time.
  const [{ data, error }, { data: pass }] = await Promise.all([
    supabase.rpc("reshare_pass", { p_pass_id: passId.data }).single(),
    supabase
      .from("visitor_passes")
      .select("visitor_name, visitor_phone, valid_from, valid_until")
      .eq("id", passId.data)
      .maybeSingle(),
  ]);
  if (error) return { error: logged(passErrorFrom(error.message), error) };
  // reshare_pass refuses ended passes, so a cleaned pass (no name) never gets here.
  if (!pass?.visitor_name) return { error: "pass_not_found" };

  revalidatePath(`/resident/passes/${passId.data}`);
  return {
    share: await buildShareData({
      token: data.token,
      code: data.short_code,
      visitorName: pass.visitor_name,
      visitorPhone: pass.visitor_phone,
      compoundName: profile.compound.name,
      timeZone: profile.compound.timeZone,
      validFrom: pass.valid_from,
      validUntil: pass.valid_until,
    }),
  };
}

export async function revokePass(
  _prev: PassActionState,
  formData: FormData,
): Promise<PassActionState> {
  await requireRole("resident");
  const passId = idSchema.safeParse(formData.get("passId"));
  if (!passId.success) return { error: "pass_not_found" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_pass", { p_pass_id: passId.data });
  if (error) return { error: logged(passErrorFrom(error.message), error) };

  revalidatePath("/resident");
  redirect(`/resident/passes/${passId.data}?revoked=1`);
}

/** Unknown database errors go to the server log; the person sees a generic message. */
function logged(code: PassError, error: { code?: string; message?: string }): PassError {
  return code === "unexpected" ? unexpected("pass action", error) : code;
}
