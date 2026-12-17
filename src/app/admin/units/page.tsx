import { getTranslations } from "next-intl/server";

import { NameRow } from "@/components/admin/name-row";
import { requireRole } from "@/lib/auth/session";
import { byName } from "@/lib/admin/sort";
import { createClient } from "@/lib/supabase/server";

import { AddUnitsForm } from "./add-units-form";
import { renameUnit, setUnitActive } from "./actions";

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
        <h2 className="font-semibold">{t("addTitle")}</h2>
        <AddUnitsForm />
      </section>

      {units.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {units.map((unit) => (
            <NameRow
              key={unit.id}
              id={unit.id}
              name={unit.label}
              isActive={unit.is_active}
              detail={t("residents", { count: unit.profiles[0]?.count ?? 0 })}
              rename={renameUnit}
              setActive={setUnitActive}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
