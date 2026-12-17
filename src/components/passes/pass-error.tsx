import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@/components/ui/alert";
import type { PassError as PassErrorCode } from "@/lib/passes/errors";

export function PassError({ error, maxDays }: { error: PassErrorCode; maxDays?: number }) {
  const t = useTranslations();
  return (
    <Alert variant="destructive">
      <AlertDescription>
        {error === "unexpected"
          ? t("common.unexpectedError")
          : t(`passes.errors.${error}`, { max: maxDays ?? 30 })}
      </AlertDescription>
    </Alert>
  );
}
