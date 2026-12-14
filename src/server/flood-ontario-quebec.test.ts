import { describe, expect, it } from "vitest";
import { ONTARIO_AUTHORITIES, ontarioFlood, parseCriteria } from "./flood-ontario";
import { QUEBEC_AUTHORITY, quebecFlood } from "./flood-quebec";

const TRCA = "Toronto and Region Conservation Authority";
const SVCA = "Saugeen Conservation";
const NPCA = "Niagara Peninsula Conservation Authority";

describe("parseCriteria", () => {
  it("reads TRCA's layer list", () => {
    expect(parseCriteria("Total Criteria Layers: 2\nCrest of Slope\nFlood Hazard Engineered")).toEqual([
      "Valley slope",
      "Flood hazard",
    ]);
  });

  it("translates Quinte's codes and drops the unexplained ones", () => {
    expect(parseCriteria("EH–LO; FP–IL; WB–IL; Karst; WL; OTH")).toEqual([
      "Shoreline erosion hazard",
      "Flood hazard",
      "Karst",
      "Wetland",
    ]);
  });
});

describe("ontarioFlood", () => {
  const trca = ONTARIO_AUTHORITIES[TRCA];

  it("is inside, with the hazards, where the regulated area covers the point", () => {
    const r = ontarioFlood(TRCA, trca, [{ criteria_layers_contribution: "Flood Hazard" }], []);
    expect(r).toMatchObject({ status: "inside", authority: TRCA, criteria: ["Flood hazard"] });
    expect(r.note).toContain("TRCA permit");
  });

  it("is nearby within 100 m and clear otherwise", () => {
    expect(ontarioFlood(TRCA, trca, [], [{}]).status).toBe("nearby");
    expect(ontarioFlood(TRCA, trca, [], [])).toMatchObject({ status: "clear", criteria: [] });
  });

  it("treats a screening area as nearby, not regulated", () => {
    const svca = ONTARIO_AUTHORITIES[SVCA];
    const screening = ontarioFlood(SVCA, svca, [{ DESCRIPTIO: "Approximate Screening Area" }], []);
    expect(screening.status).toBe("nearby");
    expect(screening.note).toContain("screening area");
    expect(ontarioFlood(SVCA, svca, [{ DESCRIPTIO: "Approximate Regulated Area" }], []).status).toBe(
      "inside",
    );
  });

  it("says when an authority's map is approximate", () => {
    expect(ontarioFlood(NPCA, ONTARIO_AUTHORITIES[NPCA], [], []).note).toContain("approximate");
    expect(ontarioFlood(TRCA, trca, [], []).note).not.toContain("approximate");
  });
});

describe("quebecFlood", () => {
  const matane = { Nm_rapport: "Rivière Matane, Municipalité de Saint-René-de-Matane" };

  it("reports the most severe zone and names the study", () => {
    const r = quebecFlood({
      inside: [
        { ...matane, Description: "Zone de faible courant" },
        { ...matane, Description: "Zone de grand courant" },
      ],
    });
    expect(r).toMatchObject({ status: "inside", authority: QUEBEC_AUTHORITY });
    expect(r.criteria).toEqual(["High-flow zone (1:20 flood)", "Low-flow zone (1:100 flood)"]);
    expect(r.note).toMatch(/^In the high-flow flood zone \(Rivière Matane\)/);
  });

  it("counts land that flooded in 2017 or 2019 as inside", () => {
    const r = quebecFlood({ flooded: true });
    expect(r.status).toBe("inside");
    expect(r.criteria).toEqual(["Flooded in 2017 or 2019"]);
    expect(r.note).toContain("flooded in the spring 2017 or 2019 floods");
  });

  it("is nearby, clear near a study, and unknown elsewhere, naming a paper map", () => {
    expect(quebecFlood({ floodedNear: true }).status).toBe("nearby");
    expect(quebecFlood({ studied: [{ ...matane, Description: "Zone de grand courant" }] }).status).toBe(
      "clear",
    );
    const sheet = quebecFlood({ sheets: [{ Nom_Carte: "Oka Lac des Deux Montagnes" }] });
    expect(sheet).toMatchObject({ status: "unknown", authority: QUEBEC_AUTHORITY });
    expect(sheet.note).toContain("Oka Lac des Deux Montagnes");
    expect(quebecFlood({})).toMatchObject({ status: "unknown", authority: null });
  });
});
