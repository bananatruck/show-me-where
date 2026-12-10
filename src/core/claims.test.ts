import { describe, expect, it } from "vitest";
import { parseAuthorYearReferences } from "./authorYear";
import { extractClaims, parseMarkers, sentenceSpans, splitSentences } from "./claims";
import type { Reference } from "./types";

describe("splitSentences", () => {
  it("splits on sentence-ending punctuation followed by a capital", () => {
    expect(splitSentences("One is here. Two is here! Three? Four.")).toEqual([
      "One is here.",
      "Two is here!",
      "Three?",
      "Four.",
    ]);
  });

  it("does not split after common abbreviations or initials", () => {
    expect(
      splitSentences("Smith et al. Found it, e.g. In mice. Prof. Lee and J. Doe agree. Next."),
    ).toEqual(["Smith et al. Found it, e.g. In mice.", "Prof. Lee and J. Doe agree.", "Next."]);
  });

  it("does not split inside decimal numbers", () => {
    expect(splitSentences("It rose 7.1 percent. Then fell.")).toEqual([
      "It rose 7.1 percent.",
      "Then fell.",
    ]);
  });

  it("keeps a marker placed after the full stop with its sentence", () => {
    expect(splitSentences("It rose.[1] Then fell [2].")).toEqual(["It rose.[1]", "Then fell [2]."]);
  });

  it("keeps a numeric marker separated from the full stop by a space with its sentence", () => {
    expect(splitSentences("It rose. [1] Then fell [2].")).toEqual(["It rose. [1]", "Then fell [2]."]);
  });

  it("does not attach a bracketed word to the previous sentence", () => {
    expect(splitSentences("See below. [Table 1] shows the data.")).toEqual([
      "See below.",
      "[Table 1] shows the data.",
    ]);
  });

  it.each([
    ["It rose. [but only in mice] Then it fell.", ["It rose. [but only in mice]", "Then it fell."]],
    ["It rose.[but only in mice] Then it fell.", ["It rose.[but only in mice]", "Then it fell."]],
    ["It rose. [but only in mice]", ["It rose. [but only in mice]"]],
    ["It rose. [but only in mice] [2] Then it fell.", ["It rose. [but only in mice] [2]", "Then it fell."]],
    ["See below. [Table 1] shows the data.", ["See below.", "[Table 1] shows the data."]],
    ["It rose. [but only in mice] COVID-19 cases fell.", ["It rose. [but only in mice]", "COVID-19 cases fell."]],
    ["It rose. [Table 1] Then it fell.", ["It rose. [Table 1]", "Then it fell."]],
    [
      "Mortality decreased. [Table 1] COVID-19 cases declined.",
      ["Mortality decreased.", "[Table 1] COVID-19 cases declined."],
    ],
    ["It rose. [Table 1] mRNA levels fell.", ["It rose.", "[Table 1] mRNA levels fell."]],
    ["It rose. [Table 1] 40 patients died.", ["It rose.", "[Table 1] 40 patients died."]],
  ])("keeps a bracketed qualification with the sentence before it: %j", (text, sentences) => {
    expect(splitSentences(text)).toEqual(sentences);
  });

  // Full texts are split before they are cut to length, so an unclosed bracket after every sentence must not
  // make each sentence ending scan the rest of the paragraph. Before searches for the closing bracket were
  // reused, this input took several seconds; a linear scan takes a few milliseconds.
  it.each(["It rose. [but", "It rose.[but"])("splits a long paragraph of unclosed brackets quickly: %j", (unit) => {
    const text = unit.repeat(40000);
    const started = performance.now();
    const spans = sentenceSpans(text);
    expect(performance.now() - started).toBeLessThan(1500);
    expect(spans.length).toBeGreaterThan(0);
  });

  // Many sentence endings can open brackets that all close at the same "]"; what follows that "]" must be
  // read once, not once for every ending.
  it.each([
    ["a long word", "] " + "b".repeat(300000)],
    ["a long run of spaces", "]" + " ".repeat(300000) + "b"],
    ["a long run of quotes", "]" + "'".repeat(300000) + " b"],
  ])("splits brackets that share one closing bracket quickly, followed by %s", (_, close) => {
    const text = "It rose. [but".repeat(20000) + close;
    const started = performance.now();
    const spans = sentenceSpans(text);
    expect(performance.now() - started).toBeLessThan(1500);
    expect(spans.length).toBeGreaterThan(0);
  });

  // A run of abbreviations or initials never ends the sentence, so checking each full stop must read only
  // the word before it, not the whole sentence so far.
  it.each(["Dr. Smith ", "J. A "])("splits a long run of abbreviations quickly: %j", (unit) => {
    const text = unit.repeat(20000);
    const started = performance.now();
    const spans = sentenceSpans(text);
    expect(performance.now() - started).toBeLessThan(1500);
    expect(spans).toHaveLength(1);
  });

  // With a limit the splitter may stop reading early, but it must give exactly the sentences of the whole
  // text that end within the limit.
  it.each([
    "One is here. Two is here! Three? Four.",
    "It rose. [but only in mice] [2] Then it fell.   \n\n  Next paragraph [1].  ",
    "Mortality decreased. [Table 1] COVID-19 cases declined.\n\n\nSmith et al. Found it, e.g. In mice.",
    "A heading\n\nThe text.   ",
    "No stop at all   ",
  ])("gives the same sentences up to any limit: %j", (text) => {
    const all = sentenceSpans(text);
    for (let until = 0; until <= text.length + 1; until += 1) {
      expect(sentenceSpans(text, until)).toEqual(all.filter((span) => span.end <= until));
    }
  });

  it("always splits at a blank line", () => {
    expect(splitSentences("A heading\n\nThe text.")).toEqual(["A heading", "The text."]);
  });

  it("returns nothing for blank input", () => {
    expect(splitSentences("  \n ")).toEqual([]);
  });
});

describe("parseMarkers", () => {
  const known = new Set([1, 2, 3, 4]);

  it("reads single, list and range markers", () => {
    expect(parseMarkers("A [1] and B [2, 4] and C [1-3].", known)).toEqual({
      refs: [1, 2, 3, 4],
      text: "A and B and C.",
    });
  });

  it("accepts an en dash in a range", () => {
    expect(parseMarkers("A [2\u20133].", known).refs).toEqual([2, 3]);
  });

  it("leaves a bracketed number that is not a known reference as text", () => {
    expect(parseMarkers("In [2019] it rose [1].", known)).toEqual({
      refs: [1],
      text: "In [2019] it rose.",
    });
  });

  it("returns no refs when there are no markers", () => {
    expect(parseMarkers("Plain sentence.", known)).toEqual({
      refs: [],
      text: "Plain sentence.",
    });
  });

  it("ignores a range whose ends are not safe integers instead of looping forever", () => {
    expect(parseMarkers("A [9007199254740992-9007199254740992].", known)).toEqual({
      refs: [],
      text: "A [9007199254740992-9007199254740992].",
    });
  });

  it("ignores a reversed or oversized range", () => {
    expect(parseMarkers("A [3-1] B [1-999].", known)).toEqual({
      refs: [],
      text: "A [3-1] B [1-999].",
    });
  });
});

function numericRefs(numbers: number[]): Reference[] {
  return numbers.map((n) => ({ number: n, raw: `Ref ${n}`, doi: null, label: `[${n}]`, authors: [], year: null }));
}

describe("extractClaims", () => {
  it.each([
    ["only in mice; Smith, 2020", "only in mice"],
    ["Smith, 2020; only in mice", "only in mice"],
    ["only in mice; Smith, 2020; not in adults", "only in mice; not in adults"],
    ["Smith, 2020; Jones, 2021; only in mice", "only in mice"],
    ["only in mice; Smith, 2020; Jones, 2021", "only in mice"],
  ])("preserves qualifications in mixed citation parentheses: %s", (parenthesis, kept) => {
    const references = parseAuthorYearReferences(
      "Smith, J. (2020). First study.\nJones, J. (2021). Second study.",
    );
    const { claims } = extractClaims(`Memory improved (${parenthesis}).`, "author_year", references);
    expect(claims[0]?.text).toBe(`Memory improved (${kept}).`);
    expect(claims[0]?.refs).toEqual(parenthesis.includes("Jones") ? [1, 2] : [1]);
  });

  it("checks every year in a narrative citation against the whole sentence", () => {
    const references = parseAuthorYearReferences(
      "Smith, J. (2020). First study.\nSmith, J. (2021). Second study.",
    );
    const sentence = "Smith (2020, 2021) found an improvement.";
    expect(extractClaims(sentence, "author_year", references)).toEqual({
      claims: [{ id: "c1", text: sentence, sentence, bareText: "found an improvement.", refs: [1, 2], unresolved: [] }],
      uncited: [],
      unresolved: [],
    });
  });

  it("returns cited sentences as claims and lists uncited ones", () => {
    const body =
      "Sleep improves memory [1]. This matters for students. Naps help too [2, 3].";
    expect(extractClaims(body, "numeric", numericRefs([1, 2, 3]))).toEqual({
      claims: [
        {
          id: "c1",
          text: "Sleep improves memory.",
          sentence: "Sleep improves memory [1].",
          bareText: "Sleep improves memory.",
          refs: [1],
          unresolved: [],
        },
        {
          id: "c2",
          text: "Naps help too.",
          sentence: "Naps help too [2, 3].",
          bareText: "Naps help too.",
          refs: [2, 3],
          unresolved: [],
        },
      ],
      uncited: ["This matters for students."],
      unresolved: [],
    });
  });

  it("checks the known references in a bracket and reports the unknown ones", () => {
    const { claims, uncited, unresolved } = extractClaims(
      "Mortality fell by 50% [1, 3]. Naps improve recall [4]. In [2019] it rose.",
      "numeric",
      numericRefs([1, 2]),
    );
    expect(claims.map((c) => [c.text, c.refs])).toEqual([["Mortality fell by 50%.", [1]]]);
    expect(uncited).toEqual(["Naps improve recall [4].", "In [2019] it rose."]);
    expect(unresolved).toEqual(["[3]", "[4]"]);
  });

  it("reads author-year citations, keeps narrative ones in the text, and reports unresolved ones", () => {
    const references = parseAuthorYearReferences(
      [
        "Smith, J. A., & Jones, B. (2020). Sleep and memory.",
        "Lee, C., Park, D., & Kim, E. (2019). Naps and recall.",
      ].join("\n"),
    );
    const body = [
      "Smith and Jones (2020) found that sleep improves memory.",
      "Naps also help recall (Lee et al., 2019, p. 4; Smith & Jones, 2020).",
      "Caffeine hurts sleep (Brown, 2018).",
    ].join(" ");
    expect(extractClaims(body, "author_year", references)).toEqual({
      claims: [
        {
          id: "c1",
          text: "Smith and Jones (2020) found that sleep improves memory.",
          sentence: "Smith and Jones (2020) found that sleep improves memory.",
          bareText: "found that sleep improves memory.",
          refs: [1],
          unresolved: [],
        },
        {
          id: "c2",
          text: "Naps also help recall.",
          sentence: "Naps also help recall (Lee et al., 2019, p. 4; Smith & Jones, 2020).",
          bareText: "Naps also help recall.",
          refs: [1, 2],
          unresolved: [],
        },
      ],
      uncited: ["Caffeine hurts sleep (Brown, 2018)."],
      unresolved: ["Brown, 2018"],
    });
  });
});
