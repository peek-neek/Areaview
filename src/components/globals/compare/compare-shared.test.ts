import { describe, expect, it } from "vitest";
import { bestOf, sideAt } from "./compare-shared";

describe("bestOf", () => {
  it("picks the highest by default", () => {
    expect(bestOf([["a", 3], ["b", 5], ["c", 4]])).toBe("b");
  });

  it("picks the lowest when lower is better", () => {
    expect(bestOf([["a", 12], ["b", 9], ["c", 15]], { higher: false })).toBe(
      "b",
    );
  });

  it("ties when the runner-up is within the tolerance", () => {
    expect(bestOf([["a", 10], ["b", 11], ["c", 4]], { tolerance: 1 })).toBe(
      null,
    );
    expect(bestOf([["a", 10], ["b", 12], ["c", 4]], { tolerance: 1 })).toBe(
      "b",
    );
  });

  it("ties on an exact draw for first", () => {
    expect(bestOf([["a", 5], ["b", 5], ["c", 1]])).toBe(null);
  });

  it("leaves out missing values and needs two to compare", () => {
    expect(bestOf([["a", null], ["b", 2], ["c", 1]])).toBe("b");
    expect(bestOf([["a", null], ["b", 2], ["c", undefined]])).toBe(null);
  });

  it("keeps the two-home behaviour", () => {
    expect(bestOf([["a", 1], ["b", 2]])).toBe("b");
    expect(bestOf([["a", 1], ["b", null]])).toBe(null);
  });
});

describe("sideAt", () => {
  it("letters the columns in order", () => {
    expect([0, 1, 2, 3, 4].map(sideAt)).toEqual(["a", "b", "c", "d", "e"]);
  });
});
