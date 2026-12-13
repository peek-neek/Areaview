/** Lower case, accents off (Montréal → montreal), so typing is forgiving. */
export function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Whether every word of `query` appears somewhere in `text`. */
export function matchesQuery(text: string, query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize(text);
  return words.every((w) => haystack.includes(w));
}

/**
 * Items matching `query`, best first: an item whose first field (its name)
 * holds every word beats one matched by its second field, and so on; an
 * item matched only across fields comes last. Ties keep their order.
 */
export function rankMatches<T>(items: readonly T[], fields: (item: T) => string[], query: string) {
  const scored = items.flatMap((item, order) => {
    const f = fields(item);
    if (!matchesQuery(f.join(" "), query)) return [];
    const first = f.findIndex((field) => matchesQuery(field, query));
    return [{ item, order, score: first === -1 ? f.length : first }];
  });
  return scored.sort((a, b) => a.score - b.score || a.order - b.order).map((s) => s.item);
}
