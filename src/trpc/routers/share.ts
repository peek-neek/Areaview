import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  ALL_SHAREABLE_TABS,
  type ShareableTab,
  shareSettingsSchema,
} from "@/lib/report-share";
import { brandingFor } from "@/server/branding";
import { hasSellerTools } from "@/server/entitlements";
import { reportStore } from "@/server/report-store";
import { getShare, saveShare, stopSharing } from "@/server/report-share";
import { createTRPCRouter, protectedProcedure } from "../init";

const reportInput = z.object({ reportId: z.string().uuid() });

/** The report, if it's the signed-in agent's. */
async function ownReport(reportId: string, userId: string) {
  const report = await reportStore.findForUser(reportId, userId);
  if (!report) throw new TRPCError({ code: "NOT_FOUND" });
  return report;
}

const view = (share: Awaited<ReturnType<typeof getShare>>) =>
  share && {
    token: share.token,
    access: share.access,
    emails: share.emails,
    tabs: share.tabs.filter((t): t is ShareableTab =>
      (ALL_SHAREABLE_TABS as string[]).includes(t),
    ),
    listingUrl: share.listingUrl,
  };

/** The owner's side of share links (the shared page is /share/[token]). */
export const shareRouter = createTRPCRouter({
  /** The report's link and who can open it; null when it isn't shared. */
  get: protectedProcedure.input(reportInput).query(async ({ ctx, input }) => {
    await ownReport(input.reportId, ctx.userId);
    return view(await getShare(input.reportId));
  }),

  /**
   * Whether this agent's links collect leads (Pro with branding): buyers then
   * see the preview tabs until they confirm an email or phone.
   */
  collectsLeads: protectedProcedure.query(async ({ ctx }) => {
    const branding = await brandingFor(ctx.userId, (pathname) => pathname);
    return branding.kind === "agent";
  }),

  /**
   * Creates the link, or changes who can open it (the link stays the same).
   * Share links are Pro; links made before (or before a downgrade) keep
   * working, and anyone can still stop one.
   */
  save: protectedProcedure
    .input(reportInput.extend(shareSettingsSchema.shape))
    .mutation(async ({ ctx, input }) => {
      await ownReport(input.reportId, ctx.userId);
      if (!(await hasSellerTools(ctx.userId))) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Share links are part of Pro.",
        });
      }
      if (input.access === "restricted" && input.emails.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Add at least one email, or let anyone with the link view it.",
        });
      }
      return view(
        await saveShare(input.reportId, {
          access: input.access,
          emails: input.emails,
          tabs: input.tabs,
          listingUrl: input.listingUrl,
        }),
      )!;
    }),

  /** Turns the link off: anyone who has it can no longer open the report. */
  stop: protectedProcedure.input(reportInput).mutation(async ({ ctx, input }) => {
    await ownReport(input.reportId, ctx.userId);
    await stopSharing(input.reportId);
    return { ok: true };
  }),
});
