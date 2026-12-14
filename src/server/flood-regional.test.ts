import { describe, expect, it } from "vitest";
import {
  MANITOBA,
  NEW_BRUNSWICK,
  NEWFOUNDLAND,
  NOVA_SCOTIA,
  PEI,
  YUKON,
  halifaxNote,
  REGIONAL_FLOOD,
  SASKATCHEWAN,
  halifaxOverlay,
  halifaxStudy,
  newBrunswickZone,
  newfoundlandZone,
  regionalFlood,
  saskatchewanZone,
} from "./flood-regional";

const classify = (source: typeof MANITOBA, layer: number, attrs: Record<string, unknown>) => {
  const hit = source.layers[layer].classify(attrs);
  if (!hit) throw new Error("no hit");
  return hit;
};

describe("regionalFlood", () => {
  it("is inside with every label, most severe first", () => {
    const dfa = classify(MANITOBA, 0, { Designated_Flood_Area_Zone: "Red River Valley" });
    const flooded = classify(MANITOBA, 1, {});
    const r = regionalFlood(MANITOBA, { inside: [flooded, dfa] });
    expect(r).toMatchObject({
      status: "inside",
      authority: MANITOBA.authority,
      criteria: ["Red River Valley Designated Flood Area", "Flooded in 1997"],
    });
    expect(r.note).toContain("provincial permit");
    expect(r.note).toContain("1997 Red River flood");
  });

  it("is nearby within 100 m, clear on a studied stretch, unknown elsewhere", () => {
    const hit = saskatchewanZone("1:500 Year", "Regina");
    if (!hit) throw new Error("no hit");
    expect(regionalFlood(SASKATCHEWAN, { near: [hit] })).toMatchObject({ status: "nearby" });
    expect(regionalFlood(SASKATCHEWAN, { studied: [hit] })).toMatchObject({
      status: "clear",
      note: "Outside the mapped flood hazard areas (Regina).",
    });
    expect(regionalFlood(SASKATCHEWAN, {})).toMatchObject({ status: "unknown", authority: null });
  });

  it("is clear away from PEI's coastal floodplains, since they cover the whole coast", () => {
    const r = regionalFlood(PEI, { covered: true });
    expect(r).toMatchObject({ status: "clear", authority: PEI.authority });
    expect(r.note).toContain("not rivers");
  });

  it("routes each province to its source", () => {
    expect(Object.keys(REGIONAL_FLOOD).sort()).toEqual(["MB", "NB", "NL", "NS", "PE", "SK", "YT"]);
  });
});

describe("Saskatchewan zones", () => {
  it("ranks floodway above fringe, 1:500, dikes and 1978", () => {
    const ranks = ["Floodway", "Flood Fringe", "1 - 500 Year", "Flood Protected Area", "Historic 1978 Flood"].map(
      (t) => saskatchewanZone(t, null)?.rank,
    );
    expect(ranks).toEqual([0, 1, 2, 3, 4]);
    expect(saskatchewanZone("Something else", null)).toBeNull();
  });

  it("names the river in the note", () => {
    const hit = saskatchewanZone("Flood Protected Area", "Qu'Appelle River");
    if (!hit) throw new Error("no hit");
    expect(regionalFlood(SASKATCHEWAN, { inside: [hit] }).note).toContain(
      "In an area protected by dikes (Qu'Appelle River).",
    );
  });
});

describe("New Brunswick zones", () => {
  it("reads the flood lines and ice-jam zones", () => {
    expect(newBrunswickZone("1:20 year flood line")?.label).toBe("1:20 flood area");
    expect(newBrunswickZone("1:100 year flood line")?.label).toBe("1:100 flood area");
    expect(newBrunswickZone("1987 ice-jam flood zone")?.label).toBe("Ice-jam flood area");
    expect(newBrunswickZone("flood envelope")?.label).toBe("Ice-jam flood area");
    expect(newBrunswickZone("")).toBeNull();
  });

  it("lists the flood years once", () => {
    const zone = newBrunswickZone("1:20 year flood line");
    if (!zone) throw new Error("no hit");
    const hits = [zone, classify(NEW_BRUNSWICK, 1, {}), classify(NEW_BRUNSWICK, 2, {}), classify(NEW_BRUNSWICK, 3, {})];
    const r = regionalFlood(NEW_BRUNSWICK, { inside: hits });
    expect(r.criteria).toEqual(["1:20 flood area", "Flooded in 2008", "Flooded in 2018"]);
    expect(r.note).toContain("This land flooded in 2008 and 2018.");
  });
});

describe("Halifax zones", () => {
  it("reads the by-law overlays and the 2100 studies", () => {
    expect(halifaxOverlay("FWO")).toMatchObject({ label: "Floodway overlay zone", rank: 0 });
    expect(halifaxOverlay("FFO")?.rank).toBe(2);
    expect(halifaxOverlay("MFP")?.rank).toBe(4);
    expect(halifaxOverlay("X")).toBeNull();
    expect(halifaxStudy("1 in 20 Year", "Shubenacadie Lakes")).toMatchObject({ rank: 1, place: "Shubenacadie Lakes" });
    expect(halifaxStudy("1 in 100 year", null)?.rank).toBe(3);
  });

  it("names the study when the address is only in a study's extent", () => {
    const hit = halifaxStudy("1 in 100 year", "Sackville River");
    if (!hit) throw new Error("no hit");
    expect(regionalFlood(NOVA_SCOTIA, { inside: [hit] }).note).toContain(
      "Inside the 1:100 flood extent projected for 2100 in the Sackville River floodplain study.",
    );
  });
});

describe("Newfoundland and Labrador zones", () => {
  it("tells today's floodway and fringe from the climate-change zones", () => {
    expect(newfoundlandZone("20 Year", "Current condition", null)).toMatchObject({ label: "Floodway (1:20 flood)", rank: 0 });
    expect(newfoundlandZone("100 Year", "Current condition", null)?.rank).toBe(1);
    expect(newfoundlandZone("20 Year", "Climate change", null)?.label).toBe("1:20 flood with climate change");
    expect(newfoundlandZone("100 Year", "Climate change", null)?.rank).toBe(3);
    expect(newfoundlandZone("", "", null)).toBeNull();
  });

  it("says new buildings generally aren't allowed in the floodway", () => {
    const hit = newfoundlandZone("20 Year", "Current condition", "Blanche Brook");
    if (!hit) throw new Error("no hit");
    expect(regionalFlood(NEWFOUNDLAND, { inside: [hit] }).note).toContain("In the floodway (Blanche Brook)");
  });
});

describe("Halifax-wide extents and coverage", () => {
  it("describes the 2100 coastal and river/rainfall extents", () => {
    expect(halifaxNote({ label: "Coastal 1:100 flood (2100 projection)", rank: 3 })).toBe(
      "Inside the area Halifax expects a 1:100 coastal flood to reach by 2100.",
    );
    expect(halifaxNote({ label: "River and rainfall 1:20 flood (2100 projection)", rank: 1 })).toBe(
      "Inside the area Halifax expects a 1:20 river or rainfall flood to reach by 2100.",
    );
  });

  it("is clear anywhere in Halifax away from the extents, unknown outside it", () => {
    expect(regionalFlood(NOVA_SCOTIA, { covered: true })).toMatchObject({ status: "clear", authority: NOVA_SCOTIA.authority });
    expect(regionalFlood(NOVA_SCOTIA, {})).toMatchObject({ status: "unknown", authority: null });
  });
});

describe("Yukon", () => {
  it("ignores unmapped Dawson polygons", () => {
    expect(YUKON.layers[0].classify({ Mapped: "No" })).toBeNull();
    expect(YUKON.layers[0].classify({ Mapped: "Yes" })).toMatchObject({ label: "1:20 flood (draft)" });
  });

  it("points to the PDF map sheet where that's all there is", () => {
    const describe = YUKON.mapSheets?.layers[3].describe;
    const sheet = describe?.({ MapName: "SHEET 10 OF 27", Community: "Tagish Lake" }) ?? null;
    expect(sheet).toBe("Tagish Lake, sheet 10 of 27");
    const r = regionalFlood(YUKON, { sheet });
    expect(r).toMatchObject({ status: "unknown", authority: YUKON.authority });
    expect(r.note).toContain("(Tagish Lake, sheet 10 of 27)");
    expect(regionalFlood(YUKON, {})).toMatchObject({ status: "unknown", authority: null });
  });
});
