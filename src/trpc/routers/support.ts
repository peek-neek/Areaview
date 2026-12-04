import { currentUser } from "@clerk/nextjs/server";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { EmailNotConfigured, escapeHtml, sendEmail } from "@/server/email";
import { createTRPCRouter, protectedProcedure } from "../init";

export const SUPPORT_CATEGORIES = [
  "bug",
  "feature",
  "question",
  "billing",
  "other",
] as const;

const CATEGORY_LABELS: Record<(typeof SUPPORT_CATEGORIES)[number], string> = {
  bug: "Bug",
  feature: "Feature request",
  question: "Question",
  billing: "Billing",
  other: "Other",
};

export const supportRouter = createTRPCRouter({
  /** Emails a help request from the dashboard to the support inbox. */
  send: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(120),
        category: z.enum(SUPPORT_CATEGORIES),
        description: z.string().trim().min(10).max(5000),
        /** The page it was sent from, for context. */
        page: z.string().max(500).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const to = process.env.SUPPORT_EMAIL_TO;
      if (!to) {
        console.error("Help request: SUPPORT_EMAIL_TO is not set");
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Help requests aren't set up yet.",
        });
      }
      // The sender's account email, so a reply goes straight to them.
      const user = await currentUser();
      const email = user?.primaryEmailAddress?.emailAddress;
      const category = CATEGORY_LABELS[input.category];
      const firstLine = input.description.split("\n")[0].slice(0, 60);

      const details: [string, string][] = [
        ["Name", input.name],
        ["Email", email ?? "unknown"],
        ["Category", category],
        ["Page", input.page ?? "unknown"],
        ["User ID", ctx.userId],
      ];

      try {
        await sendEmail({
          to,
          replyTo: email,
          subject: `[${category}] ${firstLine}`,
          text: `${details.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${input.description}`,
          html: `<table style="font:14px sans-serif;border-collapse:collapse">${details
            .map(
              ([k, v]) =>
                `<tr><td style="padding:2px 12px 2px 0;color:#666">${k}</td><td>${escapeHtml(v)}</td></tr>`,
            )
            .join("")}</table><p style="font:14px sans-serif;white-space:pre-wrap">${escapeHtml(
            input.description,
          )}</p>`,
        });
      } catch (error) {
        console.error("Help request: email failed", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof EmailNotConfigured
              ? "Help requests aren't set up yet."
              : "We couldn't send your message.",
        });
      }
      return { ok: true };
    }),
});
