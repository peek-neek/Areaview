import { describe, expect, it } from "vitest";
import {
  ALBERTA_AUTHORITY,
  albertaFlood,
  BC_AUTHORITY,
  bcFlood,
  tidyBcName,
} from "./flood-provincial";

const bow = { RiverName: "Bow River", StudyName: "Bow and Elbow River Flood Study" };

describe("albertaFlood", () => {
  it("reports the most severe zone at the point", () => {
    const r = albertaFlood(
      [
        { ...bow, Multi_Zone: "Flood Fringe" },
        { ...bow, Multi_Zone: "Floodway" },
      ],
      [],
      [],
    );
    expect(r.status).toBe("inside");
    expect(r.authority).toBe(ALBERTA_AUTHORITY);
    expect(r.note).toMatch(/^In the floodway of the Bow River/);
    expect(r.criteria).toEqual(["Flood fringe", "Floodway"]);
  });

  it("treats the 1:500 flood extent as near, not inside", () => {
    const r = albertaFlood([{ ...bow, Multi_Zone: "1:500 Flood" }], [], []);
    expect(r.status).toBe("nearby");
    expect(r.note).toContain("inside the 1:500 flood extent");
  });

  it("falls back to Two_Zone when Multi_Zone is empty", () => {
    const r = albertaFlood([{ ...bow, Multi_Zone: null, Two_Zone: "Flood Fringe" }], [], []);
    expect(r.status).toBe("inside");
    expect(r.note).toMatch(/flood fringe/);
  });

  it("is nearby within 100 m, clear on a studied stretch, unknown elsewhere", () => {
    expect(albertaFlood([], [{ ...bow, Multi_Zone: "Floodway" }], []).status).toBe("nearby");
    const clear = albertaFlood([], [], [{ ...bow, Multi_Zone: "Floodway" }]);
    expect(clear.status).toBe("clear");
    expect(clear.note).toContain("Bow and Elbow River Flood Study");
    const unknown = albertaFlood([], [], []);
    expect(unknown).toMatchObject({ status: "unknown", authority: null });
  });
});

describe("bcFlood", () => {
  const squamish = { FEATURE_NAME: "Floodplain", FLOODPLAIN_NAME: "Squamish River" };
  const nothing = { FEATURE_NAME: "Nothing", FLOODPLAIN_NAME: " " };

  it("is inside a designated floodplain", () => {
    const r = bcFlood([squamish], [], []);
    expect(r).toMatchObject({ status: "inside", authority: BC_AUTHORITY, criteria: ["Floodplain"] });
    expect(r.note).toMatch(/^In the designated floodplain of the Squamish River/);
  });

  it("names alluvial fans", () => {
    const r = bcFlood(
      [{ FEATURE_NAME: "Alluvial Fan", FLOODPLAIN_NAME: "Crawford Creek - Alluvial Fan" }],
      [],
      [],
    );
    expect(r.criteria).toEqual(["Alluvial fan"]);
    expect(r.note).toMatch(/alluvial fan of the Crawford Creek,/);
  });

  it("treats mapped non-floodplain land as clear, unless a floodplain is within 100 m", () => {
    expect(bcFlood([nothing], [], []).status).toBe("clear");
    expect(bcFlood([nothing], [squamish], []).status).toBe("nearby");
  });

  it("is unknown away from every studied river", () => {
    expect(bcFlood([], [], [])).toMatchObject({ status: "unknown", authority: null });
    expect(bcFlood([], [], [squamish]).status).toBe("clear");
  });
});

describe("tidyBcName", () => {
  it.each([
    ["Fraser/Nechako R. at Pr.George", "Fraser and Nechako River at Prince George"],
    ["Shuswap R,Bessette & Duteau Cr", "Shuswap River, Bessette & Duteau Creek"],
    ["Alta Cr-Alta Lk-Green Lk", "Alta Creek-Alta Lake-Green Lake"],
    ["Salmo River(including Erie Cr)", "Salmo River (including Erie Creek)"],
    ["Squamish River", "Squamish River"],
  ])("%s", (raw, tidy) => expect(tidyBcName(raw)).toBe(tidy));
});
