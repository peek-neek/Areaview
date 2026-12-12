import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { key: string; value: unknown; expiresAt: Date };
const rows = new Map<string, Row>();
let broken = false;

vi.mock("./db", () => ({
  db: {
    lookupCache: {
      findUnique: async ({ where }: { where: { key: string } }) => {
        if (broken) throw new Error("db down");
        return rows.get(where.key) ?? null;
      },
      upsert: async ({ create }: { create: Row }) => {
        if (broken) throw new Error("db down");
        rows.set(create.key, create);
      },
      deleteMany: async () => ({ count: 0 }),
    },
  },
}));

const { cached, cacheKey, HOUR } = await import("./lookup-cache");

beforeEach(() => {
  rows.clear();
  broken = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("cacheKey", () => {
  it("ignores object key order but not values", () => {
    expect(cacheKey("n", { a: 1, b: { c: 2, d: 3 } })).toBe(
      cacheKey("n", { b: { d: 3, c: 2 }, a: 1 }),
    );
    expect(cacheKey("n", { a: 1 })).not.toBe(cacheKey("n", { a: 2 }));
    expect(cacheKey("n", { a: 1 })).not.toBe(cacheKey("m", { a: 1 }));
  });
});

describe("cached", () => {
  it("computes once, then reuses the answer for the same inputs", async () => {
    const compute = vi.fn(async () => ({ aqi: 42 }));
    expect(await cached("aq", { lat: 1 }, HOUR, compute)).toEqual({ aqi: 42 });
    expect(await cached("aq", { lat: 1 }, HOUR, compute)).toEqual({ aqi: 42 });
    expect(compute).toHaveBeenCalledTimes(1);
    await cached("aq", { lat: 2 }, HOUR, compute);
    expect(compute).toHaveBeenCalledTimes(2);
  });

  it("recomputes once expired, when refreshing, or when a value doesn't fit", async () => {
    const compute = vi.fn(async () => "fresh");
    rows.set(cacheKey("x", 1), { key: cacheKey("x", 1), value: "old", expiresAt: new Date(0) });
    expect(await cached("x", 1, HOUR, compute)).toBe("fresh");

    expect(await cached("x", 1, HOUR, compute, { refresh: true })).toBe("fresh");
    expect(compute).toHaveBeenCalledTimes(2);

    const accept = (v: unknown): v is string => v === "valid";
    expect(await cached("x", 1, HOUR, compute, { accept })).toBe("fresh");
    expect(compute).toHaveBeenCalledTimes(3);
  });

  it("doesn't store values not worth keeping", async () => {
    const compute = vi.fn(async () => null);
    await cached("census", "a", HOUR, compute, { shouldStore: (v) => v != null });
    await cached("census", "a", HOUR, compute, { shouldStore: (v) => v != null });
    expect(compute).toHaveBeenCalledTimes(2);
    expect(rows.size).toBe(0);
  });

  it("still answers when the cache is unavailable", async () => {
    broken = true;
    expect(await cached("x", 1, HOUR, async () => "ok")).toBe("ok");
  });
});
