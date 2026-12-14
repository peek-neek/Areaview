// Builds src/server/datasets/bc-fsa.json: BC Foundation Skills Assessment
// results for each BC public school in CanadaSchool. Run after a new FSA
// year is published (each fall) or a new ODEF release, then commit the
// JSON. No database writes.
//
//   npm run data:bc-fsa
//
// Source and method: src/server/datasets/bc-fsa.ts.
import { writeFileSync } from "node:fs";
import { buildFsa, FSA_ENCODING, FSA_SOURCE_URL } from "../src/server/datasets/bc-fsa";
import { CSV_NAME, downloadCsv, SOURCE_URL } from "../src/server/datasets/canada-schools";
import { parseCsvRecords } from "../src/server/csv";

const OUT = new URL("../src/server/datasets/bc-fsa.json", import.meta.url);

const res = await fetch(FSA_SOURCE_URL, { signal: AbortSignal.timeout(120_000) });
if (!res.ok) throw new Error(`FSA download failed: HTTP ${res.status}`);
const fsa = parseCsvRecords(new TextDecoder(FSA_ENCODING).decode(await res.arrayBuffer()));
const odef = parseCsvRecords(await downloadCsv(SOURCE_URL, CSV_NAME, "utf-8"));

const { dataset, schoolsInFile, withoutResults, unmatched } = buildFsa(fsa, odef);
writeFileSync(OUT, `${JSON.stringify(dataset)}\n`);
console.log(
  `FSA ${dataset.year}: ${Object.keys(dataset.schools).length} school records from ${schoolsInFile} public schools ` +
    `(${withoutResults} with every result masked, ${unmatched} not in Statistics Canada's list: mostly online programs). ` +
    `BC public: ${JSON.stringify(dataset.provincialAverage)}, ${dataset.participation}% wrote.`,
);
