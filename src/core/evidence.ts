import { sentenceSpans, type SentenceSpan } from "./claims";

/** A quoted piece of evidence must be at least this long after normalisation. */
export const MIN_EVIDENCE_LENGTH = 20;

// Hyphen, non-breaking hyphen, figure dash, en dash, em dash, horizontal bar,
// minus sign, small and full-width hyphen-minus.
const DASHES = /[\u2010\u2011\u2012\u2013\u2014\u2015\u2212\uFE63\uFF0D]/g;
const DOUBLE_QUOTES = /[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g;
const SINGLE_QUOTES = /[\u2018\u2019\u201A\u201B]/g;
// Soft hyphen, zero-width space, joiners, word joiner, byte order mark.
const INVISIBLE = /\u00AD|\u200B|\u200C|\u200D|\u2060|\uFEFF/g;
const LIGATURES: Record<string, string> = {
  "\uFB00": "ff",
  "\uFB01": "fi",
  "\uFB02": "fl",
  "\uFB03": "ffi",
  "\uFB04": "ffl",
  "\uFB05": "st",
  "\uFB06": "st",
};

/**
 * The only normalisation allowed before matching: NFC (not NFKC, which would
 * turn a superscript 10\u2076 into 106), ligatures expanded, invisible characters
 * removed, straight quotes, plain hyphens, and single spaces. Case is kept.
 */
export function normalizeForMatch(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\uFB00-\uFB06]/g, (ch) => LIGATURES[ch] ?? ch)
    .replace(INVISIBLE, "")
    .replace(DOUBLE_QUOTES, '"')
    .replace(SINGLE_QUOTES, "'")
    .replace(DASHES, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export type EvidenceCheck =
  | { ok: true; before: string; after: string }
  | { ok: false; reason: "too_short" | "not_found" | "not_full_sentence" };

function stripOuterQuotes(quote: string): string {
  const m = /^"(.*)"$/s.exec(quote);
  return m?.[1]?.trim() ?? quote;
}

/**
 * True only when the quote is one or more whole sentences that occur
 * literally in the source after normalizeForMatch on both sides. A fragment
 * of a sentence is rejected, because a fragment can drop a negation or a
 * qualifier. On success, also returns the sentences just before and after.
 */
export function checkEvidence(quote: string, source: string): EvidenceCheck {
  const normalized = normalizeForMatch(quote);
  const unwrapped = stripOuterQuotes(normalized);
  // The pair of quotation marks around the whole quote is ignored when measuring it, and a too-short quote
  // is rejected before any work on the source, because the reply controls the quote and preparing a large
  // source is the costly part.
  if (unwrapped.length < MIN_EVIDENCE_LENGTH) return { ok: false, reason: "too_short" };
  const prepared = prepareSource(source);
  const unchanged = checkNormalizedEvidence(normalized, prepared);
  if (unchanged.ok) return unchanged;
  // Source quotation marks are evidence too. Only retry without a wrapper
  // after the literal quote fails the same whole-sentence checks.
  return unwrapped === normalized ? unchanged : checkNormalizedEvidence(unwrapped, prepared);
}

/** A source's sentences, indexed by where they start and end. */
interface SentenceIndex {
  spans: SentenceSpan[];
  /** The first sentence that starts at each offset. */
  startsAt: Map<number, number>;
  /** The first sentence that stops, or ends after its citation markers, at each offset. */
  endsAt: Map<number, number>;
}

/** A source in match form; its sentences are split and indexed only once a quote is found in it. */
interface PreparedSource {
  text: string;
  sentences: () => SentenceIndex;
}

function prepareSource(source: string): PreparedSource {
  // One match string with single spaces everywhere, the same form as the
  // quote, so a quote may run across a paragraph break. Sentence spans are
  // found per paragraph and shifted into it, so a paragraph break (after a
  // heading, say) still ends a sentence.
  const paragraphs = source
    .split(/\n\s*\n/)
    .map(normalizeForMatch)
    .filter((p) => p !== "");
  const text = paragraphs.join(" ");
  let index: SentenceIndex | null = null;
  const sentences = (): SentenceIndex => {
    if (index !== null) return index;
    const spans: SentenceSpan[] = [];
    let offset = 0;
    for (const paragraph of paragraphs) {
      for (const span of sentenceSpans(paragraph)) {
        spans.push({ start: span.start + offset, stop: span.stop + offset, end: span.end + offset });
      }
      offset += paragraph.length + 1;
    }
    // Built once, so each occurrence of a quote is checked in constant time instead of by a search of
    // every sentence, which made a quote that occurs many times quadratic.
    const startsAt = new Map<number, number>();
    const endsAt = new Map<number, number>();
    spans.forEach((span, k) => {
      if (!startsAt.has(span.start)) startsAt.set(span.start, k);
      for (const at of [span.stop, span.end]) if (!endsAt.has(at)) endsAt.set(at, k);
    });
    index = { spans, startsAt, endsAt };
    return index;
  };
  return { text, sentences };
}

/** Checks a quote of at least MIN_EVIDENCE_LENGTH characters in match form. */
function checkNormalizedEvidence(q: string, source: PreparedSource): EvidenceCheck {
  const s = source.text;
  const firstAt = s.indexOf(q);
  if (firstAt === -1) return { ok: false, reason: "not_found" };
  const { spans, startsAt, endsAt } = source.sentences();
  const sentence = (k: number) => {
    const span = spans[k];
    return span ? s.slice(span.start, span.end) : "";
  };
  for (let at = firstAt; at !== -1; at = s.indexOf(q, at + 1)) {
    // The quote must start where a sentence starts and end where a sentence
    // ends (with or without the citation markers after it), using the same
    // abbreviation-aware splitter as the claims, so "e.g." is never a boundary.
    const first = startsAt.get(at) ?? -1;
    const last = endsAt.get(at + q.length) ?? -1;
    if (first !== -1 && last >= first) {
      return { ok: true, before: sentence(first - 1), after: sentence(last + 1) };
    }
  }
  return { ok: false, reason: "not_full_sentence" };
}
