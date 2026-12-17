import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";
import { SubmitButton } from "@/components/submit-button";

import { confirmEmailLink } from "./actions";
import { emailLinkSchema } from "./email-link";

/**
 * Landing page for invite and password-reset email links.
 *
 * SECURITY: opening the page does nothing by itself; the token is used only
 * when the person presses Continue (a POST). Email providers and chat apps
 * often open links automatically to scan or preview them, and that would
 * otherwise use up the one-time token before the person ever clicks.
 */
export default async function ConfirmEmailLinkPage({ searchParams }: PageProps<"/auth/confirm">) {
  const link = emailLinkSchema.safeParse(await searchParams);
  if (!link.success) redirect("/login?error=link");

  const t = await getTranslations("confirmLink");
  const isInvite = link.data.type === "invite";

  return (
    <AuthCard
      title={isInvite ? t("inviteTitle") : t("recoveryTitle")}
      description={isInvite ? t("inviteDescription") : t("recoveryDescription")}
    >
      <form action={confirmEmailLink}>
        <input type="hidden" name="token_hash" value={link.data.token_hash} />
        <input type="hidden" name="type" value={link.data.type} />
        <SubmitButton>{t("continue")}</SubmitButton>
      </form>
    </AuthCard>
  );
}
