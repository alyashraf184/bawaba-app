import "server-only";

import { createSecretClient } from "./secret";

/**
 * Supabase Auth admin calls (inviting people), with the secret key. Use ONLY
 * after requireRole("admin"). Read and write app data with the normal client,
 * so RLS and the audit log still see who did it.
 */
export function createAdminAuthClient() {
  return createSecretClient().auth.admin;
}
