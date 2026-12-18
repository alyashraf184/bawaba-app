"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  inviteErrorFrom,
  isUniqueViolation,
  unexpected,
  type AdminError,
} from "@/lib/admin/errors";
import { parsePersonFields, ROLES } from "@/lib/admin/person";
import { requireRole } from "@/lib/auth/session";
import { idSchema } from "@/lib/ids";
import { createAdminAuthClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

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

const PERSON_FIELDS = ["fullName", "phone", "unit"];

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** The unit with this name in the admin's compound (RLS); null if there is none. */
async function findUnit(
  supabase: ServerClient,
  label: string,
): Promise<{ unit: { id: string; is_active: boolean } | null } | { error: AdminError }> {
  const { data, error } = await supabase
    .from("units")
    .select("id, is_active")
    .eq("label", label)
    .maybeSingle();
  return error ? { error: unexpected("find unit", error) } : { unit: data };
}

function typedValues(formData: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "").slice(0, 300)]));
}

const emailSchema = z.email().max(254);

/** Postgres "foreign key violation": here, a unit that is not in this compound. */
function isForeignKeyViolation(error: { code?: string } | null): boolean {
  return error?.code === "23503";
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
  const values = typedValues(formData, ["email", "role", ...PERSON_FIELDS]);
  const fail = (error: AdminError): InviteState => ({ error, values });

  const email = emailSchema.safeParse(values.email?.trim().toLowerCase());
  if (!email.success) return fail("invalid_email");
  const role = z.enum(ROLES).safeParse(values.role);
  if (!role.success) return fail("unexpected");
  const fields = parsePersonFields(formData, role.data);
  if ("error" in fields) return fail(fields.error);

  const supabase = await createClient();
  let unitId: string | null = null;
  if (fields.data.unitLabel) {
    // New residents go only into units that are in use.
    const found = await findUnit(supabase, fields.data.unitLabel);
    if ("error" in found) return fail(found.error);
    if (!found.unit?.is_active) return fail("unit_required");
    unitId = found.unit.id;
  }

  // Any login with this email, pending or accepted, in any compound, means the
  // email is taken. Checking first means we never re-send someone else's
  // invitation, and never get back a login we did not make.
  const { data: taken, error: takenError } = await supabase.rpc("admin_email_has_login", {
    p_email: email.data,
  });
  if (takenError) return fail(unexpected("check email", takenError));
  if (taken) return fail("email_taken");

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
  const values = typedValues(formData, PERSON_FIELDS);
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
    // A resident moves only into a unit in use, but may stay in their current one.
    const found = await findUnit(supabase, fields.data.unitLabel);
    if ("error" in found) return fail(found.error);
    const { unit } = found;
    if (!unit || (!unit.is_active && unit.id !== person.unit_id)) return fail("unit_required");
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
