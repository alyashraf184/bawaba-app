/**
 * What the person typed into these fields, as text (capped, so a huge post
 * is not echoed back). Actions return it after an error, because React
 * empties a form after each send: the fields take it as their defaultValue.
 */
export function formValues<K extends string>(
  formData: FormData,
  keys: readonly K[],
  maxLength = 300,
): Record<K, string> {
  return Object.fromEntries(
    keys.map((k) => {
      const v = formData.get(k);
      return [k, typeof v === "string" ? v.slice(0, maxLength) : ""];
    }),
  ) as Record<K, string>;
}
