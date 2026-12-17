/**
 * The pass functions in the database raise short codes (see
 * supabase/migrations/*_pass_functions.sql). These are the ones a resident
 * can meet; each has a translation under `passes.errors`.
 */
const KNOWN = [
  "unit_inactive",
  "invalid_visitor_name",
  "invalid_visitor_phone",
  "invalid_note",
  "invalid_validity_window",
  "pass_too_long",
  "invalid_max_uses",
  "short_code_unavailable",
  "pass_not_found",
  "pass_not_active",
] as const;

export type PassError = (typeof KNOWN)[number] | "unexpected";

export function passErrorFrom(message: string | undefined): PassError {
  return (KNOWN as readonly string[]).includes(message ?? "")
    ? (message as PassError)
    : "unexpected";
}
