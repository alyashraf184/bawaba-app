import { z } from "zod";

import { latinDigits } from "@/lib/digits";
import { isPlainText } from "@/lib/text";

import type { AdminError } from "./errors";
import { cleanLabel } from "./labels";

/** The same limits as the checks on public.compounds. */
export const PASS_DAYS = { min: 1, max: 365 } as const;
export const RETENTION_DAYS = { min: 7, max: 3650 } as const;

/** What the admin typed, echoed back after an error. */
export type SettingsValues = { name: string; passDays: string; retentionDays: string };

export type CompoundSettings = { name: string; maxPassDays: number; retentionDays: number };

const nameSchema = z
  .string()
  .transform(cleanLabel)
  .pipe(z.string().min(1).max(100).refine(isPlainText));

/** Whole days typed with any digits ("٩٠" is 90), inside the limits. */
function daysSchema({ min, max }: { min: number; max: number }) {
  return z
    .string()
    .transform((s) => latinDigits(s).trim())
    .pipe(z.string().regex(/^[0-9]{1,5}$/))
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));
}

export function settingsValuesFrom(formData: FormData): SettingsValues {
  const read = (key: string) => String(formData.get(key) ?? "").slice(0, 200);
  return { name: read("name"), passDays: read("passDays"), retentionDays: read("retentionDays") };
}

export function parseSettings(
  values: SettingsValues,
): { settings: CompoundSettings } | { error: AdminError } {
  const name = nameSchema.safeParse(values.name);
  if (!name.success) return { error: "invalid_name" };
  const passDays = daysSchema(PASS_DAYS).safeParse(values.passDays);
  if (!passDays.success) return { error: "invalid_pass_days" };
  const retentionDays = daysSchema(RETENTION_DAYS).safeParse(values.retentionDays);
  if (!retentionDays.success) return { error: "invalid_retention_days" };
  return {
    settings: { name: name.data, maxPassDays: passDays.data, retentionDays: retentionDays.data },
  };
}
