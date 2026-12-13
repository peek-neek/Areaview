import { auth } from "@clerk/nextjs/server";
import { parsePdfSections, withoutSellerSections } from "@/lib/pdf-sections";
import { parseTravelMode } from "@/lib/travel";
import { pdfBrand } from "@/server/pdf/brand";
import { pdfFileName, renderReportPdf } from "@/server/pdf/render";
import { hasSellerTools } from "@/server/entitlements";
import { reportStore } from "@/server/report-store";

// Fetching photos and maps, then laying out every page, takes a few seconds.
export const maxDuration = 60;

/** The report as a PDF file (?mode= picks the travel mode of the AI copy). */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/reports/[reportId]/pdf">,
) {
  const { userId } = await auth();
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const { reportId } = await params;
  const report = await reportStore.findForUser(reportId, userId);
  if (!report) return new Response("Not found", { status: 404 });

  const query = new URL(request.url).searchParams;
  const mode = parseTravelMode(query.get("mode"));
  // ?sections=a,b,c: only those (the download dialog); absent: everything.
  const chosen = parsePdfSections(query.get("sections"));
  // Marketing, campaign and playbook are Pro: left out without it (copy
  // written while on Pro stays saved, but isn't printed).
  const seller = await hasSellerTools(userId);
  const sections = seller ? chosen : withoutSellerSections(chosen);
  // ?theme=dark: dark pages and maps (the agent's app is in dark mode).
  const theme = query.get("theme") === "dark" ? "dark" : "light";
  if (sections?.size === 0) {
    return new Response("Choose at least one section", { status: 400 });
  }
  try {
    const pdf = await renderReportPdf(
      report,
      mode,
      sections,
      await pdfBrand(userId),
      theme,
      seller,
    );
    const street = (
      report.property?.formattedAddress ?? report.inputAddress
    ).split(",")[0];
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdfFileName(street)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[pdf]", error);
    return new Response("Couldn't create the PDF", { status: 500 });
  }
}
