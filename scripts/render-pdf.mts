// Renders a report's PDF to a local file, for checking the PDF layout
// without signing in or running the dev server.
//
//   npx tsx --env-file=.env scripts/render-pdf.mts [reportId] [out.pdf]
//
// With no id, picks the newest single-property report that has the most
// sections. Uses Areaview branding and every section.
import { writeFileSync } from "node:fs";
import { db } from "../src/server/db";
import { renderReportPdf } from "../src/server/pdf/render";
import { reportStore } from "../src/server/report-store";

const [idArg, outArg] = process.argv.slice(2);

// Newest single-property reports first; without an id, the one with the
// most sections (the fullest PDF).
const candidates = await db.report.findMany({
  where: idArg ? { id: idArg } : { mode: "single", property: { isNot: null } },
  orderBy: { createdAt: "desc" },
  take: 40,
  select: { id: true, userId: true, _count: { select: { sections: true } } },
});
const pick = candidates.sort((a, b) => b._count.sections - a._count.sections)[0];
const report = pick ? await reportStore.findForUser(pick.id, pick.userId) : null;

if (!report) {
  console.error("No report found");
  process.exit(1);
}

const started = Date.now();
const pdf = await renderReportPdf(report, "walk");
const out = outArg ?? "report.pdf";
writeFileSync(out, pdf);
console.log(
  `${report.id} · ${report.property?.formattedAddress ?? report.inputAddress} · ${report.sections.length} sections → ${out} (${Math.round(pdf.length / 1024)} KB, ${Date.now() - started} ms)`,
);
await db.$disconnect();
