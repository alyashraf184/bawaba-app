import { latinDigits } from "@/lib/digits";

/*
 * Unit and gate names, without zod: browser code imports these, and pulling
 * in a schema module would ship the whole validation library to the phone.
 */

/** The most units one "add" can create. */
export const MAX_UNITS_AT_ONCE = 500;

/**
 * A unit or gate name as stored: digits in 0-9 (so "٥٢-١٠١" is "52-101"),
 * no spaces at the ends, single spaces inside.
 */
export function cleanLabel(text: string): string {
  return latinDigits(text).trim().replace(/\s+/g, " ");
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
