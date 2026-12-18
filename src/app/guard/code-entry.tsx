"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cleanCodeInput } from "@/lib/guard/scan-input";

/** 6-digit code box. Checks by itself as soon as the sixth digit is typed. */
export function CodeEntry({
  onCode,
  disabled,
}: {
  onCode: (code: string) => void;
  disabled: boolean;
}) {
  const t = useTranslations("guard.code");
  const [code, setCode] = useState("");

  function submit(value: string) {
    if (value.length !== 6 || disabled) return;
    onCode(value);
    setCode("");
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit(code);
      }}
    >
      <Label htmlFor="gate-code">{t("label")}</Label>
      <div className="flex gap-2">
        <Input
          id="gate-code"
          value={code}
          onChange={(e) => {
            const next = cleanCodeInput(e.target.value);
            setCode(next);
            submit(next);
          }}
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="go"
          dir="ltr"
          className="h-14 text-center font-mono text-2xl tracking-[0.4em]"
          placeholder="••••••"
        />
        <Button type="submit" size="lg" className="h-14" disabled={disabled || code.length !== 6}>
          {t("check")}
        </Button>
      </div>
    </form>
  );
}
