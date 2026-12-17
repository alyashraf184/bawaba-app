"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { endShift } from "./actions";
import { StartShift } from "./start-shift";

/** Which gate the guard is at, plus "change gate" and "end shift". */
export function ShiftBar({
  gateName,
  startedAt,
  gates,
}: {
  gateName: string;
  startedAt: string;
  gates: { id: string; name: string }[];
}) {
  const t = useTranslations("guard.console");
  const format = useFormatter();
  const [changing, setChanging] = useState(false);

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-lg font-semibold">{t("atGate", { name: gateName })}</p>
          <p className="text-sm text-muted-foreground">
            {t("since", { time: format.dateTime(new Date(startedAt), { timeStyle: "short" }) })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setChanging((c) => !c)}>
            {changing ? t("cancel") : t("changeGate")}
          </Button>
          <form
            action={endShift}
            onSubmit={(e) => {
              if (!window.confirm(t("endShiftConfirm"))) e.preventDefault();
            }}
          >
            <Button type="submit" variant="destructive">
              {t("endShift")}
            </Button>
          </form>
        </div>
      </div>
      {changing && <StartShift gates={gates} />}
    </div>
  );
}
