import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { PersonStatusBadge } from "@/components/admin/person-status-badge";
import { TypedText } from "@/components/typed-text";
import { personStatus, type PersonRow } from "@/lib/admin/people";
import { byName } from "@/lib/admin/sort";
import { requireRole } from "@/lib/auth/session";
import { idSchema } from "@/lib/ids";
import { createClient } from "@/lib/supabase/server";

import { EditPersonForm, ResendInviteForm, StatusForm } from "./person-forms";

export default async function PersonPage({ params }: PageProps<"/admin/people/[id]">) {
  const profile = await requireRole("admin");
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const [personResult, unitsResult] = await Promise.all([
    // The function returns only this admin's compound; pick one person from it.
    supabase.rpc("admin_list_people").eq("id", id.data).maybeSingle<PersonRow>(),
    supabase.from("units").select("id, label, is_active"),
  ]);
  if (personResult.error) throw personResult.error;
  if (unitsResult.error) throw unitsResult.error;
  const person = personResult.data;
  if (!person) notFound();

  // Residents move only into units in use, but keep showing their current one.
  const units = unitsResult.data
    .filter((u) => u.is_active || u.id === person.unit_id)
    .sort(byName((u) => u.label))
    .map((u) => u.label);

  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const status = personStatus(person);
  const isSelf = person.id === profile.id;

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <Link href="/admin/people" className="text-sm text-muted-foreground hover:underline">
        {t("admin.person.back")}
      </Link>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <h1 className="truncate text-2xl font-bold">
            <TypedText>{person.full_name}</TypedText>
          </h1>
          <PersonStatusBadge status={status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {t(`roles.${person.role}`)}
          {person.unit_label && (
            <>
              {" · "}
              <TypedText>{person.unit_label}</TypedText>
            </>
          )}
        </p>
        <p className="text-sm text-muted-foreground" dir="ltr">
          {person.email}
        </p>
        <p className="text-sm text-muted-foreground">
          {person.last_sign_in_at
            ? t("admin.people.lastSignIn", {
                date: format.dateTime(new Date(person.last_sign_in_at), {
                  dateStyle: "medium",
                  timeStyle: "short",
                }),
              })
            : t("admin.people.never")}
        </p>
      </div>

      {isSelf ? (
        <p className="rounded-lg border p-4 text-sm">{t("admin.person.self")}</p>
      ) : (
        <>
          <EditPersonForm
            units={units}
            person={{
              id: person.id,
              fullName: person.full_name,
              phone: person.phone,
              unitLabel: person.unit_label,
              isResident: person.role === "resident",
            }}
          />
          <div className="space-y-3 border-t pt-6">
            {status === "pending" && <ResendInviteForm personId={person.id} />}
            <StatusForm personId={person.id} disabled={person.status === "disabled"} />
          </div>
        </>
      )}
    </main>
  );
}
