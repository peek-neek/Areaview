// The showing toolkit's "proof" is meant to be a fact quoted from the fact
// sheet, but the model sometimes pastes the raw fragment instead
// ("calculatedFor": "…"; {"to":"…","drive":"55 min"}). Show it as labelled
// values, keeping every value: "Calculated for: … · To: … · Drive: 55 min".

/** "calculatedFor" → "Calculated for", "walk_minutes" → "Walk minutes". */
function label(key: string) {
  const words = key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A "key": value pair, the value a quoted string, number, boolean or null. */
const PAIR = /"([^"]+)"\s*:\s*("((?:[^"\\]|\\.)*)"|-?\d+(?:\.\d+)?|true|false|null)/g;

export function readableProof(text: string): string {
  if (!PAIR.test(text)) return text;
  PAIR.lastIndex = 0;
  return text
    .replace(PAIR, (_, key: string, raw: string, quoted?: string) => `\u0000${label(key)}: ${quoted ?? raw}\u0000`)
    .replace(/[{}[\]]/g, "")
    // Separators between pairs (commas, semicolons, spaces) become one " · ".
    .replace(/\u0000[\s,;]*\u0000/g, " · ")
    .replace(/\u0000/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
