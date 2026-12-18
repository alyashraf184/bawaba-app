import "server-only";

import { createSecretClient } from "@/lib/supabase/secret";

/**
 * SECURITY: limits password guessing (see the sign_in_throttle migration).
 * Supabase Auth only sees our server's IP, so it cannot tell visitors apart;
 * the database counts failed attempts per email and per visitor IP instead.
 * Uses the secret key because browsers must never be able to clear a record.
 */
export type SignInGate = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/** Call before checking a password. If allowed, the attempt counts as failed until signInSucceeded. */
export async function beginSignIn(email: string, ip: string | null): Promise<SignInGate> {
  const { data, error } = await createSecretClient().rpc("sign_in_begin", {
    p_email: email,
    p_ip: ip ?? "",
  });
  // Fail closed: without the throttle, guessing would be unlimited.
  if (error) throw new Error(`sign_in_begin failed: ${error.code} ${error.message}`);
  return data > 0 ? { allowed: false, retryAfterSeconds: data } : { allowed: true };
}

/** The password was right: forget this email's failed attempts. */
export async function signInSucceeded(email: string): Promise<void> {
  const { error } = await createSecretClient().rpc("sign_in_succeeded", { p_email: email });
  // Not fatal: the record expires by itself within 15 minutes.
  if (error) console.error("sign_in_succeeded failed", error.code, error.message);
}
