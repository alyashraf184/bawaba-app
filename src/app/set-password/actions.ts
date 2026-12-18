"use server";

import { redirect } from "next/navigation";

import { newPasswordSchema, type PasswordProblem } from "@/lib/auth/password";
import { getSession, landingPathFor } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type SetPasswordState = {
  error?: PasswordProblem | "weak" | "samePassword" | "unexpected";
};

export async function setPassword(
  _prev: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const parsed = newPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: (parsed.error.issues[0]?.message ?? "tooShort") as PasswordProblem };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return { error: "weak" };
    if (error.code === "same_password") return { error: "samePassword" };
    console.error("updateUser(password) failed", error.code, error.status);
    return { error: "unexpected" };
  }

  redirect(landingPathFor(await getSession()));
}
