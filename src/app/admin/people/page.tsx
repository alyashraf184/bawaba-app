import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { personStatus } from "@/lib/admin/people";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import { PeopleList } from "./people-list";

export default async function PeoplePage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();
  // A database function, because emails live in the login accounts, which
  // the app cannot read directly. It returns only this admin's compound.
  const { data: people, error } = await supabase.rpc("admin_list_people");
  if (error) throw error;

  const t = await getTranslations("admin.people");
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <Button asChild>
          <Link href="/admin/people/new">{t("invite")}</Link>
        </Button>
      </div>
      <PeopleList
        myId={profile.id}
        people={people.map((p) => ({
          id: p.id,
          fullName: p.full_name,
          email: p.email,
          role: p.role,
          unitLabel: p.unit_label,
          status: personStatus(p),
        }))}
      />
    </main>
  );
}
