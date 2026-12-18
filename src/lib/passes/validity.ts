import type { createFormatter } from "next-intl";

import { displayEnd } from "./time";

type Formatter = ReturnType<typeof createFormatter>;

/**
 * A pass's start and end as text, for the `passes.validity` message and the
 * WhatsApp text. The end is shown as the last minute of the day (displayEnd).
 */
export function passTimes(
  format: Formatter,
  pass: { validFrom: string; validUntil: string },
  timeZone: string,
  dateStyle: "medium" | "full" = "medium",
): { from: string; until: string } {
  const when = (date: Date) => format.dateTime(date, { dateStyle, timeStyle: "short" });
  return {
    from: when(new Date(pass.validFrom)),
    until: when(displayEnd(pass.validUntil, timeZone)),
  };
}
