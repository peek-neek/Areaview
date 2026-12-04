import { leadInputSchema } from "@/lib/lead-validation";
import { clientIp, fail, isBot, json, statusFor } from "@/server/lead-http";
import { leadContextForToken } from "@/server/lead-share";
import { LeadError, requestLeadCode } from "@/server/leads";

/**
 * Step 1 of the lead form on a shared report: checks the visitor's details,
 * saves them as a lead and sends a code by email or text.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/share/[token]/lead/code">,
) {
  if (await isBot()) return fail(403, "Request blocked.", "bot");
  const { token } = await params;
  const lead = await leadContextForToken(token);
  if (!lead.ok) return fail(lead.status, lead.error, "unavailable");

  const parsed = leadInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(400, issue?.message ?? "Check your details.", "invalid", String(issue?.path[0] ?? ""));
  }

  try {
    const result = await requestLeadCode({
      reportId: lead.context.reportId,
      agentName: lead.context.agentName,
      address: lead.context.address,
      ip: clientIp(request),
      userAgent: request.headers.get("user-agent"),
      input: parsed.data,
    });
    return json(result);
  } catch (error) {
    if (error instanceof LeadError) {
      return fail(
        statusFor(error.code),
        error.message,
        error.code,
        error.code === "invalid_email" ? "email" : undefined,
      );
    }
    console.error("[leads] code request failed", error);
    return fail(500, "Something went wrong. Try again.", "error");
  }
}
