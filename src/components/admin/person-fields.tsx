"use client";

import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * The resident's unit: typed, with the compound's units suggested as you go
 * (a dropdown of hundreds of units is slow to use on a phone). The server
 * looks the unit up by name, so a typo is refused, never guessed.
 */
export function UnitInput({
  units,
  defaultValue,
  label,
}: {
  units: string[];
  defaultValue?: string | null;
  label: string;
}) {
  const t = useTranslations("admin.invite");
  return (
    <Field id="unit" label={label} hint={t("unitHint")}>
      <Input
        id="unit"
        name="unit"
        list="unit-options"
        defaultValue={defaultValue ?? ""}
        maxLength={50}
        required
        autoComplete="off"
      />
      <datalist id="unit-options">
        {units.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
    </Field>
  );
}

/** Form pieces shared by the invite and edit-person forms. */
export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
