import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

/**
 * SECURITY: a client with the SECRET key. It bypasses Row Level Security, so
 * use it ONLY for Supabase Auth admin calls (inviting people) and ONLY after
 * requireRole("admin"). Read and write app data with the normal client, so
 * RLS and the audit log still see who did it.
 */
export function createAdminAuthClient() {
  return createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.admin;
}
