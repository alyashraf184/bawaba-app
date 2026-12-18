/**
 * True when typed text has no control characters (NUL, tab, new line...).
 * Names and labels are one plain line; a NUL also makes Postgres refuse the
 * whole row with an unexpected error, so refuse it at the form instead.
 */
export function isPlainText(text: string): boolean {
  return !/\p{Cc}/u.test(text);
}
