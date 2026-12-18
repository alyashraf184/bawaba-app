import { z } from "zod";

import { idSchema } from "@/lib/ids";

/**
 * The entry log's filters come from the page address (?date=…&gate=…), so
 * they can be bookmarked and shared. Anything invalid falls back to "all"
 * or to today, never to an error.
 */
export const LOG_PAGE_SIZE = 50;

export type LogFilters = {
  date: string;
  gate: string | null;
  result: "granted" | "denied" | null;
  page: number;
};

const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const dateSchema = z.iso.date();

export function parseLogFilters(params: Record<string, unknown>, today: string): LogFilters {
  const date = dateSchema.safeParse(one(params.date));
  const gate = idSchema.safeParse(one(params.gate));
  const result = z.enum(["granted", "denied"]).safeParse(one(params.result));
  const page = z.coerce.number().int().min(1).max(10_000).safeParse(one(params.page));
  return {
    date: date.success && date.data <= today ? date.data : today,
    gate: gate.success ? gate.data : null,
    result: result.success ? result.data : null,
    page: page.success ? page.data : 1,
  };
}

/** The address of the log with these filters (defaults left out). */
export function logHref(filters: LogFilters, today: string): string {
  const query = new URLSearchParams();
  if (filters.date !== today) query.set("date", filters.date);
  if (filters.gate) query.set("gate", filters.gate);
  if (filters.result) query.set("result", filters.result);
  if (filters.page > 1) query.set("page", String(filters.page));
  const text = query.toString();
  return text ? `/admin/log?${text}` : "/admin/log";
}
