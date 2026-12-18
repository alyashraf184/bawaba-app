/** Columns the resident's pass list shows. Never the token hash. */
export const PASS_LIST_COLUMNS =
  "id, visitor_name, pass_type, valid_from, valid_until, status" as const;

/** Columns a pass's own page shows. Never the token hash. */
export const PASS_COLUMNS =
  "id, visitor_name, visitor_phone, note, pass_type, valid_from, valid_until, max_uses, uses_count, status, short_code, created_at" as const;
