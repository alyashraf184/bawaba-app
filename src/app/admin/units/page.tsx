import { getTranslations } from "next-intl/server";

import { byName } from "@/lib/admin/sort";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import { AddUnitsForm } from "./add-units-form";
import { GenerateUnitsForm } from "./generate-units-form";
import { UnitsList } from "./units-list";

export default async function UnitsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: units, error } = await supabase
    .from("units")
    .select("id, label, is_active, profiles(count)");
  if (error) throw error;
  units.sort(byName((u) => u.label));

  const t = await getTranslations("admin.units");
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>

      <section className="space-y-3 rounded-xl border p-4">
        <h2 className="font-semibold">{t("range.title")}</h2>
        <GenerateUnitsForm />
      </section>

      <details className="rounded-xl border p-4">
        <summary className="cursor-pointer font-semibold">{t("addTitle")}</summary>
        <div className="pt-3">
          <AddUnitsForm />
        </div>
      </details>

      {units.length > 0 && (
        <UnitsList
          units={units.map((u) => ({
            id: u.id,
            label: u.label,
            isActive: u.is_active,
            residents: u.profiles[0]?.count ?? 0,
          }))}
        />
      )}
    </main>
  );
}
