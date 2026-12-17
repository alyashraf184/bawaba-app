import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { requireRole } from "@/lib/auth/session";
import { byName } from "@/lib/admin/sort";
import { createClient } from "@/lib/supabase/server";

import { InviteForm } from "./invite-form";

export default async function InvitePage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: units, error } = await supabase.from("units").select("label").eq("is_active", true);
  if (error) throw error;
  units.sort(byName((u) => u.label));

  const t = await getTranslations("admin");
  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <Link href="/admin/people" className="text-sm text-muted-foreground hover:underline">
        {t("person.back")}
      </Link>
      <h1 className="text-2xl font-bold">{t("invite.title")}</h1>
      <p className="text-sm text-muted-foreground">{t("invite.description")}</p>
      <InviteForm units={units.map((u) => u.label)} />
    </main>
  );
}
