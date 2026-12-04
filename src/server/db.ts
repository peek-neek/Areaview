import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../generated/prisma/client";

// Shared by Next.js and Trigger.dev tasks, so no "server-only" import here
// (it throws outside Next's server bundle).

// Prisma Postgres caps *direct* connections low (10 on Free/Starter, 5 kept
// for the platform), and every process here (Next.js, each Trigger.dev run,
// Vercel functions) opens its own pool. So:
// - App traffic uses the pooled endpoint (pooled.db.prisma.io): from
//   DATABASE_POOLED_URL, or else DATABASE_URL with its host swapped (same
//   credentials). DATABASE_URL (direct) stays for migrations.
//   DATABASE_POOLED_URL=off forces the direct connection.
// - Direct pools stay small and drop idle connections quickly, so a few
//   parallel report steps can't exhaust the direct limit on their own.
const directUrl = process.env.DATABASE_URL ?? "";
const pooledUrl =
  process.env.DATABASE_POOLED_URL === "off"
    ? undefined
    : process.env.DATABASE_POOLED_URL ||
      (directUrl.includes("@db.prisma.io")
        ? directUrl.replace("@db.prisma.io", "@pooled.db.prisma.io")
        : undefined);
const connectionString = pooledUrl || process.env.DATABASE_URL!;
const maxConnections =
  Number(process.env.DATABASE_POOL_MAX) || (pooledUrl ? 5 : 1);

const globalForPrisma = globalThis as {
  prisma?: PrismaClient;
  prismaSchema?: string;
};

/**
 * The generated client's models and fields. In development one client is
 * kept across hot reloads; after a schema change (`npm run db:generate`)
 * that cached client predates new tables and columns (they read as
 * undefined until a restart), so a changed fingerprint replaces it.
 */
const schema = JSON.stringify(
  Object.entries(Prisma)
    .filter(([name]) => name.endsWith("ScalarFieldEnum"))
    .map(([name, fields]) => [name, Object.keys(fields as object)]),
);
const cached =
  globalForPrisma.prismaSchema === schema ? globalForPrisma.prisma : undefined;
if (globalForPrisma.prisma && !cached) {
  void globalForPrisma.prisma.$disconnect().catch(() => {});
}

export const db =
  cached ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: maxConnections,
      // Direct slots are scarce, so give them back fast. Pooler slots are
      // cheap, and opening one costs up to ~1 s, so keep them warm between
      // requests.
      idleTimeoutMillis: pooledUrl ? 300_000 : 10_000,
      connectionTimeoutMillis: 15_000,
    }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaSchema = schema;
}
