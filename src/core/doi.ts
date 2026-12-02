const DOI = /10\.\d{4,9}\/[^\s"<>]+/;

/**
 * Removes punctuation that ends the sentence around a DOI but is not part of it. Bracket counts are taken
 * once and updated as characters are removed, so a long run of trailing brackets stays linear.
 */
function trimDoi(doi: string): string {
  let end = doi.length;
  const counts: Record<string, number> = { "(": 0, ")": 0, "[": 0, "]": 0 };
  for (const ch of doi) if (ch in counts) counts[ch] = (counts[ch] ?? 0) + 1;
  for (;;) {
    const last = doi[end - 1];
    if (last === undefined) return "";
    const pair = last === ")" ? "(" : last === "]" ? "[" : null;
    const unpaired = pair !== null && (counts[last] ?? 0) > (counts[pair] ?? 0);
    if (!".,;:".includes(last) && !unpaired) return doi.slice(0, end);
    if (last in counts) counts[last] = (counts[last] ?? 0) - 1;
    end -= 1;
  }
}

/** Finds a DOI written bare, after "doi:", or inside a doi.org link. */
export function extractDoi(entry: string): string | null {
  const match = DOI.exec(entry);
  if (!match) return null;
  // In a Markdown link "[10.1/x](https://doi.org/10.1/x)" the DOI ends at "](".
  const doi = match[0].split("](")[0] ?? match[0];
  return trimDoi(doi);
}
