/** Error codes admin screens show; each has a translation under `admin.errors`. */
export type AdminError =
  | "label_taken"
  | "invalid_label"
  | "invalid_name"
  | "invalid_email"
  | "email_taken"
  | "invalid_phone"
  | "unit_required"
  | "not_found"
  | "too_many"
  | "invalid_range"
  | "email_limit"
  | "invalid_pass_days"
  | "invalid_retention_days"
  | "unexpected";

/** Postgres "unique violation": the name is already used in this compound. */
export function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

export function unexpected(
  where: string,
  error: { code?: string; message?: string },
): "unexpected" {
  console.error(`${where} failed`, error.code, error.message);
  return "unexpected";
}

/**
 * Maps a Supabase Auth error from an invitation to what the admin sees.
 * See https://supabase.com/docs/guides/auth/debugging/error-codes
 */
export function inviteErrorFrom(error: { code?: string; message?: string }): AdminError {
  switch (error.code) {
    case "email_exists":
      return "email_taken";
    case "email_address_invalid":
    case "validation_failed":
      return "invalid_email";
    case "over_email_send_rate_limit":
      return "email_limit";
    default:
      return unexpected("invite", error);
  }
}
