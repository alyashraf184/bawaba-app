"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { AdminError } from "@/components/admin/admin-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ItemState } from "@/lib/admin/named-items";

import { addGate } from "./actions";

export function AddGateForm() {
  const t = useTranslations("admin.gates");
  const [state, formAction, pending] = useActionState(addGate, {} satisfies ItemState);

  return (
    <form action={formAction} className="space-y-2">
      <Label htmlFor="gateName">{t("addLabel")}</Label>
      <div className="flex gap-2">
        <Input
          id="gateName"
          name="name"
          maxLength={50}
          required
          autoComplete="off"
          defaultValue={state.error ? state.name : undefined}
        />
        <Button type="submit" disabled={pending} className="h-10">
          {t("add")}
        </Button>
      </div>
      {state.error && <AdminError error={state.error} />}
    </form>
  );
}
