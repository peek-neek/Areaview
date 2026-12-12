// A shared cache for paid or slow lookups whose answer depends only on their
// inputs, never on who asked: two agents analysing the same home get the
// same answer, and only the first one pays (in money and in waiting).
// Shared by Next.js and Trigger.dev tasks, so no "server-only" import here.
import { createHash } from "node:crypto";
import type { Prisma } from "../generated/prisma/client";
import { db } from "./db";

export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

/** "<namespace>:<sha256 of the inputs>": the same inputs, the same key. */
export function cacheKey(namespace: string, inputs: unknown): string {
  const hash = createHash("sha256").update(stableJson(inputs)).digest("hex");
  return `${namespace}:${hash}`;
}

/** JSON with object keys sorted, so key order never changes the hash. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );
}

/** Share of writes that also delete expired rows (keeps the table small). */
const CLEANUP_CHANCE = 0.02;

/**
 * `compute()`'s result for `inputs`, from the cache while it's younger than
 * `ttlMs`. `accept` rejects a cached value that no longer fits (e.g. a
 * changed schema) and `shouldStore` skips storing one not worth keeping (a
 * missing reading); `refresh` recomputes. The cache never breaks a
 * lookup: if it can't be read or written, `compute()` just runs.
 */
export async function cached<T>(
  namespace: string,
  inputs: unknown,
  ttlMs: number,
  compute: () => Promise<T>,
  options: {
    accept?: (value: unknown) => value is T;
    shouldStore?: (value: T) => boolean;
    /** Skip the cached value (a deliberate redo) but store the new one. */
    refresh?: boolean;
  } = {},
): Promise<T> {
  const key = cacheKey(namespace, inputs);
  if (!options.refresh) {
    try {
      const hit = await db.lookupCache.findUnique({ where: { key } });
      if (hit && hit.expiresAt > new Date()) {
        const value = hit.value as unknown;
        if (!options.accept || options.accept(value)) return value as T;
      }
    } catch (error) {
      console.error(`[lookup-cache] read ${namespace}`, error);
    }
  }

  const value = await compute();
  if (options.shouldStore && !options.shouldStore(value)) return value;
  try {
    const expiresAt = new Date(Date.now() + ttlMs);
    const json = value as Prisma.InputJsonValue;
    await db.lookupCache.upsert({
      where: { key },
      create: { key, value: json, expiresAt },
      update: { value: json, expiresAt },
    });
    if (Math.random() < CLEANUP_CHANCE) {
      await db.lookupCache.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    }
  } catch (error) {
    console.error(`[lookup-cache] write ${namespace}`, error);
  }
  return value;
}
