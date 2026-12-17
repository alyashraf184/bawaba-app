"use client";

import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

export type UnitOption = { id: string; label: string };

/** Form pieces shared by the invite and edit-person forms. */
export function UnitSelect({
  units,
  defaultValue,
  label,
}: {
  units: UnitOption[];
  defaultValue?: string | null;
  label: string;
}) {
  const t = useTranslations("admin.invite");
  return (
    <Field id="unitId" label={label}>
      {/* React empties a form after each send and puts back only the
          defaults. A <select> takes its default only when first drawn, so a
          new key draws it again whenever the default changes. */}
      <NativeSelect
        key={defaultValue ?? ""}
        id="unitId"
        name="unitId"
        defaultValue={defaultValue ?? ""}
        required
      >
        <option value="" disabled>
          {t("chooseUnit")}
        </option>
        {units.map((u) => (
          <option key={u.id} value={u.id}>
            {u.label}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
