import { useTranslations } from "next-intl";

import { Alert, AlertDescription } from "@/components/ui/alert";
import type { AdminError as AdminErrorCode } from "@/lib/admin/errors";

export function AdminError({ error }: { error: AdminErrorCode }) {
  const t = useTranslations();
  return (
    <Alert variant="destructive">
      <AlertDescription>
        {error === "unexpected" ? t("common.unexpectedError") : t(`admin.errors.${error}`)}
      </AlertDescription>
    </Alert>
  );
}
