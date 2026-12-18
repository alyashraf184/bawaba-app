import { useTranslations } from "next-intl";
import { cn } from "cn";

import type { Database } from "@/types/database";

/** "Allowed" / "Denied" pill for one gate check. */
export function AccessResultBadge({
  result,
}: {
  result: Database["public"]["Enums"]["access_result"];
}) {
  const t = useTranslations("guard.recent");
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
        result === "granted"
          ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
          : "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
      )}
    >
      {t(result)}
    </span>
  );
}
