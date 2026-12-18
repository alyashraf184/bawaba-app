import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

import { fetchWithAdminTimeout } from "./fetch-timeout";

/**
 * SECURITY: a client with the SECRET key. It bypasses Row Level Security.
 * Only two modules may use it, each exposing a narrow set of calls:
 *   - lib/supabase/admin.ts: Supabase Auth admin calls (invitations), after requireRole("admin");
 *   - lib/auth/sign-in-throttle.ts: the sign-in throttle, which browsers must not reach.
 * Read and write app data with the normal client (lib/supabase/server.ts).
 */
export function createSecretClient() {
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithAdminTimeout },
  });
}
