"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { safeNextPath } from "@/lib/auth/routes";
import { loadSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(256),
  next: z.string().max(200).optional(),
});

export type SignInState = {
  error?: "invalid" | "rateLimited" | "unexpected";
  email?: string;
};

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  const email = String(formData.get("email") ?? "").slice(0, 254);
  // SECURITY: one message for "no such user" and "wrong password", so the
  // form cannot be used to discover which emails have accounts.
  if (!parsed.success) return { error: "invalid", email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (error.status === 429) return { error: "rateLimited", email };
    if (error.code === "invalid_credentials") return { error: "invalid", email };
    console.error("signIn failed", error.code, error.status);
    return { error: "unexpected", email };
  }

  const session = await loadSession(supabase, data.user.id);
  if (session.state !== "active") redirect("/account-unavailable");
  redirect(safeNextPath(parsed.data.next, session.profile.role));
}
