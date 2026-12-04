import { describe, expect, it } from "vitest";
import { ALL_SHAREABLE_TABS } from "@/lib/report-share";
import { AGENT_TABS, BUYER_TABS, REPORT_TABS } from "./report-tabs";

const ids = (tabs: readonly { id: string }[]) => tabs.map((t) => t.id);
const every = [...ids(REPORT_TABS)].sort();

describe("report tab orders", () => {
  it("each order lists every tab exactly once", () => {
    expect([...ids(AGENT_TABS)].sort()).toEqual(every);
    expect([...ids(BUYER_TABS)].sort()).toEqual(every);
  });

  it("agents: summary, their tools, the evidence, numbers, then leads", () => {
    expect(ids(AGENT_TABS)).toEqual([
      "overview",
      "marketing",
      "playbook",
      "video",
      "amenities",
      "neighbourhood",
      "schools",
      "commute",
      "safety",
      "upside",
      "calculators",
      "leads",
    ]);
  });

  it("buyers: the shareable tabs come first, in the share order", () => {
    expect(ids(BUYER_TABS).slice(0, ALL_SHAREABLE_TABS.length)).toEqual(ALL_SHAREABLE_TABS);
    expect(ids(BUYER_TABS)[0]).toBe("overview");
    expect(ids(BUYER_TABS)[ALL_SHAREABLE_TABS.length - 1]).toBe("calculators");
  });
});
