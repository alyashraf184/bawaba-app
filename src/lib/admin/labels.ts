import { z } from "zod";

import { latinDigits } from "@/lib/digits";
import { isPlainText } from "@/lib/text";

/**
 * A unit or gate name as stored: digits in 0-9 (so "٥٢-١٠١" is "52-101"),
 * no spaces at the ends, single spaces inside.
 */
export function cleanLabel(text: string): string {
  return latinDigits(text).trim().replace(/\s+/g, " ");
}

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

/**
 * Units named building-floor, each floor one unit: building 52 with 4 floors
 * gives 52-101, 52-201, 52-301 and 52-401.
 */
export function floorUnitLabels(
  fromBuilding: number,
  toBuilding: number,
  floors: number,
): string[] {
  const labels: string[] = [];
  for (let building = fromBuilding; building <= toBuilding; building++) {
    for (let floor = 1; floor <= floors; floor++) labels.push(`${building}-${floor}01`);
  }
  return labels;
}
