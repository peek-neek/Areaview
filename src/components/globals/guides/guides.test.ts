import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDES, knownPlacePaths } from "./guides";

const site = join(__dirname, "../../../app/(site)");
const known = new Set(knownPlacePaths());

/** A static page under (site), or a known place page, or a guide. */
function exists(href: string) {
  const path = href.split("#")[0];
  if (path === "/" || path === "") return true;
  if (known.has(path)) return true;
  if (path.startsWith("/guides/")) return GUIDES.some((g) => `/guides/${g.slug}` === path);
  return existsSync(join(site, path, "page.tsx"));
}

describe("guides", () => {
  it("have unique slugs, short titles and no gaps", () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(GUIDES.length);
    for (const g of GUIDES) {
      expect(g.metaTitle.length, g.slug).toBeLessThan(60);
      const text = [g.metaDescription, g.lede, ...g.sections.map((s) => s.body), ...g.faqs.map((f) => f.a)];
      for (const t of text) expect(t, g.slug).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("only link to pages that exist", () => {
    for (const g of GUIDES) {
      const hrefs = [
        ...g.sections.flatMap((s) => [...s.body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1])),
        ...g.related.map((r) => r.href),
      ];
      for (const h of hrefs) expect(exists(h), `${g.slug} → ${h}`).toBe(true);
    }
  });
});
