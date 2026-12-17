"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

import { startShift, type ShiftState } from "./actions";

/** One big button per gate: a single tap starts the shift there. */
export function StartShift({ gates }: { gates: { id: string; name: string }[] }) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(startShift, {} satisfies ShiftState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {state.error === "unexpected"
              ? t("common.unexpectedError")
              : t(`guard.errors.${state.error}`)}
          </AlertDescription>
        </Alert>
      )}
      {gates.length === 0 && (
        <p className="text-muted-foreground">{t("guard.startShift.noGates")}</p>
      )}
      <div className="grid gap-3">
        {gates.map((gate) => (
          <Button
            key={gate.id}
            type="submit"
            name="gateId"
            value={gate.id}
            size="lg"
            className="h-14 text-lg"
            disabled={pending}
          >
            {gate.name}
          </Button>
        ))}
      </div>
    </form>
  );
}
