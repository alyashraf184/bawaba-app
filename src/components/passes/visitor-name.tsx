import { useTranslations } from "next-intl";

import { TypedText } from "@/components/typed-text";

/** A pass's visitor, or "Name removed" once the nightly retention job cleaned it. */
export function VisitorName({ name }: { name: string | null }) {
  const t = useTranslations("common");
  return name ? (
    <TypedText>{name}</TypedText>
  ) : (
    <span className="text-muted-foreground">{t("visitorNameRemoved")}</span>
  );
}
