"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { AdminError } from "@/components/admin/admin-error";
import { UnitInput } from "@/components/admin/person-fields";
import { Field } from "@/components/field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { resendInvite, setPersonStatus, updatePerson, type PersonState } from "../actions";

type Person = {
  id: string;
  fullName: string;
  phone: string | null;
  unitLabel: string | null;
  isResident: boolean;
};

export function EditPersonForm({ person, units }: { person: Person; units: string[] }) {
  const t = useTranslations("admin");
  const [state, formAction, pending] = useActionState(updatePerson, {} satisfies PersonState);
  // After an error, show what was typed; otherwise the saved details.
  const v = state.values;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={person.id} />
      {state.error && <AdminError error={state.error} />}
      <Field id="fullName" label={t("invite.fullName")}>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={v?.fullName ?? person.fullName}
          maxLength={100}
          required
          autoComplete="off"
        />
      </Field>
      {person.isResident && (
        <UnitInput
          units={units}
          defaultValue={v?.unit ?? person.unitLabel}
          label={t("invite.unit")}
        />
      )}
      <Field id="phone" label={t("invite.phone")}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          dir="ltr"
          defaultValue={v?.phone ?? person.phone ?? ""}
          autoComplete="off"
        />
      </Field>
      {state.saved && !pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("person.saved")}
        </p>
      )}
      <SubmitButton>{t("person.save")}</SubmitButton>
    </form>
  );
}

/** Disable or enable the account. Disabling asks first. */
export function StatusForm({ personId, disabled }: { personId: string; disabled: boolean }) {
  const t = useTranslations("admin.person");
  const [state, formAction, pending] = useActionState(setPersonStatus, {} satisfies PersonState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!disabled && !window.confirm(t("disableConfirm"))) e.preventDefault();
      }}
      className="space-y-2"
    >
      <input type="hidden" name="id" value={personId} />
      <input type="hidden" name="status" value={disabled ? "active" : "disabled"} />
      {state.error && <AdminError error={state.error} />}
      <Button
        type="submit"
        variant={disabled ? "secondary" : "destructive"}
        className="w-full"
        disabled={pending}
      >
        {disabled ? t("enable") : t("disable")}
      </Button>
    </form>
  );
}

export function ResendInviteForm({ personId }: { personId: string }) {
  const t = useTranslations("admin.person");
  const [state, formAction, pending] = useActionState(resendInvite, {} satisfies PersonState);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={personId} />
      {state.error && <AdminError error={state.error} />}
      {state.saved && !pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("resent")}
        </p>
      )}
      <Button type="submit" variant="outline" className="w-full" disabled={pending}>
        {t("resend")}
      </Button>
    </form>
  );
}
