import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { APP_TIME_ZONE } from "@/config/app";

import { LOCALE_COOKIE, resolveLocale } from "./config";

// next-intl calls this once per request (wired up via the plugin in next.config.ts).
export default getRequestConfig(async () => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const locale = resolveLocale(
    cookieStore.get(LOCALE_COOKIE)?.value,
    headerStore.get("accept-language"),
  );

  return {
    locale,
    timeZone: APP_TIME_ZONE,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
