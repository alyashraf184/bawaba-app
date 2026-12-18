"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useDeferredValue, useState } from "react";

import { PersonStatusBadge } from "@/components/admin/person-status-badge";
import { TypedText } from "@/components/typed-text";
import { Input } from "@/components/ui/input";
import type { PersonStatus } from "@/lib/admin/people";

export type PersonListItem = {
  id: string;
  fullName: string;
  email: string;
  role: "admin" | "guard" | "resident";
  unitLabel: string | null;
  status: PersonStatus;
};

/** Everyone in the compound, with an instant filter (no round trip per letter). */
export function PeopleList({ people, myId }: { people: PersonListItem[]; myId: string }) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLocaleLowerCase();
  const shown = q
    ? people.filter((p) =>
        [p.fullName, p.email, p.unitLabel ?? ""].some((s) => s.toLocaleLowerCase().includes(q)),
      )
    : people;

  return (
    <div className="space-y-3">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("admin.people.search")}
        aria-label={t("admin.people.search")}
      />
      {shown.length === 0 ? (
        <p className="text-muted-foreground">{t("admin.people.noMatch")}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {shown.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/people/${p.id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-muted/50"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-medium">
                    <TypedText>{p.fullName}</TypedText>
                    {p.id === myId && (
                      <span className="text-sm font-normal text-muted-foreground">
                        {" "}
                        · {t("admin.people.you")}
                      </span>
                    )}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {t(`roles.${p.role}`)}
                    {p.unitLabel && (
                      <>
                        {" · "}
                        <TypedText>{p.unitLabel}</TypedText>
                      </>
                    )}
                    {" · "}
                    <TypedText>{p.email}</TypedText>
                  </p>
                </div>
                <PersonStatusBadge status={p.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
