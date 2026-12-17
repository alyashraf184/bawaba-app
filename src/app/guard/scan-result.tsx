"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { useFormatter, useTimeZone, useTranslations } from "next-intl";
import { cn } from "cn";

import { TypedText } from "@/components/typed-text";
import { displayEnd } from "@/lib/passes/time";

import type { CheckResult } from "./actions";

/** The big green / red answer the guard reads at a glance. */
export function ScanResult({ result }: { result: CheckResult }) {
  const t = useTranslations();
  const format = useFormatter();
  const timeZone = useTimeZone() ?? "UTC";

  if (!result.ok) {
    return (
      <div
        role="status"
        className="rounded-xl border-2 border-amber-500 bg-amber-50 p-4 text-lg text-amber-950 dark:bg-amber-950 dark:text-amber-100"
      >
        {result.error === "unexpected"
          ? t("common.unexpectedError")
          : t(`guard.errors.${result.error}`)}
      </div>
    );
  }

  const o = result.outcome;
  const granted = o.result === "granted";
  const Icon = granted ? CircleCheck : CircleX;
  const entry =
    !granted || o.uses_count === null
      ? null
      : o.max_uses !== null
        ? t("guard.result.entry", { count: o.uses_count, max: o.max_uses })
        : o.pass_type === "multi"
          ? t("guard.result.entryUnlimited", { count: o.uses_count })
          : null;

  return (
    <div
      role="status"
      className={cn(
        "space-y-3 rounded-xl p-5 text-white",
        granted ? "bg-emerald-700" : "bg-red-700",
      )}
    >
      <p className="flex items-center gap-3 text-2xl font-bold">
        <Icon className="size-9 shrink-0" />
        {granted ? t("guard.result.granted") : t("guard.result.denied")}
      </p>
      {o.deny_reason && <p className="text-lg">{t(`guard.result.reasons.${o.deny_reason}`)}</p>}
      {o.visitor_name && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
          <dt className="opacity-80">{t("guard.result.visitor")}</dt>
          <dd className="font-semibold">
            <TypedText>{o.visitor_name}</TypedText>
          </dd>
          <dt className="opacity-80">{t("guard.result.unit")}</dt>
          <dd className="font-semibold">
            <TypedText>{o.unit_label}</TypedText>
          </dd>
          {o.valid_until && (
            <>
              <dt className="opacity-80">{t("guard.result.validUntil")}</dt>
              <dd>
                {format.dateTime(displayEnd(o.valid_until, timeZone), {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </dd>
            </>
          )}
        </dl>
      )}
      {entry && <p className="text-lg font-semibold">{entry}</p>}
    </div>
  );
}
