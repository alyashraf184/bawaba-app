import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Reads src/i18n/request.ts for per-request locale + messages.
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: almost every page here is per-user
  // (auth cookies, locale cookie), so the static-shell model adds Suspense
  // boundaries and complexity for little gain. Revisit when Next.js makes it
  // mandatory.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
