import { findAuthorYearCitations, type Citation } from "./authorYear";
import type { CitationStyle, Claim, Reference } from "./types";

/** Words that end in a full stop without ending the sentence. */
const ABBREVIATIONS = new Set([
  "al",
  "e.g",
  "i.e",
  "cf",
  "vs",
  "approx",
  "ca",
  "fig",
  "figs",
  "eq",
  "eqs",
  "no",
  "vol",
  "p",
  "pp",
  "para",
  "ref",
  "refs",
  "dr",
  "prof",
  "mr",
  "mrs",
  "ms",
  "st",
  "jr",
  "sr",
  "mt",
  "dept",
  "univ",
  "inc",
  "ltd",
  "co",
  "corp",
  "assn",
  "ed",
  "eds",
  "est",
  "viz",
  "resp",
  "sec",
  "min",
  "hr",
  "hrs",
  "sp",
  "spp",
  "jan",
  "feb",
  "mar",
  "apr",
  "jun",
  "jul",
  "aug",
  "sep",
  "sept",
  "oct",
  "nov",
  "dec",
]);

// Only numeric citation syntax can be omitted from evidence after a stop.
// Bracketed prose may qualify the finding and must remain part of the sentence.
const MARKER_INNER = String.raw`\d+(?:\s*[-\u2013]\s*\d+)?(?:\s*,\s*\d+(?:\s*[-\u2013]\s*\d+)?)*`;
const MARKER_RUN = new RegExp(String.raw`^(?:\s*\[${MARKER_INNER}\])*`);
// What may follow the "]" of bracketed prose after a stop, as in "It rose. [but only in mice]."
const BRACKET_CLOSE = /\][.!?]?["')\u201D\u2019]*/y;

/** What follows a closing bracket, up to the end of its paragraph. */
interface AfterBracket {
  /** Just after the "]" and any stop and closing quotes right after it. */
  after: number;
  /** "end" when only whitespace follows, "opener" or "anywhere" for a following word that can open a
   * sentence (and, for "anywhere", looks the same inside one), "continues" for anything else. */
  next: "end" | "opener" | "anywhere" | "continues";
}

/**
 * The first index at or after a position where `needle` occurs, or -1, for positions that mostly move
 * forward: a search is reused while the position stays between where it started and what it found, so
 * the text is scanned once overall instead of once per position, without an index as large as the text.
 */
function forwardFinder(text: string, needle: string): (from: number) => number {
  let searchedFrom = Number.POSITIVE_INFINITY;
  let found = -1;
  return (from) => {
    const reusable = from >= searchedFrom && (found === -1 || from <= found);
    if (!reusable) {
      searchedFrom = from;
      found = text.indexOf(needle, from);
    }
    return found;
  };
}

/**
 * Finds the end of bracketed qualifications in one text (see `qualificationEnd`) in linear time overall
 * and constant extra memory, as sentence endings are visited from left to right. Where a bracket closes
 * is found by forward searches that are reused, so an unclosed bracket never rescans the paragraph, and
 * what follows a "]" is read once, because consecutive sentence endings can open brackets that all close
 * at the same "]".
 */
function qualificationReader(text: string): (from: number, pEnd: number) => number | null {
  const nextBracket = forwardFinder(text, "]");
  const nextLineBreak = forwardFinder(text, "\n");
  /** The first "]" or line break at or after a position, or the text's length if there is none. */
  function closeAt(from: number): number {
    const bracket = nextBracket(from);
    const lineBreak = nextLineBreak(from);
    return Math.min(bracket === -1 ? text.length : bracket, lineBreak === -1 ? text.length : lineBreak);
  }

  let lastClose = -1;
  let lastRead: AfterBracket = { after: 0, next: "continues" };
  function afterBracket(close: number, pEnd: number): AfterBracket {
    if (close !== lastClose) {
      BRACKET_CLOSE.lastIndex = close;
      const after = close + (BRACKET_CLOSE.exec(text)?.[0].length ?? 1);
      const rest = text.slice(after, pEnd);
      const word = /^\s+(\S+)/.exec(rest)?.[1];
      const next = /^\s*$/.test(rest)
        ? "end"
        : word === undefined || !startsASentence(word)
          ? "continues"
          : capitalisedAnywhere(word)
            ? "anywhere"
            : "opener";
      lastClose = close;
      lastRead = { after, next };
    }
    return lastRead;
  }

  return (from, pEnd) => qualificationEnd(text, closeAt, afterBracket, from, pEnd);
}

/**
 * The end of a bracketed qualification that starts at `from`, or null. Bracketed prose belongs to the
 * sentence before it when nothing of its own sentence follows: the paragraph ends, or a new sentence
 * starts. Then a quote of that sentence must include it. "[Table 1] shows the data." goes on after the
 * bracket, so it opens the next sentence instead.
 *
 * A word that is capitalised anywhere in a sentence, such as "COVID-19", "mRNA" or "40", does not show
 * that a new sentence starts, so after such a word a bracket that can itself open a sentence, as in
 * "[Table 1] COVID-19 cases declined.", opens the next sentence. Bracketed prose that starts in lower
 * case, as in "[but only in mice]", cannot open a sentence, so it stays with the sentence before it.
 * Proper nouns cannot be told apart from ordinary capitalised words here, so "[Table 1] Smith found"
 * keeps the bracket with the sentence before it.
 */
function qualificationEnd(
  text: string,
  closeAt: (from: number) => number,
  afterBracket: (close: number, pEnd: number) => AfterBracket,
  from: number,
  pEnd: number,
): number | null {
  let open = from;
  while (open < pEnd && /\s/.test(text[open] ?? "")) open += 1;
  if (text[open] !== "[") return null;
  const close = closeAt(open + 1);
  if (close >= pEnd || text[close] !== "]") return null;
  const { after, next } = afterBracket(close, pEnd);
  if (next === "end" || next === "opener") return after;
  if (next === "continues") return null;
  const opensASentence = /^["'(\u201C\u2018]*[\p{Lu}\p{N}]/u.test(text.slice(open + 1, close));
  return opensASentence ? null : after;
}

/**
 * Whether a word looks the same at the start of a sentence as inside one: a number, a Greek letter, an
 * acronym such as "COVID-19" or "US", or a lower-case word with a capital or digit inside such as "mRNA".
 */
function capitalisedAnywhere(word: string): boolean {
  return /^["'(\u201C\u2018]*(?:\p{N}|\p{Script=Greek}|\p{Ll}+[\p{Lu}\p{N}]|\p{Lu}[\p{Lu}\p{N}])/u.test(word);
}

/**
 * Whether the full stop at `stop` ends an abbreviation. Only the word right before the stop is read, a
 * letter followed by letters and full stops, never text before `start`, so that a long run of
 * abbreviations stays linear.
 */
function isAbbreviation(text: string, start: number, stop: number): boolean {
  let from = stop;
  while (from > start && /[A-Za-z.]/.test(text[from - 1] ?? "")) from -= 1;
  while (from < stop && text[from] === ".") from += 1;
  const word = text.slice(from, stop);
  if (!word) return false;
  // A single capital letter is an initial, as in "J. Doe".
  if (/^[A-Z]$/.test(word)) return true;
  // Short letter groups joined by full stops: "J.A", "U.S", "Ph.D", "e.g".
  if (/^(?:[A-Za-z]{1,3}\.)+[A-Za-z]{1,3}$/.test(word)) return true;
  return ABBREVIATIONS.has(word.toLowerCase());
}

/**
 * Whether a word can open a sentence: a capital (any script), a digit, an
 * opening quote or bracket, a Greek letter as in "\u03B2-blockers", or a
 * lower-case word with a capital or digit inside, as in "mRNA" or "p53".
 */
function startsASentence(word: string): boolean {
  return /^(?:[\p{Lu}\p{N}"'([\u201C\u2018]|\p{Script=Greek}|\p{Ll}+[\p{Lu}\p{N}])/u.test(word);
}

/** The paragraphs of a text as [start, end] offsets, split at blank lines, found as they are needed. */
function* paragraphRanges(text: string): Generator<[number, number]> {
  let from = 0;
  for (const sep of text.matchAll(/\n\s*\n/g)) {
    yield [from, sep.index];
    from = sep.index + sep[0].length;
  }
  yield [from, text.length];
}

/** One sentence's offsets in the text it came from. */
export interface SentenceSpan {
  start: number;
  /** Just after the closing punctuation and quotes, before any citation markers. */
  stop: number;
  /** Just after any citation markers that follow the sentence. */
  end: number;
}

function trimmedSpan(text: string, start: number, stop: number, end: number): SentenceSpan | null {
  let s = start;
  let e = end;
  while (s < e && /\s/.test(text[s] ?? "")) s += 1;
  while (e > s && /\s/.test(text[e - 1] ?? "")) e -= 1;
  if (s >= e) return null;
  return { start: s, stop: Math.min(Math.max(stop, s), e), end: e };
}

/**
 * Rule-based sentence splitter that keeps offsets. A sentence ends at ".",
 * "!" or "?" (plus any closing quotes and any citation markers after it)
 * when whitespace and then a capital letter, digit, quote, or bracket follow,
 * unless the full stop ends an abbreviation such as "e.g." or an initial.
 * A blank line always ends a sentence.
 *
 * With `until`, only the sentences that end at or before it are returned, exactly as in the result for
 * the whole text. Splitting stops at the first character at or after `until` that is not whitespace, but the
 * text after `until` is still read in two ways, each once and in linear time: the search for the blank
 * line that ends the paragraph containing `until` runs to that blank line or the end of the text,
 * because a sentence's end depends on where its paragraph ends; and deciding a sentence ending just
 * before `until` reads the quotes, markers, bracket and word that follow it.
 */
export function sentenceSpans(text: string, until = Number.POSITIVE_INFINITY): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  const qualificationAt = qualificationReader(text);

  for (const [pStart, pEnd] of paragraphRanges(text)) {
    // Every sentence still to come starts here or later, so it ends past the limit.
    if (pStart >= until) return spans;
    let start = pStart;
    let i = pStart;
    // The stop and end of the latest sentence ending scanned since `start`, so that the paragraph's final
    // sentence gets the same stop as any other sentence, after a qualification and before its markers.
    let pending: { stop: number; end: number } | null = null;
    while (i < pEnd) {
      const ch = text[i];
      // A sentence still to come ends after this character, so past the limit.
      if (i >= until && !/\s/.test(ch ?? "")) return spans;
      if (ch === "." || ch === "!" || ch === "?") {
        let stop = i + 1;
        while (stop < pEnd && "\"')\u201D\u2019".includes(text[stop] ?? "")) stop += 1;
        let end = stop + (MARKER_RUN.exec(text.slice(stop, pEnd))?.[0].length ?? 0);
        // A bracketed qualification is part of the sentence, so the sentence stops after it; numeric
        // markers may still follow.
        const qualified = qualificationAt(end, pEnd);
        if (qualified !== null) {
          stop = qualified;
          end = qualified + (MARKER_RUN.exec(text.slice(qualified, pEnd))?.[0].length ?? 0);
        }
        const next = /^\s+(\S+)/.exec(text.slice(end, pEnd))?.[1];
        const boundary =
          next !== undefined &&
          startsASentence(next) &&
          // The last full stop of an ellipsis does not end a sentence.
          !(ch === "." && text[i - 1] === ".") &&
          !(ch === "." && isAbbreviation(text, start, i));
        if (boundary) {
          const span = trimmedSpan(text, start, stop, end);
          if (span && span.end > until) return spans;
          if (span) spans.push(span);
          start = end;
          pending = null;
        } else {
          pending = { stop, end };
        }
        i = end;
      } else {
        i += 1;
      }
    }
    const last = trimmedSpan(text, start, pEnd, pEnd);
    if (last) {
      // A final sentence keeps its own stop when nothing but whitespace follows its last ending.
      if (pending !== null && /^\s*$/.test(text.slice(pending.end, pEnd))) {
        last.stop = Math.min(Math.max(pending.stop, last.start), last.end);
      }
      if (last.end > until) return spans;
      spans.push(last);
    }
  }
  return spans;
}

/** The sentences of a text, each with its whitespace collapsed. */
export function splitSentences(text: string): string[] {
  return sentenceSpans(text).map((span) => text.slice(span.start, span.end).replace(/\s+/g, " "));
}

const MARKER = new RegExp(String.raw`\s*\[(${MARKER_INNER})\]`, "g");
const MAX_RANGE = 50;

/** Expands "1, 3-5" into [1, 3, 4, 5], or null if any part is malformed. */
function expandMarker(inner: string): number[] | null {
  const out: number[] = [];
  for (const part of inner.split(",")) {
    const [a, b] = part.split(/[-\u2013]/).map((s) => Number(s.trim()));
    // Safe integers only: past 2^53, n += 1 no longer changes n and the loop never ends.
    if (a === undefined || !Number.isSafeInteger(a)) return null;
    if (b === undefined) {
      out.push(a);
      continue;
    }
    if (!Number.isSafeInteger(b) || b < a || b - a > MAX_RANGE) return null;
    for (let n = a; n <= b; n += 1) out.push(n);
  }
  return out;
}

/** Numbers this large in brackets are years or other figures, not reference numbers. */
const LARGEST_REFERENCE_NUMBER = 999;

/**
 * Finds numeric bracket citations. A bracket counts when at least one of its
 * numbers is a known reference; its other numbers are reported as unresolved,
 * as are brackets of small numbers that match nothing. Brackets of large
 * numbers such as "[2019]" are left in the text.
 */
export function findNumericCitations(
  sentence: string,
  knownRefs: ReadonlySet<number>,
): { citations: Citation[]; unresolved: string[] } {
  const citations: Citation[] = [];
  const unresolved: string[] = [];
  for (const match of sentence.matchAll(MARKER)) {
    const numbers = expandMarker(match[1] ?? "");
    if (!numbers || numbers.length === 0) continue;
    const known = [...new Set(numbers.filter((n) => knownRefs.has(n)))].sort((a, b) => a - b);
    for (const n of numbers) {
      if (!knownRefs.has(n) && n <= LARGEST_REFERENCE_NUMBER) unresolved.push(`[${n}]`);
    }
    if (known.length === 0) continue;
    citations.push({
      start: match.index,
      end: match.index + match[0].length,
      refs: known,
      narrative: false,
    });
  }
  return { citations, unresolved };
}

function tidy(text: string): string {
  return text.replace(/\s+([.,;:!?])/g, "$1").replace(/\s+/g, " ").trim();
}

/** Removes the given citation spans from a sentence. */
function removeSpans(sentence: string, spans: readonly Citation[]): string {
  let out = "";
  let at = 0;
  for (const span of spans) {
    out += sentence.slice(at, span.start);
    at = span.end;
  }
  return out + sentence.slice(at);
}

/** Numeric citations removed from a sentence, kept for the marker grammar tests. */
export function parseMarkers(
  sentence: string,
  knownRefs: ReadonlySet<number>,
): { refs: number[]; text: string } {
  const { citations } = findNumericCitations(sentence, knownRefs);
  return {
    refs: [...new Set(citations.flatMap((c) => c.refs))].sort((a, b) => a - b),
    text: tidy(removeSpans(sentence, citations)),
  };
}

/** Builds the claim list: every sentence with at least one resolved citation. */
export function extractClaims(
  body: string,
  style: CitationStyle,
  references: readonly Reference[],
): { claims: Claim[]; uncited: string[]; unresolved: string[] } {
  const known = new Set(references.map((r) => r.number));
  const claims: Claim[] = [];
  const uncited: string[] = [];
  const unresolved: string[] = [];
  for (const sentence of splitSentences(body)) {
    const found =
      style === "numeric"
        ? findNumericCitations(sentence, known)
        : findAuthorYearCitations(sentence, references);
    const citations: Citation[] = found.citations;
    unresolved.push(...found.unresolved);
    if (citations.length === 0) {
      uncited.push(sentence);
      continue;
    }
    const text = tidy(removeSpans(sentence, citations.filter((c) => !c.narrative)));
    claims.push({
      id: `c${claims.length + 1}`,
      text,
      sentence,
      bareText: tidy(removeSpans(sentence, citations)),
      refs: [...new Set(citations.flatMap((c) => c.refs))].sort((a, b) => a - b),
      unresolved: [...new Set(found.unresolved)],
    });
  }
  return { claims, uncited, unresolved: [...new Set(unresolved)] };
}
