import { getTranslations } from "next-intl/server";

import { NameRow } from "@/components/admin/name-row";
import { requireRole } from "@/lib/auth/session";
import { byName } from "@/lib/admin/sort";
import { createClient } from "@/lib/supabase/server";

import { AddGateForm } from "./add-gate-form";
import { renameGate, setGateActive } from "./actions";

export default async function GatesPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: gates, error } = await supabase.from("gates").select("id, name, is_active");
  if (error) throw error;
  gates.sort(byName((g) => g.name));

  const t = await getTranslations("admin.gates");
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <section className="rounded-xl border p-4">
        <AddGateForm />
      </section>
      {gates.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {gates.map((gate) => (
            <NameRow
              key={gate.id}
              id={gate.id}
              name={gate.name}
              isActive={gate.is_active}
              rename={renameGate}
              setActive={setGateActive}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
