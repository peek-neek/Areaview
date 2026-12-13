import { auth as triggerAuth } from "@trigger.dev/sdk";
import { TRPCError } from "@trpc/server";
import type { UIMessage } from "ai";
import { z } from "zod";
import { BILLING_ERRORS } from "@/lib/billing";
import { getEntitlement, reportsLeft } from "@/server/billing";
import { assertFreeAccount } from "@/server/free-account";
import {
  comparisonStore,
  MAX_COMPARED,
  MIN_COMPARED,
} from "@/server/comparison-store";
import { createTRPCRouter, protectedProcedure } from "../init";
import { createReportInput, startReport } from "./report";

const token = (max: number) =>
  z
    .string()
    .regex(new RegExp(`^[A-Za-z0-9_-]{1,${max}}$`))
    .optional()
    .catch(undefined);

/** An existing report picked from the agent's history (ownership is checked). */
const reportId = z.string().uuid().optional().catch(undefined);

/**
 * The compare form: the first property in the usual report fields, the
 * second in their `compare…` twins. A side picked from the agent's own
 * reports also carries its `reportId` and is compared as it is.
 */
export const createComparisonInput = createReportInput
  .pick({ address: true, travelMode: true, placeId: true, sessionToken: true })
  .extend({
    reportId,
    compareAddress: z.string().trim().min(3).max(500),
    comparePlaceId: token(300),
    compareSessionToken: token(64),
    compareReportId: reportId,
    /** Properties C, D and E, when the form added them. */
    extras: z
      .array(
        z.object({
          address: z.string().trim().min(3).max(500),
          placeId: token(300),
          sessionToken: token(64),
          reportId,
        }),
      )
      .max(MAX_COMPARED - 2)
      .default([]),
  });

/** One property to add to (or swap into) a comparison: a new address or a report. */
const pickInput = createReportInput
  .pick({ address: true, travelMode: true, placeId: true, sessionToken: true })
  .extend({ reportId });

type Pick = {
  address: string;
  placeId?: string;
  sessionToken?: string;
  reportId?: string;
};

const sameAddress = (x: string, y: string) =>
  x.trim().toLowerCase() === y.trim().toLowerCase();

/**
 * The reports for these picks, in order: a report picked from the agent's
 * history as it is (any age), else one they made for the same address in
 * the last 30 days, else a new one. New reports count as reports, so room
 * for all of them is checked before any is made: a comparison never ends
 * up half made.
 */
async function reportsFor(
  userId: string,
  picks: Pick[],
  travelMode: z.infer<typeof createReportInput>["travelMode"],
) {
  const found = await Promise.all(
    picks.map(async (pick) => {
      if (!pick.reportId) {
        return comparisonStore.findReusableReport(userId, pick);
      }
      const picked = await comparisonStore.findOwnedReport(
        userId,
        pick.reportId,
      );
      // Deleted since the form loaded, or not theirs: never fall back to
      // making a new (paid) report for a pick from the history.
      if (!picked) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "That analysis is no longer available to compare.",
        });
      }
      return picked;
    }),
  );
  const needed = found.filter((r) => !r).length;
  if (needed > 0) {
    // Basic's free analyses left (null: a plan, unlimited).
    const entitlement = await getEntitlement(userId);
    const available = reportsLeft(entitlement);
    if (available !== null && available < needed) {
      throw new TRPCError({
        code: "FORBIDDEN",
        // Nothing left at all reads like any refused report.
        message:
          available === 0 ? BILLING_ERRORS.limit : BILLING_ERRORS.compareLimit,
      });
    }
    // The inbox's free analyses too (verified, real, not used elsewhere).
    if (!entitlement.subscribed) await assertFreeAccount(userId, needed);
  }
  // One after the other: each reads the allowance the last one used.
  const reports = [];
  for (const [i, pick] of picks.entries()) {
    reports.push(
      found[i] ??
        (await startReport(userId, {
          address: pick.address,
          placeId: pick.placeId,
          sessionToken: pick.sessionToken,
          mode: "compare",
          travelMode,
        })),
    );
  }
  return reports;
}

/**
 * The agent's comparison with each property's address, for changing it.
 * Throws NOT_FOUND when it isn't theirs.
 */
async function ownedComparison(id: string, userId: string) {
  const comparison = await comparisonStore.findForUser(id, userId);
  if (!comparison) throw new TRPCError({ code: "NOT_FOUND" });
  return comparison;
}

const alreadyIn = () =>
  new TRPCError({
    code: "BAD_REQUEST",
    message: "That property is already in this comparison.",
  });

/**
 * Whether a typed address (or picked report) is one already compared,
 * checked before anything is made, so a duplicate never costs a report.
 */
async function assertNotCompared(
  userId: string,
  reportIds: string[],
  pick: Pick,
) {
  if (pick.reportId && reportIds.includes(pick.reportId)) throw alreadyIn();
  const addresses = await comparisonStore.addressesOf(userId, reportIds);
  if (
    addresses.some(
      (r) =>
        (pick.placeId && r.placeId === pick.placeId) ||
        sameAddress(r.inputAddress, pick.address) ||
        (r.formattedAddress != null &&
          sameAddress(r.formattedAddress, pick.address)),
    )
  ) {
    throw alreadyIn();
  }
}

export const comparisonRouter = createTRPCRouter({
  /**
   * Makes (or reuses) a report for each property, then the comparison.
   * A side picked from the agent's existing reports is compared as it is,
   * whatever its age. For a typed address, a report the agent already has
   * for it (last 30 days) is reused. Either way it costs nothing; each new
   * report counts as a report. When the agent already compares exactly
   * these homes, that comparison is returned (`existing`) instead of a
   * second one.
   */
  create: protectedProcedure
    .input(createComparisonInput)
    .mutation(async ({ ctx, input }) => {
      const picks: Pick[] = [
        {
          address: input.address,
          placeId: input.placeId,
          sessionToken: input.sessionToken,
          reportId: input.reportId,
        },
        {
          address: input.compareAddress,
          placeId: input.comparePlaceId,
          sessionToken: input.compareSessionToken,
          reportId: input.compareReportId,
        },
        ...input.extras,
      ];
      const duplicate = picks.some((a, i) =>
        picks
          .slice(i + 1)
          .some(
            (b) =>
              sameAddress(a.address, b.address) ||
              (a.placeId && a.placeId === b.placeId) ||
              (a.reportId && a.reportId === b.reportId),
          ),
      );
      if (duplicate) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Pick a different property for each place in the comparison.",
        });
      }
      const reports = await reportsFor(ctx.userId, picks, input.travelMode);
      const reportIds = reports.map((r) => r.id);
      // Two spellings of one address can reuse the same report.
      if (new Set(reportIds).size !== reportIds.length) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Two of those addresses are the same property.",
        });
      }
      const { id, created } = await comparisonStore.findOrCreate({
        userId: ctx.userId,
        reportIds,
      });
      return { id, existing: !created };
    }),

  /**
   * Adds a property as the next column (up to five): a new address, or one
   * of the agent's analyses. Same rules and cost as creating one.
   */
  addProperty: protectedProcedure
    .input(pickInput.extend({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { reportIds } = await ownedComparison(input.id, ctx.userId);
      if (reportIds.length >= MAX_COMPARED) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `A comparison holds up to ${MAX_COMPARED} properties.`,
        });
      }
      await assertNotCompared(ctx.userId, reportIds, input);
      const [report] = await reportsFor(ctx.userId, [input], input.travelMode);
      // Reused for the same address under a different spelling.
      if (reportIds.includes(report.id)) throw alreadyIn();
      const next = [...reportIds, report.id];
      await comparisonStore.setReportsForUser(input.id, ctx.userId, next);
      return { id: input.id, reportIds: next };
    }),

  /** Swaps the property in one column for another (it keeps the column). */
  replaceProperty: protectedProcedure
    .input(
      pickInput.extend({
        id: z.string().uuid(),
        index: z.number().int().min(0).max(MAX_COMPARED - 1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { reportIds } = await ownedComparison(input.id, ctx.userId);
      if (input.index >= reportIds.length) {
        throw new TRPCError({ code: "BAD_REQUEST" });
      }
      const others = reportIds.filter((_, i) => i !== input.index);
      await assertNotCompared(ctx.userId, others, input);
      const [report] = await reportsFor(ctx.userId, [input], input.travelMode);
      if (others.includes(report.id)) throw alreadyIn();
      const next = reportIds.map((id, i) => (i === input.index ? report.id : id));
      await comparisonStore.setReportsForUser(input.id, ctx.userId, next);
      return { id: input.id, reportIds: next };
    }),

  /**
   * Takes a property out (its analysis stays in the history). The rest move
   * up a column. A comparison keeps at least two.
   */
  removeProperty: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        index: z.number().int().min(0).max(MAX_COMPARED - 1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { reportIds } = await ownedComparison(input.id, ctx.userId);
      if (reportIds.length <= MIN_COMPARED || input.index >= reportIds.length) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `A comparison needs at least ${MIN_COMPARED} properties.`,
        });
      }
      const next = reportIds.filter((_, i) => i !== input.index);
      await comparisonStore.setReportsForUser(input.id, ctx.userId, next);
      return { id: input.id, reportIds: next };
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string().min(1).max(100) }))
    .query(({ ctx, input }) =>
      comparisonStore.findForUser(input.id, ctx.userId),
    ),

  /**
   * The comparison's chat thread for its chat page: chat id and messages,
   * plus a session token once the conversation exists, so the browser can
   * reconnect to an answer still being written (after a reload).
   */
  chatThread: protectedProcedure
    .input(z.object({ id: z.string().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const comparison = await comparisonStore.findForUser(
        input.id,
        ctx.userId,
      );
      if (!comparison) throw new TRPCError({ code: "NOT_FOUND" });
      const thread = await comparisonStore.ensureChatThread(comparison.id);
      const messages = thread.entries.map((e) => e.message) as UIMessage[];
      const session =
        messages.length > 0
          ? {
              publicAccessToken: await triggerAuth.createPublicToken({
                scopes: {
                  read: { sessions: thread.chatId },
                  write: { sessions: thread.chatId },
                },
                expirationTime: "1h",
              }),
              lastEventId: thread.cursors?.lastOutEventId,
            }
          : null;
      return { chatId: thread.chatId, messages, session };
    }),

  /** Comparison history for the dashboard sidebar. */
  list: protectedProcedure.query(({ ctx }) =>
    comparisonStore.listForUser(ctx.userId),
  ),

  /** Pins a comparison to the top of the sidebar (Pinned), or unpins it. */
  pin: protectedProcedure
    .input(z.object({ id: z.string().uuid(), pinned: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const pinnedAt = await comparisonStore.setPinnedForUser(
        input.id,
        ctx.userId,
        input.pinned,
      );
      if (pinnedAt === undefined) throw new TRPCError({ code: "NOT_FOUND" });
      return { id: input.id, pinnedAt };
    }),

  /** Renames a comparison. An empty name restores "A vs B". */
  rename: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z
          .string()
          .trim()
          .max(120, "Keep it under 120 characters")
          .transform((v) => (v === "" ? null : v)),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const ok = await comparisonStore.renameForUser(
        input.id,
        ctx.userId,
        input.name,
      );
      if (!ok) throw new TRPCError({ code: "NOT_FOUND" });
      return { id: input.id, name: input.name };
    }),

  /** Deletes the comparison; its property reports stay in the history. */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const ok = await comparisonStore.deleteForUser(input.id, ctx.userId);
      if (!ok) throw new TRPCError({ code: "NOT_FOUND" });
      return { id: input.id };
    }),
});
