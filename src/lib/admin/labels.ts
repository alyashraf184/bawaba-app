import { z } from "zod";

import { isPlainText } from "@/lib/text";

import { cleanLabel } from "./unit-names";

/** A unit or gate name, cleaned like every other: 1 to 50 characters. */
export const nameSchema = z
  .string()
  .transform(cleanLabel)
  .pipe(z.string().min(1).max(50).refine(isPlainText));

/** Splits pasted unit names (one per line) into clean, unique labels; blank lines are dropped. */
export function parseLabels(text: string): string[] {
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const label = cleanLabel(line);
    if (label) seen.add(label);
  }
  return [...seen];
}
