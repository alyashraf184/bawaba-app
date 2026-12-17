import type { Locale } from "@/i18n/config";
import type messages from "@/messages/en.json";

// Makes next-intl type-check message keys and locales at compile time.
// English is the reference shape; a test checks Arabic has the same keys.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
