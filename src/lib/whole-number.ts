import { z } from "zod";

import { latinDigits } from "@/lib/digits";

/** A whole number typed with any digits ("٩٠" is 90), inside the limits. */
export function wholeNumberSchema({ min, max }: { min: number; max: number }) {
  return z
    .string()
    .transform((s) => latinDigits(s).trim())
    .pipe(z.string().regex(/^[0-9]{1,5}$/))
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));
}
