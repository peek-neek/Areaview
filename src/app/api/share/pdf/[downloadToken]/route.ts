import { cookies } from "next/headers";
import { parseTravelMode, TRAVEL_MODE_COOKIE } from "@/lib/travel";
import { leadContextForReport } from "@/server/lead-share";
import { leadForDownload } from "@/server/leads";
import { pdfFileName } from "@/server/pdf/render";
import { getSharedPdf } from "@/server/shared-pdf";

// Building the PDF the first time takes a few seconds (then it's cached).
export const maxDuration = 60;

/**
 * A verified lead's PDF of a shared report. Works for 7 days, and only while
 * the report is still shared and its agent still on Pro.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/share/pdf/[downloadToken]">,
) {
  const { downloadToken } = await params;
  const viaEmail = new URL(request.url).searchParams.get("via") === "email";
  const lead = await leadForDownload(downloadToken, viaEmail);
  if (!lead) return new Response("This link has expired. Ask for the analysis again.", { status: 404 });

  const context = await leadContextForReport(lead.reportId);
  if (!context.ok) return new Response(context.error, { status: context.status });

  const mode = parseTravelMode((await cookies()).get(TRAVEL_MODE_COOKIE)?.value);
  try {
    const result = await getSharedPdf({
      reportId: lead.reportId,
      ownerId: context.context.ownerId,
      tabs: context.context.tabs,
      mode,
    });
    if (!result) return new Response("This analysis no longer exists.", { status: 404 });
    return new Response(new Uint8Array(result.pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdfFileName(result.address.split(",")[0])}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[shared-pdf]", error);
    return new Response("Couldn't create the PDF. Try again in a moment.", { status: 500 });
  }
}
