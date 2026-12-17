/**
 * The visitor's IP address, for the sign-in throttle. On Vercel, the platform
 * sets these headers itself (a visitor cannot fake them there). Anywhere else
 * they may be missing or untrue, so the throttle never relies on the IP alone:
 * the per-email limit always applies.
 */
const IP_PATTERN = /^[0-9a-fA-F:.]{2,45}$/;

export function clientIp(headers: Headers): string | null {
  const candidate = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  const ip = candidate.trim();
  return IP_PATTERN.test(ip) ? ip : null;
}
