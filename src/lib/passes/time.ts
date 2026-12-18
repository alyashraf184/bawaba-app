/** Date helpers that work in the compound's time zone, whatever the server's. */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** How far `timeZone` is ahead of UTC at instant `t`, in milliseconds. */
function zoneOffsetMs(t: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(t));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const wallClockAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return wallClockAsUtc - Math.floor(t / 1000) * 1000;
}

function parseDate(date: string): [number, number, number] {
  const m = DATE_RE.exec(date);
  if (!m) throw new Error(`Invalid date: ${date}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** The instant a calendar day ("2026-12-17") begins in `timeZone`. */
export function startOfDay(date: string, timeZone: string): Date {
  const [y, m, d] = parseDate(date);
  const midnightUtc = Date.UTC(y, m - 1, d);
  // Two passes settle the offset correctly even across a daylight-saving change.
  const first = midnightUtc - zoneOffsetMs(midnightUtc, timeZone);
  return new Date(midnightUtc - zoneOffsetMs(first, timeZone));
}

/** Today's calendar date in `timeZone`, as "YYYY-MM-DD". */
export function todayIn(timeZone: string, now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** Calendar arithmetic on "YYYY-MM-DD" strings. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * The validity window of a pass for `days` whole days starting on `date`:
 * from the start of that day (or from now, if the day has already begun)
 * until midnight after the last day.
 */
export function passWindow(date: string, days: number, timeZone: string, now: Date) {
  const dayStart = startOfDay(date, timeZone);
  return {
    validFrom: dayStart > now ? dayStart : now,
    validUntil: startOfDay(addDays(date, days), timeZone),
  };
}

/**
 * How to SHOW a pass's end. Passes end at midnight, which reads as the start
 * of the next day ("until Saturday 12:00 AM"); show the last minute of the
 * previous day instead ("until Friday 11:59 PM"). Other times are shown as is.
 */
export function displayEnd(until: string | Date, timeZone: string): Date {
  const end = new Date(until);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(end);
  return time === "00:00:00" ? new Date(end.getTime() - 60_000) : end;
}
