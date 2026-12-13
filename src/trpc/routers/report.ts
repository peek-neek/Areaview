import { TRPCError } from "@trpc/server";
import { auth as triggerAuth } from "@trigger.dev/sdk";
import type { UIMessage } from "ai";
import { z } from "zod";
import {
  amenityCategoryIds,
  JOB_KINDS,
  type JobKind,
  listingInputSchema,
  notesSchema,
  SECTION_KEYS,
} from "@/lib/report-sections";
import {
  cancelReportRuns,
  queueReportGeneration,
  queueReportJob,
  queueReportVideo,
  queueVideoRender,
} from "@/server/jobs";
import { brandingVersion } from "@/server/branding";
import { comparisonStore } from "@/server/comparison-store";
import { db } from "@/server/db";
import { leadsForReport } from "@/server/leads";
import { LEAD_STATUSES } from "@/lib/lead-status";
import { deleteSharedPdfs } from "@/server/shared-pdf";
import { blobConfigured, deleteBlobs } from "@/server/video-store";
import {
  currentRender,
  isRenderActive,
  isVideoWorking,
  VIDEO_SECTION_KEY,
  videoSectionSchema,
} from "@/lib/video";
import {
  forBrowser,
  type IdentitySources,
  reportModes,
  reportStore,
} from "@/server/report-store";
import { travelModes } from "@/lib/travel";
import {
  LANGUAGES,
  REWRITE_ACTIONS,
  REWRITE_MAX_CHARS,
  type RewriteAction,
} from "@/lib/copy-actions";
import { rewriteCopy } from "@/server/ai/rewrite-copy";
import { loadAmenityCategory } from "@/server/extractors/amenities";
import { createRateLimiter } from "@/server/rate-limit";
import { savedCalculatorsSchema } from "@/lib/finance/scenario";
import { BILLING_ERRORS } from "@/lib/billing";
import { getEntitlement, reportsLeft } from "@/server/billing";
import { assertFreeAccount, recordFreeAnalysis } from "@/server/free-account";
import {
  FAIR_USE,
  fairUseWait,
  getRewriteAllowance,
  hasSellerTools,
  recordReportUsage,
  recordRewrite,
  recordUsage,
  rewriteWait,
  USAGE_KINDS,
  usageWait,
} from "@/server/entitlements";
import { dashboardSummary } from "@/server/dashboard-summary";
import { ACTIVITY_RANGE_IDS, DEFAULT_ACTIVITY_RANGE } from "@/lib/activity-range";
import { createTRPCRouter, protectedProcedure } from "../init";

const token = (max: number) =>
  z
    .string()
    .regex(new RegExp(`^[A-Za-z0-9_-]{1,${max}}$`))
    .optional()
    .catch(undefined);

const travelMode = z.enum(travelModes);

/** Canada's bounding box, so a pin can't land somewhere we have no data. */
const CANADA_BOX = { south: 41.6, north: 83.2, west: -141.1, east: -52.5 };

export const createReportInput = z.object({
  address: z.string().trim().min(3).max(500),
  mode: z.enum(reportModes).catch("single"),
  /** The agent's walk / drive choice, for the AI copy's times. */
  travelMode: travelMode.catch("walk"),
  placeId: token(300),
  sessionToken: token(64),
  /** A pin the agent dropped (new builds, rural lots): skips the lookup. */
  lat: z.coerce
    .number()
    .min(CANADA_BOX.south)
    .max(CANADA_BOX.north)
    .optional()
    .catch(undefined),
  lng: z.coerce
    .number()
    .min(CANADA_BOX.west)
    .max(CANADA_BOX.east)
    .optional()
    .catch(undefined),
});

export type CreateReportInput = z.infer<typeof createReportInput>;

/**
 * Creates a report and queues its generation: checks the plan's allowance
 * and logs the usage. A double submit returns the report it already started. Shared by
 * single reports and comparisons (one call per property).
 */
export async function startReport(userId: string, input: CreateReportInput) {
  const { sessionToken, travelMode, lat, lng, ...data } = input;
  const pin = lat != null && lng != null ? { lat, lng } : null;
  // Each report runs paid lookups, so it needs an allowance: Basic's two
  // free analyses (ever); Starter and Pro are unlimited.
  const entitlement = await getEntitlement(userId);
  if (reportsLeft(entitlement) === 0) {
    throw new TRPCError({ code: "FORBIDDEN", message: BILLING_ERRORS.limit });
  }
  await assertFairUse(userId);
  // Free analyses need a verified, real inbox that hasn't used them on
  // another account.
  const inbox = entitlement.subscribed ? null : await assertFreeAccount(userId);
  // A double submit returns the report it already started.
  const { report, created } = await reportStore.createUnlessRecent({ userId, ...data });
  if (!created) return report;
  // Counts toward the allowance even if the report is deleted later.
  await recordReportUsage({ reportId: report.id, userId, usedCredit: false });
  await recordFreeAnalysis(inbox);
  await reportStore.setSection(report.id, SECTION_KEYS.copySettings, {
    travelMode,
  });
  if (pin) {
    // The identity step sees the pin and fills in the town and province
    // from it.
    const asOf = new Date().toISOString();
    await reportStore.saveIdentity(
      report.id,
      {
        formattedAddress: data.address,
        latitude: pin.lat,
        longitude: pin.lng,
        country: "CA",
      },
      {
        formattedAddress: { source: "agent", asOf },
        location: { source: "pin", asOf },
      },
    );
  }
  await queueReportGeneration(report.id, { sessionToken });
  return report;
}

/** Refuses a new analysis over the fair-use ceiling (every plan). */
export async function assertFairUse(userId: string) {
  const wait = await fairUseWait(userId);
  if (wait !== null) {
    console.warn("[report] fair-use ceiling", { userId });
    // The code, so /reports/new can send it to the dashboard (?billing=).
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: BILLING_ERRORS.fairUse });
  }
}

/** The seller's tools (Pro) or a FORBIDDEN naming the plan that has them. */
async function requireSellerTools(userId: string, what: string) {
  if (!(await hasSellerTools(userId))) {
    throw new TRPCError({ code: "FORBIDDEN", message: `${what} is part of Pro.` });
  }
}

/**
 * The 30-day ceilings (kept in the database, unlike the burst limiters
 * below): a TOO_MANY_REQUESTS saying when there's room again.
 */
function monthlyCeiling(waitMs: number | null, what: string) {
  if (waitMs == null) return;
  const days = Math.max(1, Math.ceil(waitMs / (24 * 60 * 60_000)));
  throw new TRPCError({
    code: "TOO_MANY_REQUESTS",
    message: `You've reached this month's fair-use limit for ${what}. More in ${days} day${days === 1 ? "" : "s"}.`,
  });
}

/**
 * On-demand amenity lookups per agent: plenty for opening every category of
 * a few analyses, a ceiling on scripts (each miss is a paid search).
 */
const amenityLimiter = createRateLimiter("report:amenity-category", [
  { limit: 40, windowMs: 10 * 60_000 },
  { limit: 300, windowMs: 24 * 60 * 60_000 },
]);

/** AI rewrites per agent: generous for real use, a ceiling on runaway cost. */
const rewriteLimiter = createRateLimiter("report:rewrite", [
  { limit: 30, windowMs: 10 * 60_000 },
  { limit: 300, windowMs: 24 * 60 * 60_000 },
]);

/** Each video is an AI script plus a voiceover per scene. */
const videoLimiter = createRateLimiter("report:video", [
  { limit: 6, windowMs: 10 * 60_000 },
  { limit: 40, windowMs: 24 * 60 * 60_000 },
]);

/** Each export is a few minutes of a 4-vCPU machine. */
const renderLimiter = createRateLimiter("report:video-render", [
  { limit: 4, windowMs: 10 * 60_000 },
  { limit: 20, windowMs: 24 * 60 * 60_000 },
]);

function getVideoSection(report: { sections: { key: string; data: unknown }[] }) {
  const row = report.sections.find((s) => s.key === VIDEO_SECTION_KEY);
  const parsed = row ? videoSectionSchema.safeParse(row.data) : null;
  return parsed?.success ? parsed.data : null;
}

const jobKind = z.enum(Object.values(JOB_KINDS) as [JobKind, ...JobKind[]]);

export const reportRouter = createTRPCRouter({
  create: protectedProcedure
    .input(createReportInput)
    .mutation(({ ctx, input }) => startReport(ctx.userId, input)),

  /**
   * The agent's latest analysis of this address (any age), so the Single
   * form can offer to open it (free) before running a fresh one. Null when
   * they have none.
   */
  findExisting: protectedProcedure
    .input(createReportInput.pick({ address: true, placeId: true }))
    .query(async ({ ctx, input }) => {
      const report = await comparisonStore.findReusableReport(
        ctx.userId,
        input,
        null,
      );
      if (!report) return null;
      return {
        id: report.id,
        name: report.name,
        address: report.property?.formattedAddress ?? report.inputAddress,
        createdAt: report.createdAt,
      };
    }),

  /** Report history for the dashboard sidebar. */
  list: protectedProcedure.query(({ ctx }) =>
    reportStore.listForUser(ctx.userId),
  ),

  /** The analytics page for a time range: totals, activity, cities. */
  summary: protectedProcedure
    .input(z.object({ range: z.enum(ACTIVITY_RANGE_IDS).catch(DEFAULT_ACTIVITY_RANGE) }))
    .query(({ ctx, input }) => dashboardSummary(ctx.userId, input.range)),

  byId: protectedProcedure
    .input(z.object({ id: z.string().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      return report && forBrowser(report);
    }),

  /**
   * People who asked for this report's PDF from its share link (Pro). Not
   * on Pro: `pro: false` and no leads, for the upgrade prompt.
   */
  leads: protectedProcedure
    .input(z.object({ id: z.string().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const report = await db.report.findFirst({
        where: { id: input.id, userId: ctx.userId },
        select: { id: true },
      });
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      const pro = await hasSellerTools(ctx.userId);
      return { pro, leads: pro ? await leadsForReport(report.id) : [] };
    }),

  /** Sets a lead's follow-up status (new, interested, contacted). */
  setLeadStatus: protectedProcedure
    .input(
      z.object({
        leadId: z.string().min(1).max(100),
        status: z.enum(LEAD_STATUSES),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Only the agent who owns the lead's report can change it.
      const { count } = await db.reportLead.updateMany({
        where: { id: input.leadId, report: { userId: ctx.userId } },
        data: { status: input.status },
      });
      if (count === 0) throw new TRPCError({ code: "NOT_FOUND" });
      return { id: input.leadId, status: input.status };
    }),

  /**
   * The report's chat thread for the chat page: its chat id and messages,
   * plus a session token when the conversation exists, so the browser can
   * reconnect to an answer still being written (e.g. after a reload).
   */
  chatThread: protectedProcedure
    .input(z.object({ id: z.string().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      const thread = await reportStore.ensureChatThread(report.id);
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

  /** The agent's quick details: unit number plus inputs for the AI copy. */
  updateListing: protectedProcedure
    .input(listingInputSchema.extend({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });

      const { id, unitNumber, ...listing } = input;
      if ((report.property?.unitNumber ?? null) !== unitNumber) {
        const sources: IdentitySources = {
          unitNumber: { source: "agent", asOf: new Date().toISOString() },
        };
        await reportStore.saveIdentity(id, { unitNumber }, sources);
      }
      await reportStore.setSection(id, SECTION_KEYS.listing, listing);
      return { ok: true };
    }),

  /**
   * The agent's calculator inputs, autosaved from the Calculators tab. The
   * PDF's financial scenarios and the chat's calculator tools use them.
   * An empty object clears them (back to the defaults).
   */
  saveCalculators: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        inputs: savedCalculatorsSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findById(input.id);
      if (!report || report.userId !== ctx.userId) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      const savedAt = new Date().toISOString();
      await reportStore.setSection(input.id, SECTION_KEYS.calculators, {
        ...input.inputs,
        savedAt,
      });
      return { savedAt };
    }),

  /** The agent's sticky note on the property, autosaved as they type. */
  saveNotes: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        text: notesSchema.shape.text,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findById(input.id);
      if (!report || report.userId !== ctx.userId) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      const savedAt = new Date().toISOString();
      await reportStore.setSection(input.id, SECTION_KEYS.notes, {
        text: input.text,
        savedAt,
      });
      return { savedAt };
    }),

  /**
   * "Your take": the day they toured the home and their 1–5 stars. A field
   * left out stays as it is; null clears it.
   */
  setVisit: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        touredAt: z.iso.date().nullable().optional(),
        rating: z.number().int().min(1).max(5).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const found = await reportStore.setVisitForUser(input.id, ctx.userId, {
        // The day as picked, at noon UTC, so it reads the same day anywhere in Canada.
        ...(input.touredAt !== undefined && {
          touredAt: input.touredAt ? new Date(`${input.touredAt}T12:00:00Z`) : null,
        }),
        ...(input.rating !== undefined && { rating: input.rating }),
      });
      if (!found) throw new TRPCError({ code: "NOT_FOUND" });
      return { ok: true };
    }),

  /** The owner opened it: for "Recently opened" on the dashboard. */
  markOpened: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await reportStore.markOpenedForUser(input.id, ctx.userId);
      return { ok: true };
    }),

  /** Removes it from "Recently opened" (opening it again brings it back). */
  forgetOpened: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await reportStore.forgetOpenedForUser(input.id, ctx.userId);
      return { ok: true };
    }),

  /** Pins a report to the top of the sidebar (Pinned), or unpins it. */
  pin: protectedProcedure
    .input(z.object({ id: z.string().uuid(), pinned: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const pinnedAt = await reportStore.setPinnedForUser(
        input.id,
        ctx.userId,
        input.pinned,
      );
      if (pinnedAt === undefined) throw new TRPCError({ code: "NOT_FOUND" });
      return { id: input.id, pinnedAt };
    }),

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
      const ok = await reportStore.renameForUser(
        input.id,
        ctx.userId,
        input.name,
      );
      if (!ok) throw new TRPCError({ code: "NOT_FOUND" });
      return { id: input.id, name: input.name };
    }),

  /** Deletes a report and stops any of its background steps still running. */
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      await cancelReportRuns(report.jobs);
      const video = getVideoSection(report);
      const files = [
        ...(video?.audio?.map((c) => c.pathname) ?? []),
        ...(video?.render?.pathname ? [video.render.pathname] : []),
      ];
      await reportStore.deleteForUser(report.id, ctx.userId);
      // Best effort: the voiceover clips, MP4 and visitors' PDFs go with it.
      await Promise.all([deleteBlobs(files), deleteSharedPdfs(report.id)]);
      return { id: report.id };
    }),

  /** Rewrites used on a report and the plan's cap (`limit` null: unlimited). */
  rewriteAllowance: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      return getRewriteAllowance(ctx.userId, report.id);
    }),

  /** One-click rewrite or translation of a piece of generated copy. */
  rewriteCopy: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        text: z.string().trim().min(1).max(REWRITE_MAX_CHARS),
        action: z.enum(
          Object.keys(REWRITE_ACTIONS) as [RewriteAction, ...RewriteAction[]],
        ),
        language: z.enum(LANGUAGES).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      // Rewrites edit the Marketing and Playbook copy: Pro (unlimited).
      const allowance = await getRewriteAllowance(ctx.userId, report.id);
      if (allowance.left === 0) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Rewrites and translations are part of Pro.",
        });
      }
      // Abuse ceilings for everyone, Pro included.
      monthlyCeiling(await rewriteWait(ctx.userId), "rewrites");
      const limit = rewriteLimiter.check(ctx.userId);
      if (!limit.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `Too many rewrites. Try again in ${Math.ceil(limit.retryAfterMs / 60_000)} min.`,
        });
      }
      try {
        const result = await rewriteCopy(input);
        // Only a finished rewrite counts against the cap.
        await recordRewrite({ userId: ctx.userId, reportId: report.id });
        return result;
      } catch (error) {
        console.error("[report.rewriteCopy]", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't rewrite that right now. Try again shortly.",
        });
      }
    }),

  /** Writes (or rewrites) the map video's script and voiceover. */
  generateVideo: protectedProcedure
    .input(z.object({ id: z.string().uuid(), travelMode }))
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      await requireSellerTools(ctx.userId, "The map video");
      if (report.property?.latitude == null) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "The video needs the property's location first.",
        });
      }
      const video = getVideoSection(report);
      if (isVideoWorking(video)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "The video is already being made.",
        });
      }
      if (isRenderActive(video)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Wait for the MP4 export to finish before rewriting.",
        });
      }
      monthlyCeiling(
        await usageWait(ctx.userId, USAGE_KINDS.video, FAIR_USE.videosPer30Days),
        "map videos",
      );
      const limit = videoLimiter.check(ctx.userId);
      if (!limit.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `Too many videos. Try again in ${Math.ceil(limit.retryAfterMs / 60_000)} min.`,
        });
      }
      await queueReportVideo(report.id, input.travelMode);
      await recordUsage(ctx.userId, USAGE_KINDS.video);
      return { ok: true };
    }),

  /** Exports the current video to an MP4 (rendered in the background). */
  renderVideo: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      await requireSellerTools(ctx.userId, "The map video");
      const video = getVideoSection(report);
      if (!video?.script || video.status !== "ready") {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Create the video before exporting it.",
        });
      }
      if (!blobConfigured()) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Exporting needs file storage, which isn't set up yet.",
        });
      }
      if (isRenderActive(video)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "The MP4 is already being exported.",
        });
      }
      // Already exported for this script and this branding: just download.
      const brand = await brandingVersion(ctx.userId);
      const current = currentRender(video);
      if (current?.status === "ready" && current.brand === brand) {
        return { ok: true, ready: true };
      }
      monthlyCeiling(
        await usageWait(ctx.userId, USAGE_KINDS.videoRender, FAIR_USE.videoRendersPer30Days),
        "video exports",
      );
      const limit = renderLimiter.check(ctx.userId);
      if (!limit.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `Too many exports. Try again in ${Math.ceil(limit.retryAfterMs / 60_000)} min.`,
        });
      }
      await queueVideoRender(report.id, video, brand);
      await recordUsage(ctx.userId, USAGE_KINDS.videoRender);
      return { ok: true, ready: false };
    }),

  /**
   * Looks up an on-demand amenity category (laundromats, vets…) the first
   * time the agent opens it: borrowed from a nearby recent analysis when one
   * has it, otherwise one paid search. Owner only; share-link viewers see
   * what's been looked up.
   */
  loadAmenityCategory: protectedProcedure
    .input(z.object({ id: z.string().uuid(), category: z.enum(amenityCategoryIds) }))
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      const limit = amenityLimiter.check(ctx.userId);
      if (!limit.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `Too many lookups. Try again in ${Math.ceil(limit.retryAfterMs / 60_000)} min.`,
        });
      }
      try {
        return await loadAmenityCategory(report.id, input.category);
      } catch (error) {
        console.error("[report.loadAmenityCategory]", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't look those up right now. Try again shortly.",
        });
      }
    }),

  /** Re-runs one step: a failed section, or regenerating the AI copy. */
  rerunJob: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        kind: jobKind,
        /** Current travel mode: the AI copy is rewritten with it. */
        travelMode: travelMode.optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const report = await reportStore.findForUser(input.id, ctx.userId);
      if (!report) throw new TRPCError({ code: "NOT_FOUND" });
      const job = report.jobs.find((j) => j.kind === input.kind);
      if (job && (job.status === "queued" || job.status === "running")) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "That section is already being prepared.",
        });
      }
      if (input.kind === JOB_KINDS.ai && input.travelMode) {
        await reportStore.setSection(report.id, SECTION_KEYS.copySettings, {
          travelMode: input.travelMode,
        });
      }
      await queueReportJob(report.id, input.kind);
      return { ok: true };
    }),
});
