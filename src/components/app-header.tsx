import { useTranslations } from "next-intl";

import { LanguageSwitcher } from "@/components/language-switcher";
import { SignOutButton } from "@/components/sign-out-button";
import { TypedText } from "@/components/typed-text";
import type { Profile } from "@/lib/auth/session";

/** Top bar of the resident, guard and admin areas. */
export function AppHeader({ profile }: { profile: Profile }) {
  const t = useTranslations();

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 p-4">
        <div>
          <p className="font-bold">{t("app.name")}</p>
          <p className="text-sm text-muted-foreground">
            <TypedText>{profile.fullName}</TypedText> · {t(`roles.${profile.role}`)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
