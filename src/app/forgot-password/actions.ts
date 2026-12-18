"use server";

import { after } from "next/server";
import { emailSchema } from "@/lib/auth/email";

import { createClient } from "@/lib/supabase/server";

export type ForgotPasswordState = { sent: boolean };

/**
 * SECURITY: always answers "sent", whether or not the email has an account,
 * so this form cannot reveal who lives in the compound. The email is sent
 * AFTER the answer: Supabase sends it only for real accounts, so waiting for
 * it would make their answers slower, which gives them away just the same.
 * Supabase limits how many reset emails go out (auth.rate_limit in
 * supabase/config.jsonc).
 */
export async function requestPasswordReset(
  _prev: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (email.success) {
    const supabase = await createClient();
    after(async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email.data);
      if (error) console.error("resetPasswordForEmail failed", error.code, error.status);
    });
  }
  return { sent: true };
}
