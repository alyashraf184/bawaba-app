"use client";

import { useFormatter, useTranslations } from "next-intl";

import { AdminError } from "@/components/admin/admin-error";
import { TypedText } from "@/components/typed-text";

import type { AddUnitsState } from "./actions";

const SHOW_SKIPPED = 10;

/** What an add did: "480 units added. 2 already exist: 1-101, 1-201". */
export function AddResult({ state }: { state: AddUnitsState }) {
  const t = useTranslations("admin.units");
  const format = useFormatter();

  if (state.error) return <AdminError error={state.error} />;
  if (state.added === undefined) return null;
  const skipped = state.skipped ?? [];
  return (
    <p role="status" className="text-sm">
      {t("added", { count: state.added })}
      {skipped.length > 0 && (
        <>
          {" "}
          {t.rich("skipped", {
            count: skipped.length,
            // The first few names are enough to recognise a mistake.
            labels: () => (
              <>
                {format.list(
                  skipped
                    .slice(0, SHOW_SKIPPED)
                    .map((label) => <TypedText key={label}>{label}</TypedText>),
                  { type: "unit" },
                )}
                {skipped.length > SHOW_SKIPPED && "…"}
              </>
            ),
          })}
        </>
      )}
    </p>
  );
}
