import { latinDigits } from "@/lib/digits";
import { PASS_TOKEN_RE } from "@/lib/passes/share";

const PASS_LINK_RE = /\/p\/([A-Za-z0-9_-]{43})(?:[?#].*)?$/;

/**
 * Reads what the camera saw. A pass QR holds only the 43-character token,
 * but a visitor may also show a QR of the pass link, so take the token from
 * the end of a `/p/<token>` link too. Anything else is not a pass.
 */
export function tokenFromScan(text: string): string | null {
  const trimmed = text.trim();
  if (PASS_TOKEN_RE.test(trimmed)) return trimmed;
  return PASS_LINK_RE.exec(trimmed)?.[1] ?? null;
}

/** Keeps only digits (Arabic-Indic too, converted) and at most 6 of them. */
export function cleanCodeInput(input: string): string {
  return latinDigits(input).replace(/\D/g, "").slice(0, 6);
}
