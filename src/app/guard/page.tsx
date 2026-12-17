import { getTranslations } from "next-intl/server";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { getGuardScreen } from "@/lib/guard/queries";

import { GateConsole } from "./gate-console";
import { ShiftBar } from "./shift-bar";
import { StartShift } from "./start-shift";

export default async function GuardHome() {
  const profile = await requireRole("guard");
  const [{ shift, gates, recentScans }, t] = await Promise.all([
    getGuardScreen(profile.id),
    getTranslations("guard.startShift"),
  ]);

  if (!shift) {
    return (
      <main className="mx-auto max-w-lg p-4">
        <Card>
          <CardHeader>
            <CardTitle>
              <h1>{t("title")}</h1>
            </CardTitle>
            <CardDescription>{t("description")}</CardDescription>
          </CardHeader>
          <CardContent>
            <StartShift gates={gates} />
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 p-4">
      <ShiftBar
        key={`bar-${shift.startedAt}`}
        gateName={shift.gateName}
        startedAt={shift.startedAt}
        gates={gates}
      />
      {/* key: a new shift (e.g. another gate) starts with a clean screen */}
      <GateConsole
        key={`console-${shift.startedAt}`}
        initialScans={recentScans.map((s) => ({
          id: s.id,
          scannedAt: s.scanned_at,
          method: s.method,
          result: s.result,
          denyReason: s.deny_reason,
        }))}
      />
    </main>
  );
}
