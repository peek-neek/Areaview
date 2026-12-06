import { describe, expect, it } from "vitest";
import {
  CLOSING_EXAMPLE,
  CLOSING_PLACES,
  closingCopy,
  closingFaqs,
  placeClosing,
} from "./closing-places";

describe("closing cost place pages", () => {
  it("has a short title and a filled description for every place", () => {
    for (const p of CLOSING_PLACES) {
      const c = closingCopy(p);
      expect(c.metaTitle.length, p.slug).toBeLessThan(60);
      expect(c.metaDescription, p.slug).not.toMatch(/NaN|undefined/);
      expect(c.metaDescription.length, p.slug).toBeLessThan(260);
    }
  });

  it("matches the calculator: cash to close is the down payment plus closing costs", () => {
    for (const p of CLOSING_PLACES) {
      const r = placeClosing(p, CLOSING_EXAMPLE);
      expect(r.downPayment).toBe(CLOSING_EXAMPLE * 0.2);
      expect(r.cashToClose).toBeCloseTo(r.downPayment + r.closingCosts);
      expect(r.closingCosts).toBeGreaterThan(r.ltt.total);
    }
  });

  it("charges Toronto both land transfer taxes", () => {
    const on = CLOSING_PLACES.find((p) => p.slug === "ontario")!;
    const to = CLOSING_PLACES.find((p) => p.slug === "toronto")!;
    expect(placeClosing(to, CLOSING_EXAMPLE).ltt.total).toBeGreaterThan(
      placeClosing(on, CLOSING_EXAMPLE).ltt.total * 1.9,
    );
  });

  it("never leaves a gap in the FAQ answers", () => {
    for (const p of CLOSING_PLACES)
      for (const f of closingFaqs(p, "x"))
        expect(f.a, `${p.slug}: ${f.q}`).not.toMatch(/NaN|undefined|null/);
  });
});
