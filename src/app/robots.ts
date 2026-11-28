import type { MetadataRoute } from "next";
import { site } from "@/components/globals/homepage/content";

/**
 * Keep crawlers out of the signed-in app and the API. Share links and the
 * auth pages stay crawlable so bots can read their noindex tag (a Disallow
 * would hide it, and the bare URL could still be listed).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/billing/",
        "/dashboard",
        "/reports/",
        "/compare/",
        "/calculators",
      ],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
