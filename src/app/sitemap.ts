import type { MetadataRoute } from "next";
import { site } from "@/components/globals/homepage/content";
import { navPages } from "@/components/globals/homepage/nav";
import { CLOSING_PLACES, closingPlacePath } from "@/components/globals/landing/closing-places";
import { LTT_PLACES, lttPlacePath } from "@/components/globals/landing/ltt-places";

/** Public, indexable pages only (everything else is noindex or signed in). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...navPages().map((path) => ({
      url: `${site.url}${path}`,
      changeFrequency: "monthly" as const,
      priority: path.startsWith("/tools/") ? 0.7 : 0.8,
    })),
    ...LTT_PLACES.map((p) => ({
      url: `${site.url}${lttPlacePath(p)}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...CLOSING_PLACES.map((p) => ({
      url: `${site.url}${closingPlacePath(p)}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${site.url}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
