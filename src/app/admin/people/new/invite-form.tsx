"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { AdminError } from "@/components/admin/admin-error";
import { Field, UnitSelect, type UnitOption } from "@/components/admin/person-fields";
import { SubmitButton } from "@/components/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLES, type PersonRole } from "@/lib/admin/person";

import { invitePerson, type InviteState } from "../actions";

/** "Invite another person" starts over with a fresh, empty form. */
export function InviteForm({ units }: { units: UnitOption[] }) {
  const [round, setRound] = useState(0);
  return <InviteRound key={round} units={units} onAnother={() => setRound((r) => r + 1)} />;
}

function InviteRound({ units, onAnother }: { units: UnitOption[]; onAnother: () => void }) {
  const t = useTranslations();
  const [state, formAction] = useActionState(invitePerson, {} satisfies InviteState);
  const v = state.values ?? {};
  const [role, setRole] = useState<PersonRole>(ROLES.find((r) => r === v.role) ?? "resident");

  if (state.sentTo) {
    return (
      <div className="space-y-4">
        <Alert>
          <AlertDescription role="status">
            {t("admin.invite.sent", { email: state.sentTo })}
          </AlertDescription>
        </Alert>
        <Button type="button" variant="outline" className="w-full" onClick={onAnother}>
          {t("admin.invite.another")}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/admin/people">{t("admin.person.back")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <AdminError error={state.error} />}

      <Field id="email" label={t("admin.invite.email")}>
        <Input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          defaultValue={v.email}
          maxLength={254}
          required
          autoComplete="off"
        />
      </Field>
      <Field id="fullName" label={t("admin.invite.fullName")}>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={v.fullName}
          maxLength={100}
          required
          autoComplete="off"
        />
      </Field>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("admin.invite.role")}</legend>
        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 has-checked:border-primary has-checked:bg-muted"
            >
              <input
                type="radio"
                name="role"
                value={r}
                defaultChecked={role === r}
                onChange={() => setRole(r)}
              />
              {t(`roles.${r}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {role === "resident" && (
        <UnitSelect units={units} defaultValue={v.unitId} label={t("admin.invite.unit")} />
      )}

      <Field id="phone" label={t("admin.invite.phone")}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          dir="ltr"
          defaultValue={v.phone}
          autoComplete="off"
        />
      </Field>

      <SubmitButton>{t("admin.invite.submit")}</SubmitButton>
    </form>
  );
}
