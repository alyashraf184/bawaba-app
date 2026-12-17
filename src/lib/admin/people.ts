import type { Database } from "@/types/database";

type Generated = Database["public"]["Functions"]["admin_list_people"]["Returns"][number];

/**
 * A row of admin_list_people. The generated types cannot tell which columns
 * of a function's result may be empty, so those are spelled out here.
 */
export type PersonRow = Omit<Generated, "unit_id" | "unit_label" | "phone" | "last_sign_in_at"> & {
  unit_id: string | null;
  unit_label: string | null;
  phone: string | null;
  last_sign_in_at: string | null;
};

export type PersonStatus = "active" | "disabled" | "pending";

/** What to show: an unaccepted invitation reads "Invited" until they set a password. */
export function personStatus(person: Pick<PersonRow, "status" | "invite_pending">): PersonStatus {
  if (person.status === "disabled") return "disabled";
  return person.invite_pending ? "pending" : "active";
}
