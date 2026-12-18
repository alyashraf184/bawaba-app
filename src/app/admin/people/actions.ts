"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { inviteErrorFrom, type AdminError } from "@/lib/admin/errors";
import { parsePersonFields } from "@/lib/admin/person";
import { ROLES } from "@/lib/admin/roles";
import { emailSchema } from "@/lib/auth/email";
import { requireRole } from "@/lib/auth/session";
import { isForeignKeyViolation, isUniqueViolation, unexpected } from "@/lib/errors";
import { formValues } from "@/lib/form-values";
import { idSchema } from "@/lib/ids";
import { createAdminAuthClient } from "@/lib/supabase/admin";
import { createClient, type ServerClient } from "@/lib/supabase/server";

export type InviteState = {
  error?: AdminError;
  sentTo?: string;
  /** What the admin typed, so a failed attempt does not wipe the form. */
  values?: Record<string, string>;
};

export type PersonState = {
  error?: AdminError;
  saved?: boolean;
  /** What the admin typed, returned on an error so the form keeps it. */
  values?: Record<string, string>;
};

const PERSON_FIELDS = ["fullName", "phone", "unit"] as const;

/**
 * The id of the unit a resident goes into, found by its name (RLS: this
 * compound only). It must be in use, except that a resident may stay in the
 * switched-off unit they already live in (currentUnitId).
 */
async function unitIdFor(
  supabase: ServerClient,
  label: string,
  currentUnitId: string | null = null,
): Promise<{ id: string } | { error: AdminError }> {
  const { data: unit, error } = await supabase
    .from("units")
    .select("id, is_active")
    .eq("label", label)
    .maybeSingle();
  if (error) return { error: unexpected("find unit", error) };
  if (!unit || (!unit.is_active && unit.id !== currentUnitId)) return { error: "unit_required" };
  return { id: unit.id };
}

/**
 * Removes the login an invitation just made when its profile could not be
 * saved, so no account without a profile is left behind. The database first
 * confirms nobody uses it (no profile, never accepted, made minutes ago):
 * a login that belongs to someone is never deleted.
 */
async function discardUnusedLogin(supabase: ServerClient, userId: string): Promise<void> {
  const { data: discardable, error } = await supabase.rpc("admin_invite_discardable", {
    p_user_id: userId,
  });
  if (error) return void unexpected("check half-made invite", error);
  if (!discardable) return;
  const { error: deleteError } = await createAdminAuthClient().deleteUser(userId);
  if (deleteError) unexpected("remove half-made invite", deleteError);
}

/**
 * Invites a new person: Supabase Auth creates their login and emails them a
 * one-time link; then their profile (compound, role, unit) is saved with the
 * admin's OWN client, so Row Level Security and the audit log apply.
 */
export async function invitePerson(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const admin = await requireRole("admin");
  const values = formValues(formData, ["email", "role", ...PERSON_FIELDS]);
  const fail = (error: AdminError): InviteState => ({ error, values });

  const email = emailSchema.safeParse(values.email?.trim().toLowerCase());
  if (!email.success) return fail("invalid_email");
  const role = z.enum(ROLES).safeParse(values.role);
  if (!role.success) return fail("unexpected");
  const fields = parsePersonFields(formData, role.data);
  if ("error" in fields) return fail(fields.error);

  const supabase = await createClient();
  const { unitLabel } = fields.data;
  // Both checks at once. Any login with this email, pending or accepted, in
  // any compound, means the email is taken: checking first means we never
  // re-send someone else's invitation, nor get back a login we did not make.
  const [unit, emailCheck] = await Promise.all([
    unitLabel ? unitIdFor(supabase, unitLabel) : null,
    supabase.rpc("admin_email_has_login", { p_email: email.data }),
  ]);
  if (unit && "error" in unit) return fail(unit.error);
  if (emailCheck.error) return fail(unexpected("check email", emailCheck.error));
  if (emailCheck.data) return fail("email_taken");
  const unitId = unit?.id ?? null;

  const auth = createAdminAuthClient();
  const { data: invited, error: inviteError } = await auth.inviteUserByEmail(email.data);
  if (inviteError) return fail(inviteErrorFrom(inviteError));
  const userId = invited.user.id;

  const { error: profileError } = await supabase.from("profiles").insert({
    id: userId,
    compound_id: admin.compoundId,
    role: role.data,
    unit_id: unitId,
    full_name: fields.data.fullName,
    phone: fields.data.phone,
  });
  if (profileError) {
    // The login already had a profile (someone invited the same email at the
    // same moment). Leave their account alone.
    if (isUniqueViolation(profileError)) return fail("email_taken");
    await discardUnusedLogin(supabase, userId);
    if (isForeignKeyViolation(profileError)) return fail("unit_required");
    return fail(unexpected("save invited profile", profileError));
  }

  revalidatePath("/admin/people");
  revalidatePath("/admin");
  return { sentTo: email.data };
}

/** Saves a person's name, mobile and (for residents) unit. Their role stays. */
export async function updatePerson(_prev: PersonState, formData: FormData): Promise<PersonState> {
  await requireRole("admin");
  const values = formValues(formData, PERSON_FIELDS);
  const fail = (error: AdminError): PersonState => ({ error, values });
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return fail("not_found");

  const supabase = await createClient();
  const { data: person, error: readError } = await supabase
    .from("profiles")
    .select("role, unit_id")
    .eq("id", id.data)
    .maybeSingle();
  if (readError) return fail(unexpected("read person", readError));
  if (!person) return fail("not_found");

  const fields = parsePersonFields(formData, person.role);
  if ("error" in fields) return fail(fields.error);
  let unitId: string | null = null;
  if (fields.data.unitLabel) {
    const unit = await unitIdFor(supabase, fields.data.unitLabel, person.unit_id);
    if ("error" in unit) return fail(unit.error);
    unitId = unit.id;
  }

  // Row Level Security stops admins from editing their own profile: zero rows.
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: fields.data.fullName,
      phone: fields.data.phone,
      unit_id: unitId,
    })
    .eq("id", id.data)
    .select("id");
  if (isForeignKeyViolation(error)) return fail("unit_required");
  if (error) return fail(unexpected("update person", error));
  if (!data.length) return fail("not_found");

  revalidatePath("/admin/people", "layout");
  return { saved: true };
}

/** Disables or re-enables an account. A disabled person is locked out on their next request. */
export async function setPersonStatus(
  _prev: PersonState,
  formData: FormData,
): Promise<PersonState> {
  await requireRole("admin");
  const id = idSchema.safeParse(formData.get("id"));
  const status = z.enum(["active", "disabled"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return { error: "not_found" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ status: status.data })
    .eq("id", id.data)
    .select("id");
  if (error) return { error: unexpected("set person status", error) };
  if (!data.length) return { error: "not_found" };

  revalidatePath("/admin/people", "layout");
  return {};
}

/**
 * Sends a pending invitation again (links expire after an hour). The database
 * function checks the person is in this compound and has not accepted yet,
 * and records the resend in the audit log.
 */
export async function resendInvite(_prev: PersonState, formData: FormData): Promise<PersonState> {
  await requireRole("admin");
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return { error: "not_found" };

  const supabase = await createClient();
  const { data: email, error } = await supabase.rpc("admin_prepare_invite_resend", {
    p_person_id: id.data,
  });
  if (error?.code === "P0002") return { error: "not_found" };
  if (error) return { error: unexpected("prepare invite resend", error) };

  const { error: inviteError } = await createAdminAuthClient().inviteUserByEmail(email);
  if (inviteError) return { error: inviteErrorFrom(inviteError) };
  return { saved: true };
}
