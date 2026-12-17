/** Turns Arabic-Indic (٠-٩) and Persian (۰-۹) digits into 0-9, so "٥٢" and "52" match. */
export function latinDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}
