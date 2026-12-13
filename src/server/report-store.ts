// Shared by Next.js and Trigger.dev tasks, so no "server-only" import here.
import type { Prisma } from "../generated/prisma/client";
import { JOB_KINDS, SECTION_KEYS } from "../lib/report-sections";
import { db } from "./db";

export const reportModes = ["single", "compare", "bulk"] as const;
export type ReportMode = (typeof reportModes)[number];

export const PROPERTY_IDENTITY_JOB = JOB_KINDS.identity;

export type FieldSource = "search" | "google" | "agent" | "pin";
export type FieldProvenance = { source: FieldSource; asOf: string };
export type IdentitySources = Partial<
  Record<
    | "formattedAddress"
    | "location"
    | "unitNumber"
    | "legalDescription"
    | "pin"
    | "rollNumber",
    FieldProvenance
  >
>;

/** Section holding the property chat thread (kept out of the report). */
export const CHAT_SECTION = "chat";

/** A saved chat: the AI SDK UI messages plus what the runtime resumes from. */
export type ChatThread = {
  /** Trigger.dev chat session id: `${reportId}.${suffix}`. */
  chatId: string;
  entries: { id: string; final: boolean; message: unknown }[];
  /** The chat runtime's opaque state (compaction etc.). */
  state: unknown | null;
  cursors?: { lastOutEventId?: string; lastInEventId?: string };
};

/** Chat ids carry their report id, so access can be checked from the id. */
export const newChatId = (reportId: string) =>
  `${reportId}.${crypto.randomUUID().slice(0, 8)}`;
export const reportIdOfChat = (chatId: string) => chatId.split(".")[0] ?? "";

/** Drops `photos` from each place; keeps the rest of the place as is. */
const withoutPhotoList = (places: unknown) =>
  Array.isArray(places)
    ? places.map((place) => {
        if (!place || typeof place !== "object") return place;
        const rest = { ...(place as Record<string, unknown>) };
        delete rest.photos;
        return rest;
      })
    : places;

/**
 * The report as the browser gets it. Each nearby place keeps its first
 * photo, but its full photo list (up to 4, used only by the PDF and the
 * place-photo route on the server) stays behind: that list was about half
 * of a report's size, sent again on every 2.5 s poll while it builds.
 */
export function forBrowser<
  T extends { sections: { key: string; data: Prisma.JsonValue }[] },
>(report: T): T {
  return {
    ...report,
    sections: report.sections.map((section) => {
      const data = section.data as Record<string, unknown> | null;
      if (!data || typeof data !== "object") return section;
      if (section.key === SECTION_KEYS.amenities && data.categories) {
        const categories = Object.fromEntries(
          Object.entries(data.categories as Record<string, unknown>).map(
            ([id, places]) => [id, withoutPhotoList(places)],
          ),
        );
        return { ...section, data: { ...data, categories } as Prisma.JsonValue };
      }
      if (section.key === SECTION_KEYS.commute && data.stations) {
        const stations = withoutPhotoList(data.stations);
        return { ...section, data: { ...data, stations } as Prisma.JsonValue };
      }
      return section;
    }),
  };
}

const reportInclude = {
  property: true,
  jobs: { orderBy: { createdAt: "asc" } },
  // The chat history can grow long; it's loaded on its own (getChat).
  sections: { where: { key: { not: CHAT_SECTION } } },
} satisfies Prisma.ReportInclude;

export type ReportWithDetails = Prisma.ReportGetPayload<{
  include: typeof reportInclude;
}>;

/**
 * Records how long the report took to build, the first time every step has
 * finished (completed or failed). Reruns later don't change it.
 */
async function recordBuildTime(reportId: string) {
  const report = await db.report.findUnique({
    where: { id: reportId },
    select: { createdAt: true, buildSeconds: true },
  });
  if (!report || report.buildSeconds != null) return;
  const unfinished = await db.reportJob.count({
    where: { reportId, status: { in: ["queued", "running"] } },
  });
  if (unfinished > 0) return;
  const last = await db.reportJob.aggregate({
    where: { reportId },
    _max: { finishedAt: true },
  });
  const end = last._max.finishedAt ?? new Date();
  await db.report.updateMany({
    where: { id: reportId, buildSeconds: null },
    data: {
      buildSeconds: Math.max(
        0,
        Math.ceil((end.getTime() - report.createdAt.getTime()) / 1000),
      ),
    },
  });
}

export const reportStore = {
  async create(input: {
    userId: string;
    address: string;
    mode: ReportMode;
    placeId?: string;
  }) {
    return db.report.create({
      data: {
        userId: input.userId,
        inputAddress: input.address,
        mode: input.mode,
        placeId: input.placeId,
        jobs: {
          create: Object.values(JOB_KINDS).map((kind) => ({ kind })),
        },
      },
    });
  },

  /**
   * Creates the report unless this agent asked for the same address within
   * `windowMs` (a double-click or a resubmit), in which case it returns that
   * report instead. A per-agent advisory lock makes check-and-create atomic,
   * so two near-simultaneous requests can't both create one.
   */
  async createUnlessRecent(
    input: {
      userId: string;
      address: string;
      mode: ReportMode;
      placeId?: string;
    },
    windowMs = 60_000,
  ) {
    return db.$transaction(async (tx) => {
      await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${input.userId}))`;
      const recent = await tx.report.findFirst({
        where: {
          userId: input.userId,
          createdAt: { gte: new Date(Date.now() - windowMs) },
          OR: [
            { inputAddress: input.address },
            ...(input.placeId ? [{ placeId: input.placeId }] : []),
          ],
        },
        orderBy: { createdAt: "desc" },
      });
      if (recent) return { report: recent, created: false };
      const report = await tx.report.create({
        data: {
          userId: input.userId,
          inputAddress: input.address,
          mode: input.mode,
          placeId: input.placeId,
          jobs: {
            create: Object.values(JOB_KINDS).map((kind) => ({ kind })),
          },
        },
      });
      return { report, created: true };
    });
  },

  async findForUser(id: string, userId: string) {
    return db.report.findFirst({
      where: { id, userId },
      include: reportInclude,
    });
  },

  /** The agent's reports, newest first, for the dashboard history. */
  async listForUser(userId: string, take = 100) {
    return db.report.findMany({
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
        inputAddress: true,
        mode: true,
        createdAt: true,
        pinnedAt: true,
        touredAt: true,
        rating: true,
        lastOpenedAt: true,
        property: {
          select: {
            formattedAddress: true,
            city: true,
            latitude: true,
            longitude: true,
            updatedAt: true,
          },
        },
      },
    });
  },

  /** Sets the agent's label; null goes back to showing the address. */
  async renameForUser(id: string, userId: string, name: string | null) {
    const { count } = await db.report.updateMany({
      where: { id, userId },
      data: { name },
    });
    return count > 0;
  },

  /** Pins to the top of the sidebar, or unpins. Returns the new pinnedAt, or undefined if not found. */
  async setPinnedForUser(id: string, userId: string, pinned: boolean) {
    const pinnedAt = pinned ? new Date() : null;
    const { count } = await db.report.updateMany({
      where: { id, userId },
      data: { pinnedAt },
    });
    return count > 0 ? pinnedAt : undefined;
  },

  /**
   * The owner's own take on the home: the day they toured it and their 1–5
   * stars (null clears either). Returns false if not found.
   */
  async setVisitForUser(
    id: string,
    userId: string,
    visit: { touredAt?: Date | null; rating?: number | null },
  ) {
    const { count } = await db.report.updateMany({ where: { id, userId }, data: visit });
    return count > 0;
  },

  /** Records that its owner opened it (the dashboard's "Recently opened"). */
  async markOpenedForUser(id: string, userId: string) {
    await db.report.updateMany({ where: { id, userId }, data: { lastOpenedAt: new Date() } });
  },

  /** Takes it off "Recently opened" until it's opened again. */
  async forgetOpenedForUser(id: string, userId: string) {
    await db.report.updateMany({ where: { id, userId }, data: { lastOpenedAt: null } });
  },

  /**
   * Deletes a report (jobs and sections cascade). It leaves every comparison
   * it was in; one left with fewer than two properties goes too. Returns
   * false if not found.
   */
  async deleteForUser(id: string, userId: string) {
    return db.$transaction(async (tx) => {
      const inComparisons = await tx.comparisonReport.findMany({
        where: { reportId: id, comparison: { userId } },
        select: { comparisonId: true },
      });
      const { count } = await tx.report.deleteMany({ where: { id, userId } });
      if (count === 0) return false;
      // Close the gap the report left, so the columns stay A, B, C…
      for (const { comparisonId } of inComparisons) {
        const left = await tx.comparisonReport.findMany({
          where: { comparisonId },
          orderBy: { position: "asc" },
          select: { reportId: true },
        });
        if (left.length < 2) {
          await tx.comparison.delete({ where: { id: comparisonId } });
          continue;
        }
        for (const [position, { reportId }] of left.entries()) {
          await tx.comparisonReport.update({
            where: { comparisonId_reportId: { comparisonId, reportId } },
            data: { position },
          });
        }
      }
      return true;
    });
  },

  async findById(id: string) {
    return db.report.findUnique({ where: { id } });
  },

  /** Report with identity and sections, for extractors (no ownership check). */
  async findWithDetails(id: string) {
    return db.report.findUnique({ where: { id }, include: reportInclude });
  },

  async getSection(reportId: string, key: string) {
    const row = await db.reportSection.findUnique({
      where: { reportId_key: { reportId, key } },
    });
    return row?.data ?? null;
  },

  /**
   * The report's current chat thread: its chat id (a Trigger.dev chat
   * session), the saved transcript and the runtime's resume cursors. Older
   * chats (a plain message array) are converted on read.
   */
  async getChatThread(reportId: string): Promise<ChatThread | null> {
    const row = await db.reportSection.findUnique({
      where: { reportId_key: { reportId, key: CHAT_SECTION } },
    });
    const data = row?.data as unknown;
    if (!data) return null;
    if (Array.isArray(data)) {
      return {
        chatId: newChatId(reportId),
        entries: (data as { id: string }[]).map((message) => ({
          id: message.id,
          final: true,
          message,
        })),
        state: null,
      };
    }
    return data as ChatThread;
  },

  async saveChatThread(reportId: string, thread: ChatThread) {
    return this.setSection(
      reportId,
      CHAT_SECTION,
      thread as unknown as Prisma.InputJsonValue,
    );
  },

  /** The current thread, creating an empty one (with a chat id) if needed. */
  async ensureChatThread(reportId: string): Promise<ChatThread> {
    const existing = await this.getChatThread(reportId);
    if (existing) return existing;
    const thread: ChatThread = {
      chatId: newChatId(reportId),
      entries: [],
      state: null,
    };
    await this.saveChatThread(reportId, thread);
    return thread;
  },

  /** Starts over: a fresh, empty thread under a new chat id. */
  async resetChatThread(reportId: string): Promise<ChatThread> {
    const thread: ChatThread = {
      chatId: newChatId(reportId),
      entries: [],
      state: null,
    };
    await this.saveChatThread(reportId, thread);
    return thread;
  },

  async setSection(reportId: string, key: string, data: Prisma.InputJsonValue) {
    return db.reportSection.upsert({
      where: { reportId_key: { reportId, key } },
      create: { reportId, key, data },
      update: { data },
    });
  },

  /**
   * Sets one amenity category inside the stored amenities section, in one
   * statement, so two categories loaded at once can't overwrite each other.
   * Returns false when the report has no amenities section yet.
   */
  async setAmenityCategory(reportId: string, categoryId: string, places: Prisma.InputJsonValue) {
    const updated = await db.$executeRaw`
      UPDATE "ReportSection"
      SET "data" = jsonb_set("data", ARRAY['categories', ${categoryId}]::text[], ${JSON.stringify(places)}::jsonb, true),
          "updatedAt" = NOW()
      WHERE "reportId" = ${reportId} AND "key" = 'amenities'`;
    return updated > 0;
  },

  /** The stored identity (address, coordinates and where each came from). */
  async getIdentity(reportId: string) {
    return db.propertyIdentity.findUnique({ where: { reportId } });
  },

  /** Marks every step that hasn't finished as failed, with one message. */
  async failUnfinishedJobs(reportId: string, error: string) {
    const result = await db.reportJob.updateMany({
      where: { reportId, status: { in: ["queued", "running"] } },
      data: { status: "failed", finishedAt: new Date(), error },
    });
    await recordBuildTime(reportId);
    return result;
  },

  /** Creates the job row when missing (reports made before a step existed). */
  async updateJob(
    reportId: string,
    kind: string,
    data: Omit<
      Prisma.ReportJobUncheckedCreateInput,
      "id" | "reportId" | "kind"
    >,
  ) {
    const job = await db.reportJob.upsert({
      where: { reportId_kind: { reportId, kind } },
      create: { reportId, kind, ...data },
      update: data,
    });
    if (data.status === "completed" || data.status === "failed") {
      await recordBuildTime(reportId);
    }
    return job;
  },

  /** Writes identity fields and merges their provenance into `sources`. */
  async saveIdentity(
    reportId: string,
    fields: Omit<
      Prisma.PropertyIdentityUncheckedCreateInput,
      "reportId" | "sources" | "updatedAt"
    >,
    sources: IdentitySources,
  ) {
    const existing = await db.propertyIdentity.findUnique({
      where: { reportId },
      select: { sources: true },
    });
    const merged = {
      ...((existing?.sources as IdentitySources | null) ?? {}),
      ...sources,
    };
    return db.propertyIdentity.upsert({
      where: { reportId },
      create: { reportId, ...fields, sources: merged },
      update: { ...fields, sources: merged },
    });
  },
};
