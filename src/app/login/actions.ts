"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { clientIp } from "@/lib/auth/client-ip";
import { emailSchema } from "@/lib/auth/email";
import { safeNextPath } from "@/lib/auth/routes";
import { loadSession } from "@/lib/auth/session";
import { beginSignIn, signInSucceeded } from "@/lib/auth/sign-in-throttle";
import { createClient } from "@/lib/supabase/server";

const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(256),
  next: z.string().max(200).optional(),
});

export type SignInState = {
  error?: "invalid" | "tooManyAttempts" | "rateLimited" | "unexpected";
  /** With tooManyAttempts: whole minutes until the next try is allowed. */
  retryMinutes?: number;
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

  // SECURITY: limit guessing per email and per visitor IP. Every email gets
  // the same treatment, so this reveals nothing about which ones exist.
  const gate = await beginSignIn(parsed.data.email, clientIp(await headers())).catch(
    (cause: unknown) => (console.error(cause), null),
  );
  if (!gate) return { error: "unexpected", email };
  if (!gate.allowed) {
    return {
      error: "tooManyAttempts",
      retryMinutes: Math.ceil(gate.retryAfterSeconds / 60),
      email,
    };
  }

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

  const [, session] = await Promise.all([
    signInSucceeded(parsed.data.email),
    loadSession(supabase, data.user.id),
  ]);
  if (session.state !== "active") redirect("/account-unavailable");
  redirect(safeNextPath(parsed.data.next, session.profile.role));
}
