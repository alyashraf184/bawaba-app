"use client";

import { useFormatter, useTranslations } from "next-intl";

import { AccessResultBadge } from "@/components/access-result-badge";
import { TypedText } from "@/components/typed-text";
import type { Database } from "@/types/database";

type Enums = Database["public"]["Enums"];

export type RecentScan = {
  id: string;
  scannedAt: string;
  method: Enums["access_method"];
  result: Enums["access_result"];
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
              <AccessResultBadge result={scan.result} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
