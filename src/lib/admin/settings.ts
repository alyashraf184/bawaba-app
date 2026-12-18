import { z } from "zod";

import { formValues } from "@/lib/form-values";
import { isPlainText } from "@/lib/text";
import { wholeNumberSchema } from "@/lib/whole-number";

import type { AdminError } from "./errors";
import { PASS_DAYS, RETENTION_DAYS } from "./settings-limits";
import { cleanLabel } from "./unit-names";

/** What the admin typed, echoed back after an error. */
export type SettingsValues = { name: string; passDays: string; retentionDays: string };

export type CompoundSettings = { name: string; maxPassDays: number; retentionDays: number };

const nameSchema = z
  .string()
  .transform(cleanLabel)
  .pipe(z.string().min(1).max(100).refine(isPlainText));

export function settingsValuesFrom(formData: FormData): SettingsValues {
  return formValues(formData, ["name", "passDays", "retentionDays"], 200);
}

export function parseSettings(
  values: SettingsValues,
): { settings: CompoundSettings } | { error: AdminError } {
  const name = nameSchema.safeParse(values.name);
  if (!name.success) return { error: "invalid_name" };
  const passDays = wholeNumberSchema(PASS_DAYS).safeParse(values.passDays);
  if (!passDays.success) return { error: "invalid_pass_days" };
  const retentionDays = wholeNumberSchema(RETENTION_DAYS).safeParse(values.retentionDays);
  if (!retentionDays.success) return { error: "invalid_retention_days" };
  return {
    settings: { name: name.data, maxPassDays: passDays.data, retentionDays: retentionDays.data },
  };
}
