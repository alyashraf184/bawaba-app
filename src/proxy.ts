import { NextResponse, type NextRequest } from "next/server";

import { requiresSignIn } from "@/lib/auth/routes";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page. Two jobs:
 * 1. Keep the login session fresh (rotate tokens, rewrite the cookie).
 * 2. Send signed-out visitors away from protected pages early.
 *
 * This is only a quick pre-check. The real role check is requireRole() in
 * every role page and layout, and the database enforces Row Level Security.
 */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (!userId && requiresSignIn(pathname)) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/set-password") loginUrl.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(loginUrl);
    // Carry over any cookie changes (e.g. a cleared, expired session).
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}

export const config = {
  // Skip static files, images, the manifest and robots.txt; run on everything else.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
