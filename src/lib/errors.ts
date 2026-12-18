/** Database errors every area meets. */

/** Postgres "unique violation": e.g. the name is already used in this compound. */
export function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

/** Postgres "foreign key violation": e.g. a unit that is not in this compound. */
export function isForeignKeyViolation(error: { code?: string } | null): boolean {
  return error?.code === "23503";
}

/** An error the screen cannot explain: log it on the server, show a generic message. */
export function unexpected(
  where: string,
  error: { code?: string; message?: string },
): "unexpected" {
  console.error(`${where} failed`, error.code, error.message);
  return "unexpected";
}
