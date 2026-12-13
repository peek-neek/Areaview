import { Prisma } from "../generated/prisma/client";
import { JOB_KINDS } from "../lib/report-sections";
import { db } from "./db";
import type { ChatThread } from "./report-store";

/** A report this recent for the same address is reused, not made again. */
const REUSE_WINDOW_MS = 30 * 86_400_000;

/** Properties in one comparison: at least two, at most five (A to E). */
export const MIN_COMPARED = 2;
export const MAX_COMPARED = 5;

/** A comparison's report ids in column order (A, B, C…). */
const orderedIds = {
  reports: {
    orderBy: { position: "asc" as const },
    select: { reportId: true },
  },
};
const idsOf = (c: { reports: { reportId: string }[] }) =>
  c.reports.map((r) => r.reportId);

const sideSelect = {
  id: true,
  name: true,
  inputAddress: true,
  property: {
    select: {
      formattedAddress: true,
      city: true,
      latitude: true,
      longitude: true,
      updatedAt: true,
    },
  },
} as const;

/**
 * Comparison chat ids carry the comparison id (`${comparisonId}.${suffix}`),
 * so access can be checked from the id, like report chats.
 */
export const newComparisonChatId = (comparisonId: string) =>
  `${comparisonId}.${crypto.randomUUID().slice(0, 8)}`;
export const comparisonIdOfChat = (chatId: string) =>
  chatId.split(".")[0] ?? "";

const emptyThread = (comparisonId: string): ChatThread => ({
  chatId: newComparisonChatId(comparisonId),
  entries: [],
  state: null,
});

export const comparisonStore = {
  /**
   * The agent's latest report for this address, if its address was found
   * (a report whose lookup failed is made again). Only from the last
   * `maxAgeMs` (30 days by default: comparisons reuse it as it is); null
   * looks back over all of them (the Single form offers to open it).
   */
  async findReusableReport(
    userId: string,
    { address, placeId }: { address: string; placeId?: string },
    maxAgeMs: number | null = REUSE_WINDOW_MS,
  ) {
    return db.report.findFirst({
      where: {
        userId,
        ...(maxAgeMs !== null && {
          createdAt: { gte: new Date(Date.now() - maxAgeMs) },
        }),
        OR: [
          ...(placeId ? [{ placeId }] : []),
          { inputAddress: { equals: address, mode: "insensitive" as const } },
          {
            property: {
              formattedAddress: { equals: address, mode: "insensitive" as const },
            },
          },
        ],
        jobs: { none: { kind: JOB_KINDS.identity, status: "failed" } },
      },
      orderBy: { createdAt: "desc" },
      include: { property: { select: { formattedAddress: true } } },
    });
  },

  /**
   * One of the agent's own reports, picked from their history to compare
   * (any age), if its address was found. Null for someone else's report, a
   * deleted one, or one whose address lookup failed.
   */
  async findOwnedReport(userId: string, id: string) {
    return db.report.findFirst({
      where: {
        id,
        userId,
        jobs: { none: { kind: JOB_KINDS.identity, status: "failed" } },
      },
    });
  },

  /**
   * The agent's comparison of exactly these homes (any order, any age), or
   * a new one. Comparing the same homes again opens the one they have, so
   * its chat and name carry on and the history holds no duplicates.
   */
  async findOrCreate(input: { userId: string; reportIds: string[] }) {
    const { userId, reportIds } = input;
    return db.$transaction(async (tx) => {
      // One at a time per agent: a double submit finds the first one.
      await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${"comparison:" + userId}))`;
      // Every home is one of these, and each of these is in it: the same
      // set (a home appears once per comparison).
      const same = await tx.comparison.findFirst({
        where: {
          userId,
          reports: { every: { reportId: { in: reportIds } } },
          AND: reportIds.map((reportId) => ({
            reports: { some: { reportId } },
          })),
        },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });
      if (same) return { id: same.id, created: false };
      const made = await tx.comparison.create({
        data: {
          userId,
          reports: {
            create: reportIds.map((reportId, position) => ({
              reportId,
              position,
            })),
          },
        },
        select: { id: true },
      });
      return { id: made.id, created: true };
    });
  },

  /** The addresses of the agent's reports, to spot a property compared twice. */
  async addressesOf(userId: string, ids: string[]) {
    const rows = await db.report.findMany({
      where: { id: { in: ids }, userId },
      select: {
        inputAddress: true,
        placeId: true,
        property: { select: { formattedAddress: true } },
      },
    });
    return rows.map((r) => ({
      inputAddress: r.inputAddress,
      placeId: r.placeId,
      formattedAddress: r.property?.formattedAddress ?? null,
    }));
  },

  async findForUser(id: string, userId: string) {
    const row = await db.comparison.findFirst({
      where: { id, userId },
      select: { id: true, name: true, createdAt: true, ...orderedIds },
    });
    if (!row) return null;
    const { reports, ...rest } = row;
    return { ...rest, reportIds: idsOf({ reports }) };
  },

  /**
   * Replaces the comparison's properties with `reportIds`, in that order
   * (add, swap, remove and reorder all come down to this). False if it
   * isn't the agent's.
   */
  async setReportsForUser(id: string, userId: string, reportIds: string[]) {
    return db.$transaction(async (tx) => {
      const owned = await tx.comparison.count({ where: { id, userId } });
      if (owned === 0) return false;
      await tx.comparisonReport.deleteMany({ where: { comparisonId: id } });
      await tx.comparisonReport.createMany({
        data: reportIds.map((reportId, position) => ({
          comparisonId: id,
          reportId,
          position,
        })),
      });
      // A different set of homes: the chat starts over (its answers were
      // about the old ones).
      await tx.comparison.update({
        where: { id },
        data: { chat: Prisma.DbNull },
      });
      return true;
    });
  },

  /** A comparison by id, without checking the owner (the chat agent). */
  async findById(id: string) {
    const row = await db.comparison.findUnique({
      where: { id },
      select: { id: true, userId: true, ...orderedIds },
    });
    if (!row) return null;
    const { reports, ...rest } = row;
    return { ...rest, reportIds: idsOf({ reports }) };
  },

  /** The agent's comparisons, newest first, for the dashboard history. */
  async listForUser(userId: string, take = 100) {
    return db.comparison.findMany({
      where: { userId },
      // Pinned first (newest pin on top), so a pinned one is never cut off
      // by `take`; then newest first.
      orderBy: [
        { pinnedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      take,
      select: {
        id: true,
        name: true,
        createdAt: true,
        pinnedAt: true,
        reports: {
          orderBy: { position: "asc" },
          select: { report: { select: sideSelect } },
        },
      },
    }).then((rows) =>
      rows.map(({ reports, ...c }) => ({
        ...c,
        reports: reports.map((r) => r.report),
      })),
    );
  },

  /** Sets the agent's label; null goes back to showing "A vs B". */
  async renameForUser(id: string, userId: string, name: string | null) {
    const { count } = await db.comparison.updateMany({
      where: { id, userId },
      data: { name },
    });
    return count > 0;
  },

  /** Pins to the top of the sidebar, or unpins. Returns the new pinnedAt, or undefined if not found. */
  async setPinnedForUser(id: string, userId: string, pinned: boolean) {
    const pinnedAt = pinned ? new Date() : null;
    const { count } = await db.comparison.updateMany({
      where: { id, userId },
      data: { pinnedAt },
    });
    return count > 0 ? pinnedAt : undefined;
  },

  /** Deletes the comparison only; its reports stay. */
  async deleteForUser(id: string, userId: string) {
    const { count } = await db.comparison.deleteMany({ where: { id, userId } });
    return count > 0;
  },
  /** The comparison's current chat thread, or null before the first one. */
  async getChatThread(comparisonId: string): Promise<ChatThread | null> {
    const row = await db.comparison.findUnique({
      where: { id: comparisonId },
      select: { chat: true },
    });
    return (row?.chat as ChatThread | null | undefined) ?? null;
  },

  async saveChatThread(comparisonId: string, thread: ChatThread) {
    await db.comparison.update({
      where: { id: comparisonId },
      data: { chat: thread as unknown as Prisma.InputJsonValue },
    });
  },

  /** The current thread, creating an empty one (with a chat id) if needed. */
  async ensureChatThread(comparisonId: string): Promise<ChatThread> {
    const existing = await this.getChatThread(comparisonId);
    if (existing) return existing;
    const thread = emptyThread(comparisonId);
    await this.saveChatThread(comparisonId, thread);
    return thread;
  },

  /** Starts over: a fresh, empty thread under a new chat id. */
  async resetChatThread(comparisonId: string): Promise<ChatThread> {
    const thread = emptyThread(comparisonId);
    await this.saveChatThread(comparisonId, thread);
    return thread;
  },
};
