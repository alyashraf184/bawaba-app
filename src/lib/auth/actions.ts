"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/** Signs out this device only (other devices stay signed in). */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
