import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";

/** Sign-out is a form POST, so a link preview or prefetch can never sign you out. */
export function SignOutButton() {
  const t = useTranslations("common");
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost">
        {t("signOut")}
      </Button>
    </form>
  );
}
