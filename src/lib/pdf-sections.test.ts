import { describe, expect, it } from "vitest";
import { ALL_SHAREABLE_TABS } from "./report-share";
import { pdfSectionsForShare } from "./pdf-sections";

describe("pdfSectionsForShare", () => {
  it("always has the scores and property details", () => {
    expect([...pdfSectionsForShare(["amenities"])].sort()).toEqual(
      ["amenities", "details", "scores"],
    );
  });

  it("maps overview to the overview and story, calculators to finance", () => {
    const sections = pdfSectionsForShare(["overview", "calculators"]);
    expect(sections.has("overview")).toBe(true);
    expect(sections.has("story")).toBe(true);
    expect(sections.has("finance")).toBe(true);
  });

  it("never includes the agent's own tools", () => {
    const sections = pdfSectionsForShare(ALL_SHAREABLE_TABS);
    for (const id of ["marketing", "campaign", "playbook"] as const) {
      expect(sections.has(id)).toBe(false);
    }
  });
});
