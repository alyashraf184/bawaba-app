import { useTranslations } from "next-intl";
import { cn } from "cn";

import type { PersonStatus } from "@/lib/admin/people";

const STYLES: Record<PersonStatus, string> = {
  active: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  pending: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  disabled: "bg-destructive/10 text-destructive",
};

export function PersonStatusBadge({ status }: { status: PersonStatus }) {
  const t = useTranslations("admin.people.status");
  return (
    <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", STYLES[status])}>
      {t(status)}
    </span>
  );
}
