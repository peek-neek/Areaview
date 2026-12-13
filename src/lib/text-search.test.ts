import { describe, expect, it } from "vitest";
import { matchesQuery, rankMatches } from "./text-search";

describe("matchesQuery", () => {
  it("matches every word, in any order, ignoring case and accents", () => {
    expect(matchesQuery("Montréal welcome tax", "MONTREAL tax")).toBe(true);
    expect(matchesQuery("Mortgage penalty calculator", "penalty mortgage")).toBe(true);
    expect(matchesQuery("Mortgage penalty calculator", "penalty rent")).toBe(false);
  });
  it("matches everything when the query is blank", () => {
    expect(matchesQuery("Anything", "   ")).toBe(true);
  });
});

describe("rankMatches", () => {
  const items = [
    { name: "Affordability", about: "how much down payment and income you need" },
    { name: "Down payment", about: "the minimum and how long to save" },
    { name: "Rental", about: "cash flow" },
  ];
  it("puts a match in the name first and drops non-matches", () => {
    expect(rankMatches(items, (i) => [i.name, i.about], "down payment").map((i) => i.name)).toEqual([
      "Down payment",
      "Affordability",
    ]);
  });
});
