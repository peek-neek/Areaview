import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { site } from "@/components/globals/homepage/content";
import { fail, isBot, json, statusFor } from "@/server/lead-http";
import { leadContextForToken } from "@/server/lead-share";
import {
  emailDownloadLink,
  LeadError,
  notifyAgentOfLead,
  verifyLeadCode,
} from "@/server/leads";
import { db } from "@/server/db";
import { addUnlock, UNLOCK_COOKIE } from "@/lib/report-share";

const bodySchema = z.object({
  leadId: z.string().uuid(),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

/**
 * Step 2: checks the code. Right: the PDF link, which is also emailed to the
 * visitor, the link's locked tabs open in this browser, and the agent hears
 * about their new lead.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/share/[token]/lead/verify">,
) {
  if (await isBot()) return fail(403, "Request blocked.", "bot");
  const { token } = await params;
  const lead = await leadContextForToken(token);
  if (!lead.ok) return fail(lead.status, lead.error, "unavailable");

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, parsed.error.issues[0]?.message ?? "Enter the 6-digit code.", "invalid", "code");
  }

  try {
    const { downloadToken, firstVerification, tourRequested } = await verifyLeadCode({
      reportId: lead.context.reportId,
      ...parsed.data,
    });
    const downloadPath = `/api/share/pdf/${downloadToken}`;
    // Opens the locked tabs for this browser (each page load re-checks it).
    const jar = await cookies();
    jar.set(UNLOCK_COOKIE, addUnlock(jar.get(UNLOCK_COOKIE)?.value, token, downloadToken), {
      httpOnly: true,
      sameSite: "lax",
      secure: new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    const { context } = lead;
    // A returning visitor's tour request still reaches the agent; the PDF
    // link only goes out the first time.
    if (tourRequested && !firstVerification) {
      after(() =>
        notifyAgentOfLead({
          leadId: parsed.data.leadId,
          ownerId: context.ownerId,
          address: context.address,
          leadsUrl: `${site.url}/reports/${context.reportId}?tab=leads`,
          tour: true,
        }),
      );
    }
    if (firstVerification) {
      after(async () => {
        const row = await db.reportLead.findUnique({
          where: { id: parsed.data.leadId },
          select: { email: true },
        });
        await Promise.all([
          notifyAgentOfLead({
            leadId: parsed.data.leadId,
            ownerId: context.ownerId,
            address: context.address,
            leadsUrl: `${site.url}/reports/${context.reportId}?tab=leads`,
            tour: tourRequested,
          }),
          row &&
            emailDownloadLink({
              to: row.email,
              agentName: context.agentName,
              address: context.address,
              url: `${site.url}${downloadPath}?via=email`,
            }).catch((error) => console.error("[leads] link email failed", error)),
        ]);
      });
    }
    return json({ downloadUrl: downloadPath });
  } catch (error) {
    if (error instanceof LeadError) {
      return fail(statusFor(error.code), error.message, error.code, "code");
    }
    console.error("[leads] verify failed", error);
    return fail(500, "Something went wrong. Try again.", "error");
  }
}
