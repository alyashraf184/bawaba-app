import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import { homePathFor, type Role } from "./routes";

export type Profile = {
  id: string;
  compoundId: string;
  role: Role;
  unitId: string | null;
  fullName: string;
  compound: { name: string; timeZone: string; maxPassDays: number; retentionDays: number };
};

export type Session =
  | { state: "signed-out" }
  /** Signed in, but the account has no profile or an admin disabled it. */
  | { state: "unavailable" }
  | { state: "active"; profile: Profile };

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Reads a signed-in user's profile, with their compound's settings in the
 * same query, through Row Level Security (users can always read their own
 * row, even when disabled, so we can tell them why).
 */
export async function loadSession(supabase: ServerClient, userId: string): Promise<Session> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, compound_id, role, unit_id, full_name, status, compounds(name, time_zone, max_pass_duration_days, retention_days)",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!profile || profile.status !== "active" || !profile.compounds)
    return { state: "unavailable" };

  return {
    state: "active",
    profile: {
      id: profile.id,
      compoundId: profile.compound_id,
      role: profile.role,
      unitId: profile.unit_id,
      fullName: profile.full_name,
      compound: {
        name: profile.compounds.name,
        timeZone: profile.compounds.time_zone,
        maxPassDays: profile.compounds.max_pass_duration_days,
        retentionDays: profile.compounds.retention_days,
      },
    },
  };
}

/**
 * The real access check (proxy.ts only does a quick pre-check). Verifies the
 * login token's signature, then loads the profile. `cache` makes it run once
 * per request however many components ask.
 */
export const getSession = cache(async (): Promise<Session> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  return userId ? loadSession(supabase, userId) : { state: "signed-out" };
});

/** Where a session belongs: the sign-in page, the "unavailable" page or its role home. */
export function landingPathFor(session: Session): string {
  switch (session.state) {
    case "signed-out":
      return "/login";
    case "unavailable":
      return "/account-unavailable";
    case "active":
      return homePathFor(session.profile.role);
  }
}

/**
 * Guard for every role page and layout: returns the profile if the user is
 * signed in, active and has this role; otherwise redirects them where they
 * belong.
 */
export async function requireRole<R extends Role>(role: R): Promise<Profile & { role: R }> {
  const session = await getSession();
  if (session.state === "active" && session.profile.role === role) {
    return session.profile as Profile & { role: R };
  }
  redirect(landingPathFor(session));
}
