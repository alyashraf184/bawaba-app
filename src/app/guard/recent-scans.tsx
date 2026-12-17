"use client";

import { useFormatter, useTranslations } from "next-intl";
import { cn } from "cn";

import { TypedText } from "@/components/typed-text";
import type { Database } from "@/types/database";

type Enums = Database["public"]["Enums"];

export type RecentScan = {
  id: string;
  scannedAt: string;
  method: Enums["access_method"];
  result: Enums["access_result"];
  denyReason: Enums["deny_reason"] | null;
  /** Known only for checks made on this screen (guards cannot read passes). */
  visitorName?: string | null;
};

export function RecentScans({ scans }: { scans: RecentScan[] }) {
  const t = useTranslations("guard.recent");
  const format = useFormatter();

  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{t("title")}</h2>
      {scans.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y rounded-xl border text-sm">
          {scans.map((scan) => (
            <li key={scan.id} className="flex items-center justify-between gap-3 px-4 py-2">
              <span className="min-w-0 truncate">
                <span className="text-muted-foreground tabular-nums">
                  {format.dateTime(new Date(scan.scannedAt), { timeStyle: "short" })}
                </span>{" "}
                · {t(`method.${scan.method}`)}
                {scan.visitorName && (
                  <>
                    {" · "}
                    <TypedText>{scan.visitorName}</TypedText>
                  </>
                )}
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                  scan.result === "granted"
                    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                    : "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
                )}
              >
                {t(scan.result)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
