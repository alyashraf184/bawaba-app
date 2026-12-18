import type { Database } from "@/types/database";

export type Role = Database["public"]["Enums"]["user_role"];

/** Where each role lands after signing in. */
const ROLE_HOME: Record<Role, `/${string}`> = {
  admin: "/admin",
  resident: "/resident",
  guard: "/guard",
};

export function homePathFor(role: Role): string {
  return ROLE_HOME[role];
}

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * The role a path belongs to, or null if the path is not inside a role area.
 * Each role area is open to exactly one role.
 */
export function roleForPath(pathname: string): Role | null {
  for (const [role, base] of Object.entries(ROLE_HOME) as [Role, string][]) {
    if (isUnder(pathname, base)) return role;
  }
  return null;
}

/** Pages a signed-out visitor must not see (proxy sends them to /login). */
export function requiresSignIn(pathname: string): boolean {
  return roleForPath(pathname) !== null || isUnder(pathname, "/set-password");
}

/**
 * SECURITY: decide where to go after sign-in. The `next` value comes from
 * the URL, so an attacker controls it. Only a path inside the user's own
 * area is accepted; anything else (other sites, `//evil.com`, `/\evil.com`,
 * another role's area) falls back to the role's home page.
 */
export function safeNextPath(next: unknown, role: Role): string {
  const home = homePathFor(role);
  if (typeof next !== "string" || !/^\/[A-Za-z0-9/_-]*$/.test(next) || next.includes("//")) {
    return home;
  }
  return roleForPath(next) === role ? next : home;
}
