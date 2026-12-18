import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Reads src/i18n/request.ts for per-request locale + messages.
const withNextIntl = createNextIntlPlugin();

/**
 * SECURITY: browser protections sent with every response.
 * - frame-ancestors / X-Frame-Options: no other site may embed our pages
 *   (stops "clickjacking", where a hidden frame tricks you into clicking).
 * - no-referrer: pass links carry a secret token in the URL; never leak it
 *   to other sites through the Referer header.
 * - nosniff: the browser must trust our declared file types.
 * - Permissions-Policy: only the camera (for the guard's QR scanner) is
 *   allowed, and only for this site.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
