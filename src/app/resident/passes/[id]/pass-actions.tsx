"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { PassError } from "@/components/passes/pass-error";
import { SharePanel } from "@/components/passes/share-panel";
import { Button } from "@/components/ui/button";

import { resharePass, revokePass, type PassActionState } from "../actions";

/** "Make a new link" and "Cancel pass" for a pass that can still be used. */
export function PassActions({ passId, maxDays }: { passId: string; maxDays: number }) {
  const t = useTranslations("passes.detail");
  const [reshared, reshareAction, resharing] = useActionState(
    resharePass,
    {} satisfies PassActionState,
  );
  const [revoked, revokeAction, revoking] = useActionState(
    revokePass,
    {} satisfies PassActionState,
  );
  const error = reshared.error ?? revoked.error;

  if (reshared.share) return <SharePanel share={reshared.share} />;

  return (
    <div className="space-y-4">
      {error && <PassError error={error} maxDays={maxDays} />}
      <form action={reshareAction} className="space-y-2">
        <input type="hidden" name="passId" value={passId} />
        <p className="text-sm text-muted-foreground">{t("reshareHint")}</p>
        <Button type="submit" variant="outline" className="w-full" disabled={resharing}>
          {t("reshare")}
        </Button>
      </form>
      <form
        action={revokeAction}
        onSubmit={(e) => {
          if (!window.confirm(t("revokeConfirm"))) e.preventDefault();
        }}
      >
        <input type="hidden" name="passId" value={passId} />
        <Button type="submit" variant="destructive" className="w-full" disabled={revoking}>
          {t("revoke")}
        </Button>
      </form>
    </div>
  );
}
