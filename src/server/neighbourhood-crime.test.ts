import { describe, expect, it } from "vitest";
import { safetySchema } from "../lib/report-sections";
import {
  type CityCrime,
  crimeFor,
  inRings,
  MIN_POPULATION,
  type NeighbourhoodCrimeData,
  neighbourhoodAt,
  neighbourhoodCrimeAt,
} from "./neighbourhood-crime";

/** A 1×1 square ring with its south-west corner at (x, y). */
const square = (x: number, y: number) => [x, y, x + 1, y, x + 1, y + 1, x, y + 1, x, y];

const city: CityCrime = {
  city: "Testville",
  province: "MB",
  source: "Testville Police Service",
  populationSource: "test",
  years: [2018, 2019, 2020, 2021, 2022, 2023, 2024],
  categories: [
    { id: "breakEnter", label: "Break and enter" },
    { id: "assault", label: "Assault" },
  ],
  bbox: [0, 0, 3, 1],
  neighbourhoods: [
    {
      name: "West",
      population: 10_000,
      rings: [square(0, 0)],
      counts: {
        breakEnter: [9, 9, 1, 2, null, 4, 10],
        assault: [0, 0, 0, 0, null, 0, 5],
      },
    },
    {
      name: "Middle",
      population: 20_000,
      rings: [square(1, 0)],
      counts: {
        breakEnter: [0, 0, 0, 0, null, 0, 20],
        assault: [0, 0, 0, 0, null, 0, 60],
      },
    },
    {
      // Too few residents for a rate: counts only, left out of the city.
      name: "Industrial",
      population: MIN_POPULATION - 1,
      rings: [square(2, 0)],
      counts: {
        breakEnter: [0, 0, 0, 0, null, 0, 50],
        assault: [0, 0, 0, 0, null, 0, 50],
      },
    },
  ],
};
const data: NeighbourhoodCrimeData = { fetchedAt: "2026-12-14", cities: [city] };

describe("inRings", () => {
  it("finds points inside, outside and in a hole", () => {
    const outer = [0, 0, 4, 0, 4, 4, 0, 4, 0, 0];
    const hole = [1, 1, 3, 1, 3, 3, 1, 3, 1, 1];
    expect(inRings([outer], 0.5, 0.5)).toBe(true);
    expect(inRings([outer], 5, 0.5)).toBe(false);
    expect(inRings([outer, hole], 2, 2)).toBe(false);
    expect(inRings([outer, hole], 3.5, 2)).toBe(true);
  });
});

describe("neighbourhoodAt", () => {
  it("matches the neighbourhood containing the point", () => {
    expect(neighbourhoodAt({ lng: 1.5, lat: 0.5 }, data)?.hood.name).toBe("Middle");
  });

  it("returns null outside every covered city", () => {
    expect(neighbourhoodAt({ lng: 10, lat: 10 }, data)).toBeNull();
    expect(neighbourhoodCrimeAt({ lng: 10, lat: 10 }, data)).toBeNull();
  });
});

describe("crimeFor", () => {
  const [west, middle, industrial] = city.neighbourhoods;

  it("rates the latest year against the city and keeps six years of trend", () => {
    const crime = crimeFor(city, west);
    expect(crime).toMatchObject({
      source: "Testville Police Service",
      city: "Testville",
      neighbourhood: "West",
      population: 10_000,
      year: 2024,
      firstYear: 2019,
    });
    // City: West + Middle (30,000 residents); Industrial is left out.
    expect(crime.types).toEqual([
      {
        id: "breakEnter",
        label: "Break and enter",
        count: 10,
        rate: 100,
        cityRate: 100,
        trend: [9, 1, 2, null, 4, 10],
      },
      {
        id: "assault",
        label: "Assault",
        count: 5,
        rate: 50,
        cityRate: 217,
        trend: [0, 0, 0, null, 0, 5],
      },
    ]);
    // West's total rate (150) is lower than Middle's (400): 1 of 2 higher.
    expect(crime.lowerRateThanShare).toBe(0.5);
    expect(crimeFor(city, middle).lowerRateThanShare).toBe(0);
  });

  it("shows counts but no rate or ranking for tiny populations", () => {
    const crime = crimeFor(city, industrial);
    expect(crime.types[0]).toMatchObject({ count: 50, rate: null, cityRate: 100 });
    expect(crime.lowerRateThanShare).toBeNull();
  });

  it("fits the saved report schema", () => {
    const parsed = safetySchema.shape.crime.parse(crimeFor(city, west));
    expect(parsed?.types[0].label).toBe("Break and enter");
  });
});

describe("bundled data", () => {
  it.each([
    [49.2684, -123.1683, "Vancouver", "Kitsilano"],
    [53.5181, -113.4977, "Edmonton", "Strathcona"],
    [49.855, -97.221, "Winnipeg", "South Tuxedo"],
    [45.401, -75.689, "Ottawa", "Glebe-Dows Lake"],
  ])("places %f, %f in %s / %s", (lat, lng, cityName, hood) => {
    const crime = neighbourhoodCrimeAt({ lat, lng });
    expect(crime?.city).toBe(cityName);
    expect(crime?.neighbourhood).toBe(hood);
    expect(crime?.types.length).toBeGreaterThan(3);
    expect(crime?.lowerRateThanShare).not.toBeNull();
  });

  it("leaves Toronto and Calgary to other sources", () => {
    expect(neighbourhoodCrimeAt({ lat: 43.6532, lng: -79.3832 })).toBeNull();
    expect(neighbourhoodCrimeAt({ lat: 51.0447, lng: -114.0719 })).toBeNull();
  });
});
