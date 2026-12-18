import type { MetadataRoute } from "next";

/** A private app: search engines have nothing to index. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
