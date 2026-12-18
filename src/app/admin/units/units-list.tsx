"use client";

import { useTranslations } from "next-intl";
import { useDeferredValue, useState } from "react";

import { NameRow } from "@/components/admin/name-row";
import { Input } from "@/components/ui/input";
import { cleanLabel } from "@/lib/admin/unit-names";

import { renameUnit, setUnitActive } from "./actions";

const MAX_ROWS = 50;

export type UnitItem = { id: string; label: string; isActive: boolean; residents: number };

/** The compound's units with an instant search (a compound can have hundreds). */
export function UnitsList({ units }: { units: UnitItem[] }) {
  const t = useTranslations("admin.units");
  const [query, setQuery] = useState("");
  const q = cleanLabel(useDeferredValue(query)).toLocaleLowerCase();
  const matches = q ? units.filter((u) => u.label.toLocaleLowerCase().includes(q)) : units;
  // Each row is a small form; drawing hundreds at once makes typing lag on
  // phones. Show the first ones and let the search find the rest.
  const shown = matches.slice(0, MAX_ROWS);

  return (
    <section className="space-y-3">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("search", { count: units.length })}
        aria-label={t("search", { count: units.length })}
      />
      {matches.length > MAX_ROWS && (
        <p className="text-sm text-muted-foreground">
          {t("showing", { shown: MAX_ROWS, total: matches.length })}
        </p>
      )}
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
