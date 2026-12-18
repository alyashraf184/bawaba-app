import { useTranslations } from "next-intl";
import { cn } from "cn";

import type { DisplayStatus } from "@/lib/passes/status";

const STYLES: Record<DisplayStatus, string> = {
  active: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  upcoming: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  used: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
  revoked: "bg-destructive/10 text-destructive",
};

export function PassStatusBadge({ status }: { status: DisplayStatus }) {
  const t = useTranslations("passes.status");
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", STYLES[status])}>
      {t(status)}
    </span>
  );
}
