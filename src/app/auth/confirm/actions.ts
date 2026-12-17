"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { emailLinkSchema } from "./email-link";

/** Uses the one-time token from an invite or reset email to sign the user in. */
export async function confirmEmailLink(formData: FormData): Promise<void> {
  const link = emailLinkSchema.safeParse({
    token_hash: formData.get("token_hash"),
    type: formData.get("type"),
  });
  if (!link.success) redirect("/login?error=link");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp(link.data);
  if (error) redirect("/login?error=link");

  redirect("/set-password");
}
