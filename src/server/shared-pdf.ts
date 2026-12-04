import "server-only";
import { createHash } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import { pdfSectionsForShare } from "@/lib/pdf-sections";
import type { ShareableTab } from "@/lib/report-share";
import type { TravelMode } from "@/lib/travel";
import { brandingVersion } from "./branding";
import { pdfBrand } from "./pdf/brand";
import { renderReportPdf } from "./pdf/render";
import { visibleSections } from "./report-share";
import { reportStore } from "./report-store";

// The PDF visitors get from a shared report. Building one takes seconds and
// pays Google for every photo, so it's built once per version of the report
// and kept in private Blob storage.

/** Changes whenever anything in the PDF could: the report, its data, the brand. */
function versionKey(
  report: NonNullable<Awaited<ReturnType<typeof reportStore.findWithDetails>>>,
  parts: string[],
) {
  const stamps = [
    report.updatedAt,
    report.property?.updatedAt,
    ...report.sections.map((s) => s.updatedAt),
  ]
    .filter((d): d is Date => d instanceof Date)
    .map((d) => d.getTime());
  return createHash("sha256")
    .update([report.id, Math.max(...stamps), ...parts].join("|"))
    .digest("hex")
    .slice(0, 32);
}

/**
 * The shared tabs as a PDF in the agent's branding. Only the shared tabs'
 * data reaches the renderer, so private sections can't leak into it.
 */
export async function getSharedPdf(args: {
  reportId: string;
  ownerId: string;
  tabs: ShareableTab[];
  mode: TravelMode;
}): Promise<{ pdf: Buffer; address: string } | null> {
  const report = await reportStore.findWithDetails(args.reportId);
  if (!report) return null;
  const address = report.property?.formattedAddress ?? report.inputAddress;
  const sections = pdfSectionsForShare(args.tabs);
  const key = versionKey(report, [
    [...sections].sort().join(","),
    args.mode,
    await brandingVersion(args.ownerId),
  ]);
  const pathname = `shared-pdf/${args.reportId}/${key}.pdf`;

  const cached = await get(pathname, { access: "private" }).catch(() => null);
  if (cached?.statusCode === 200) {
    return { pdf: Buffer.from(await new Response(cached.stream).arrayBuffer()), address };
  }

  const pdf = await renderReportPdf(
    { ...report, sections: visibleSections(report.sections, args.tabs) },
    args.mode,
    sections,
    await pdfBrand(args.ownerId),
  );
  // Saving is best effort: the visitor gets their PDF either way. Older
  // versions are of no use once the report has changed.
  await put(pathname, pdf, {
    access: "private",
    contentType: "application/pdf",
    addRandomSuffix: false,
    allowOverwrite: true,
  })
    .then(() => deleteSharedPdfs(args.reportId, pathname))
    .catch((error) => console.warn("[shared-pdf] couldn't cache", error));
  return { pdf, address };
}

/** Deletes the report's saved visitor PDFs (all, or all but `keep`). */
export async function deleteSharedPdfs(reportId: string, keep?: string) {
  try {
    const { blobs } = await list({ prefix: `shared-pdf/${reportId}/` });
    const old = blobs.map((b) => b.pathname).filter((p) => p !== keep);
    if (old.length > 0) await del(old);
  } catch (error) {
    console.warn("[shared-pdf] couldn't delete old PDFs", error);
  }
}
