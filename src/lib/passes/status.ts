import type { Database } from "@/types/database";

type PassStatus = Database["public"]["Enums"]["pass_status"];

/** What a person should see. The database marks 'expired' lazily, so time decides here too. */
export type DisplayStatus = "upcoming" | "active" | "used" | "revoked" | "expired";

export function displayStatus(
  pass: { status: PassStatus; valid_from: string; valid_until: string },
  now: Date,
): DisplayStatus {
  if (pass.status !== "active") return pass.status;
  if (new Date(pass.valid_until) <= now) return "expired";
  if (new Date(pass.valid_from) > now) return "upcoming";
  return "active";
}
