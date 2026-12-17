"use client";

import { useTranslations } from "next-intl";
import { useDeferredValue, useState } from "react";

import { NameRow } from "@/components/admin/name-row";
import { Input } from "@/components/ui/input";
import { cleanLabel } from "@/lib/admin/labels";

import { renameUnit, setUnitActive } from "./actions";

export type UnitItem = { id: string; label: string; isActive: boolean; residents: number };

/** All units, with an instant search (a compound can have hundreds). */
export function UnitsList({ units }: { units: UnitItem[] }) {
  const t = useTranslations("admin.units");
  const [query, setQuery] = useState("");
  const q = cleanLabel(useDeferredValue(query)).toLocaleLowerCase();
  const shown = q ? units.filter((u) => u.label.toLocaleLowerCase().includes(q)) : units;

  return (
    <section className="space-y-3">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("search", { count: units.length })}
        aria-label={t("search", { count: units.length })}
      />
      {shown.length === 0 ? (
        <p className="text-muted-foreground">{t("noMatch")}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {shown.map((unit) => (
            <NameRow
              key={unit.id}
              id={unit.id}
              name={unit.label}
              isActive={unit.isActive}
              detail={t("residents", { count: unit.residents })}
              rename={renameUnit}
              setActive={setUnitActive}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
