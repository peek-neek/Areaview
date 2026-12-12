import { describe, expect, it } from "vitest";
import { newAreasFeature, planFeatures, reportsFeature, SELLER_TOOLS_FEATURE } from "./billing";
import { BASIC_LIMITS, isSellerTab, PLAN_LIMITS } from "./plan-limits";

describe("plans", () => {
  it("gives Basic two analyses and capped chat, the plans unlimited", () => {
    expect(BASIC_LIMITS).toMatchObject({ reports: 2, chat: 10, sellerTools: false });
    expect(PLAN_LIMITS.starter).toMatchObject({ reports: null, chat: null, sellerTools: false });
    expect(PLAN_LIMITS.pro).toMatchObject({ reports: null, chat: null, sellerTools: true });
  });

  it("keeps Marketing, Playbook, Video and Leads for Pro", () => {
    for (const tab of ["marketing", "playbook", "video", "leads"]) {
      expect(isSellerTab(tab)).toBe(true);
    }
    for (const tab of ["overview", "amenities", "commute", "calculators"]) {
      expect(isSellerTab(tab)).toBe(false);
    }
  });

  it("describes each plan's features", () => {
    expect(reportsFeature(2, true)).toBe("2 free analyses");
    expect(reportsFeature(null)).toBe("Unlimited property analyses");
    expect(planFeatures(PLAN_LIMITS.starter)).not.toContain(SELLER_TOOLS_FEATURE);
    expect(planFeatures(PLAN_LIMITS.pro)).toContain(SELLER_TOOLS_FEATURE);
  });

  it("caps new neighbourhoods on the plans, more on Pro", () => {
    expect(PLAN_LIMITS.starter.newAreasPer30Days).toBeLessThan(PLAN_LIMITS.pro.newAreasPer30Days);
    expect(BASIC_LIMITS.newAreasPer30Days).toBeNull();
    expect(planFeatures(PLAN_LIMITS.starter)).toContain(
      newAreasFeature(PLAN_LIMITS.starter.newAreasPer30Days),
    );
    expect(planFeatures(BASIC_LIMITS).some((f) => f.includes("neighbourhood"))).toBe(false);
  });
});
