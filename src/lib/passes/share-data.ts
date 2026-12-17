import "server-only";

import { getFormatter, getTranslations } from "next-intl/server";

import { publicEnv } from "@/lib/env";

import { qrDataUrl } from "./qr";
import { passUrl, whatsAppUrl } from "./share";
import { displayEnd } from "./time";

/** Everything the "pass ready" panel needs. Holds the raw token: never store it. */
export type ShareData = {
  url: string;
  code: string;
  qr: string;
  whatsApp: string;
};

export async function buildShareData(input: {
  token: string;
  code: string;
  visitorName: string;
  visitorPhone: string | null;
  compoundName: string;
  timeZone: string;
  validFrom: string;
  validUntil: string;
}): Promise<ShareData> {
  const [t, format] = await Promise.all([getTranslations("passes.share"), getFormatter()]);
  const url = passUrl(input.token, publicEnv.NEXT_PUBLIC_APP_URL);
  const when = (date: string | Date) =>
    format.dateTime(new Date(date), { dateStyle: "medium", timeStyle: "short" });

  const message = t("message", {
    visitor: input.visitorName,
    compound: input.compoundName,
    url,
    code: input.code,
    from: when(input.validFrom),
    until: when(displayEnd(input.validUntil, input.timeZone)),
  });

  return {
    url,
    code: input.code,
    qr: await qrDataUrl(input.token),
    whatsApp: whatsAppUrl(message, input.visitorPhone),
  };
}
