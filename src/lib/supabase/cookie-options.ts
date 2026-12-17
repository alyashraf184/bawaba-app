import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * SECURITY: the session cookie is httpOnly, so page JavaScript (including any
 * injected script) cannot read the login tokens. This works because the app
 * never talks to Supabase from the browser: every call goes through the server.
 */
export const authCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
