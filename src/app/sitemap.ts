import type { MetadataRoute } from "next";
import { site } from "@/components/globals/homepage/content";
import { navPages } from "@/components/globals/homepage/nav";
import { GUIDES, guidePath } from "@/components/globals/guides/guides";
import { CLOSING_PLACES, closingPlacePath } from "@/components/globals/landing/closing-places";
import { AFFORDABILITY_CITIES, affordabilityCityPath } from "@/components/globals/landing/affordability-cities";
import { COMMISSION_PLACES, commissionPlacePath } from "@/components/globals/landing/commission-places";
import { LTT_PLACES, lttPlacePath } from "@/components/globals/landing/ltt-places";
import { PROPERTY_TAX_CITIES, propertyTaxCityPath } from "@/components/globals/landing/property-tax-cities";
import { RENT_CITIES, rentCityPath } from "@/components/globals/landing/rent-cities";
import { MARKET_AREAS } from "@/lib/housing-market";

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
      // The rates page follows the Bank of Canada's daily numbers.
      changeFrequency: path === "/mortgage-rates" ? ("daily" as const) : ("monthly" as const),
      priority: path.startsWith("/tools/") ? 0.7 : 0.8,
    })),
    ...GUIDES.map((g) => ({
      url: `${site.url}${guidePath(g)}`,
      lastModified: g.updated,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    // Long-tail calculator pages for one province or city.
    ...[
      ...LTT_PLACES.map(lttPlacePath),
      ...CLOSING_PLACES.map(closingPlacePath),
      ...COMMISSION_PLACES.map(commissionPlacePath),
      ...AFFORDABILITY_CITIES.map(affordabilityCityPath),
      ...PROPERTY_TAX_CITIES.map(propertyTaxCityPath),
      ...RENT_CITIES.map(rentCityPath),
      ...MARKET_AREAS.map((a) => `/new-home-prices/${a.slug}`),
    ].map((path) => ({
      url: `${site.url}${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${site.url}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
