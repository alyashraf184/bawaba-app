"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { AdminError } from "@/components/admin/admin-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ItemState } from "@/lib/admin/named-items";

type Action = (prev: ItemState, formData: FormData) => Promise<ItemState>;

/**
 * One unit or gate: rename it in place, or switch it off and on. Switching
 * off (never deleting) keeps old passes and entries linked to it.
 */
export function NameRow({
  id,
  name,
  isActive,
  detail,
  rename,
  setActive,
}: {
  id: string;
  name: string;
  isActive: boolean;
  /** Optional extra line, e.g. "3 residents". */
  detail?: string;
  rename: Action;
  setActive: Action;
}) {
  const t = useTranslations("admin.row");
  const [renamed, renameAction, renaming] = useActionState(rename, {});
  const [toggled, toggleAction, toggling] = useActionState(setActive, {});
  const error = renamed.error ?? toggled.error;

  return (
    <li className="space-y-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <form action={renameAction} className="flex min-w-0 flex-1 items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <Input
            name="name"
            // After a failed rename, show what was typed (React resets the form).
            defaultValue={renamed.name ?? name}
            aria-label={t("name")}
            maxLength={50}
            required
            className="min-w-32 flex-1"
            autoComplete="off"
          />
          <Button type="submit" variant="outline" disabled={renaming}>
            {t("save")}
          </Button>
        </form>
        <form action={toggleAction}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="active" value={String(!isActive)} />
          <Button type="submit" variant={isActive ? "ghost" : "secondary"} disabled={toggling}>
            {isActive ? t("deactivate") : t("activate")}
          </Button>
        </form>
      </div>
      {(detail || !isActive || renamed.saved) && (
        <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
          {!isActive && <span className="font-medium text-destructive">{t("inactive")}</span>}
          {detail && <span>{detail}</span>}
          {renamed.saved && !renaming && <span role="status">{t("saved")}</span>}
        </p>
      )}
      {error && <AdminError error={error} />}
    </li>
  );
}
