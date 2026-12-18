import { latinDigits } from "@/lib/digits";

/**
 * Visitor phone numbers. People type Egyptian numbers locally ("010 1234 5678");
 * we store them in international form ("+201012345678") so WhatsApp links work.
 * Arabic-Indic digits ("٠١٠…") are accepted too.
 * Returns null if the input is not a phone number we understand.
 */
export function normalizePhone(input: string): string | null {
  const compact = latinDigits(input).replace(/[\s()-]/g, "");
  if (/^01[0-9]{9}$/.test(compact)) return `+20${compact.slice(1)}`;
  if (/^00[1-9][0-9]{6,14}$/.test(compact)) return `+${compact.slice(2)}`;
  if (/^\+[1-9][0-9]{6,14}$/.test(compact)) return compact;
  return null;
}

/** A pass token as it appears in a QR code or link: 32 random bytes, base64url. */
export const PASS_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

/** The public page a visitor opens. The token is the only secret in it. */
export function passUrl(token: string, appUrl: string): string {
  return new URL(`/p/${token}`, appUrl).toString();
}

/**
 * A WhatsApp "click to chat" link with the message filled in. With a phone
 * number it opens that chat; without one, WhatsApp asks whom to send it to.
 */
export function whatsAppUrl(text: string, phone?: string | null): string {
  const digits = phone ? phone.replace(/\D/g, "") : "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
