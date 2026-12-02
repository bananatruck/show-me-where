import { describe, expect, it, vi } from "vitest";
import { sentenceSpans } from "./claims";
import { MIN_EVIDENCE_LENGTH, checkEvidence, normalizeForMatch } from "./evidence";

// The real splitter, watched so a test can tell whether the source was split at all.
vi.mock("./claims", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./claims")>();
  return { ...actual, sentenceSpans: vi.fn(actual.sentenceSpans) };
});

const SOURCE =
  "Participants slept 7.1 hours on average. Sleep \u201Cquality\u201D improved by 12% in the intervention group \u2013 but not in controls.\nThe effect faded after six weeks.";

describe("normalizeForMatch", () => {
  it("turns curly quotes into straight quotes", () => {
    expect(normalizeForMatch("\u201Cquality\u201D \u2018x\u2019")).toBe("\"quality\" 'x'");
  });

  it("turns every dash and hyphen variant into a plain hyphen", () => {
    expect(normalizeForMatch("a\u2010b\u2011c\u2012d\u2013e\u2014f\u2212g")).toBe(
      "a-b-c-d-e-f-g",
    );
  });

  it("collapses whitespace runs, including non-breaking spaces, and trims", () => {
    expect(normalizeForMatch("  a \n\t\u00A0b\u202Fc  ")).toBe("a b c");
  });

  it("expands typographic ligatures", () => {
    expect(normalizeForMatch("\uFB01ve \uFB02at")).toBe("five flat");
  });

  it("keeps superscript digits distinct from plain digits", () => {
    expect(normalizeForMatch("10\u2076")).not.toBe(normalizeForMatch("106"));
  });

  it("removes soft hyphens and zero-width characters", () => {
    expect(normalizeForMatch("signi\u00ADficantly re\u200Bduced\uFEFF")).toBe("significantly reduced");
  });

  it("keeps case", () => {
    expect(normalizeForMatch("Sleep")).toBe("Sleep");
  });
});

describe("checkEvidence", () => {
  // A bracketed qualification after a sentence's stop, with or without a space, belongs to that sentence:
  // a quote must include it. A genuine following sentence stays a sentence of its own.
  it.each([
    ["", ""],
    ["", " Further research is needed."],
    [" ", ""],
    [" ", " Further research is needed."],
  ])("keeps bracketed qualifications in evidence: separator %j, tail %j", (separator, tail) => {
    const sentence = "The treatment substantially improved memory performance in the study population.";
    const qualified = `${sentence}${separator}[but only in mice]`;
    const source = qualified + tail;
    expect(checkEvidence(sentence, source)).toEqual({ ok: false, reason: "not_full_sentence" });
    expect(checkEvidence(qualified, source)).toMatchObject({ ok: true, before: "" });
    const prior = "The experiment measured memory performance.";
    expect(checkEvidence(prior, `${prior} ${source}`)).toMatchObject({ ok: true, after: qualified });
    if (tail) {
      expect(checkEvidence(tail.trim(), source)).toMatchObject({ ok: true, before: qualified });
    }
  });

  // The qualification ends the sentence, so a quote may stop there and leave out the numeric markers after
  // it, whether or not another sentence follows.
  it.each(["", " Further research is needed."])("stops a qualified sentence before its markers, tail %j", (tail) => {
    const sentence = "Treatment substantially improved memory performance.";
    const qualified = `${sentence} [but only in mice]`;
    const source = `${qualified} [1]${tail}`;
    expect(checkEvidence(qualified, source)).toMatchObject({ ok: true, before: "" });
    expect(checkEvidence(`${qualified} [1]`, source)).toMatchObject({ ok: true, before: "" });
    expect(checkEvidence(sentence, source)).toEqual({ ok: false, reason: "not_full_sentence" });
  });

  // A bracket followed by a word that is capitalised anywhere, such as an acronym, can open a sentence of
  // its own, so it does not qualify the sentence before it.
  it("lets a bracket open the next sentence when an acronym follows it", () => {
    const first = "Mortality decreased in all treated groups.";
    const second = "[Table 1] COVID-19 cases declined in every region.";
    const source = `${first} ${second}`;
    expect(checkEvidence(first, source)).toMatchObject({ ok: true, after: second });
    expect(checkEvidence(second, source)).toMatchObject({ ok: true, before: first });
    expect(checkEvidence("COVID-19 cases declined in every region.", source)).toEqual({
      ok: false,
      reason: "not_full_sentence",
    });
  });

  // Every occurrence of a quote that is not a whole sentence is rejected in turn, so matching an occurrence
  // to sentence boundaries must not search the whole sentence list again each time.
  it.each(["treatment improved survival in adults.", '"treatment improved survival in adults."'])(
    "rejects a quote that occurs many times quickly: %s",
    (quote) => {
      const source = "Many said treatment improved survival in adults. ".repeat(30000);
      const started = performance.now();
      const result = checkEvidence(quote, source);
      expect(performance.now() - started).toBeLessThan(1500);
      expect(result).toEqual({ ok: false, reason: "not_full_sentence" });
    },
  );

  // A reply controls the quote, so a quote too short to pass must be rejected before any work on the source.
  it.each([
    "short",
    '"short"',
    '"' + "a".repeat(MIN_EVIDENCE_LENGTH - 3) + '"',
    // Long enough only with its quotation marks, which the length check ignores.
    '"' + "a".repeat(MIN_EVIDENCE_LENGTH - 2) + '"',
  ])(
    "rejects a too-short quote without splitting the source: %s",
    (quote) => {
      vi.mocked(sentenceSpans).mockClear();
      expect(checkEvidence(quote, "A long source sentence that is never read. ".repeat(100))).toEqual({
        ok: false,
        reason: "too_short",
      });
      expect(sentenceSpans).not.toHaveBeenCalled();
    },
  );

  // Sentences are split only once a quote is found, so a quote that occurs nowhere costs one search.
  it.each(["Nothing like this appears in the source.", '"Nothing like this appears in the source."'])(
    "does not split a source the quote is not in: %s",
    (quote) => {
      vi.mocked(sentenceSpans).mockClear();
      expect(checkEvidence(quote, "A long source sentence about other things. ".repeat(100))).toEqual({
        ok: false,
        reason: "not_found",
      });
      expect(sentenceSpans).not.toHaveBeenCalled();
    },
  );

  it.each(["[1]", " [1, 3-5]", "[1][2]"])("accepts trailing numeric markers: %s", (marker) => {
    const sentence = "Treatment improved survival in adult patients.";
    expect(checkEvidence(sentence, sentence + marker)).toMatchObject({ ok: true });
  });

  it.each(['"', "\u201C"])("preserves source quotation marks: %s", (open) => {
    const close = open === '"' ? '"' : "\u201D";
    const quote = `${open}Treatment improved survival in adults.${close}`;
    expect(checkEvidence(quote, quote)).toEqual({ ok: true, before: "", after: "" });
    expect(checkEvidence(`"${quote}"`, quote)).toMatchObject({ ok: true });
  });

  it("accepts a whole sentence from the source and gives its neighbours", () => {
    expect(checkEvidence("Participants slept 7.1 hours on average.", SOURCE)).toEqual({
      ok: true,
      before: "",
      after:
        'Sleep "quality" improved by 12% in the intervention group - but not in controls.',
    });
  });

  it("accepts several whole sentences that differ only in quotes, dashes and whitespace", () => {
    const quote =
      'Sleep "quality" improved by 12% in the intervention group - but not in controls. The effect faded after six weeks.';
    expect(checkEvidence(quote, SOURCE)).toMatchObject({
      ok: true,
      before: "Participants slept 7.1 hours on average.",
      after: "",
    });
  });

  it("accepts a quote wrapped in one pair of quotation marks", () => {
    expect(checkEvidence("\u201CThe effect faded after six weeks.\u201D", SOURCE)).toMatchObject({
      ok: true,
    });
  });

  it("rejects part of a sentence, which could drop a negation", () => {
    const source = "We found no evidence that fasting raises resting metabolic rate in adults.";
    expect(checkEvidence("fasting raises resting metabolic rate in adults.", source)).toEqual({
      ok: false,
      reason: "not_full_sentence",
    });
  });

  it("does not treat an abbreviation as the start of a sentence", () => {
    const source = "We found no evidence that e.g. fasting raises resting metabolic rate in adults.";
    expect(checkEvidence("fasting raises resting metabolic rate in adults.", source)).toEqual({
      ok: false,
      reason: "not_full_sentence",
    });
  });

  it("does not treat an abbreviation as the end of a sentence", () => {
    const source = "Benefits were seen in some fruit, e.g. apples, but not in pears. Next sentence here.";
    expect(checkEvidence("Benefits were seen in some fruit, e.g.", source)).toEqual({
      ok: false,
      reason: "not_full_sentence",
    });
  });

  it("accepts a whole sentence quoted without the citation marker that follows it", () => {
    const source = "Naps improved recall on the same day.[3] Longer naps caused grogginess.";
    expect(checkEvidence("Naps improved recall on the same day.", source)).toMatchObject({
      ok: true,
      after: "Longer naps caused grogginess.",
    });
  });

  it.each([
    ["We found no benefit, unlike J.A. Smith who reported that survival doubled in all patients.", "Smith who reported that survival doubled in all patients."],
    ["We found no benefit in the U.S. Patients in early unblinded cohorts appeared to improve.", "Patients in early unblinded cohorts appeared to improve."],
    ["We found no benefit ... Patients in the rumor mill claimed a cure.", "Patients in the rumor mill claimed a cure."],
    ["No trial by the Dept. Health Services showed that the drug cured anyone.", "Health Services showed that the drug cured anyone."],
  ])("rejects a fragment that starts after an abbreviation or ellipsis in %j", (source, quote) => {
    expect(checkEvidence(quote, source)).toEqual({ ok: false, reason: "not_full_sentence" });
  });

  it.each([
    ["We sequenced the tissue. mRNA expression increased threefold in treated mice.", "mRNA expression increased threefold in treated mice."],
    ["We tested two doses. p53 levels doubled at the higher dose.", "p53 levels doubled at the higher dose."],
    ["We tested two drugs. \u03B2-blockers lowered pressure in most patients.", "\u03B2-blockers lowered pressure in most patients."],
    ["We read French work. \u00C9tudes show the same trend in adults.", "\u00C9tudes show the same trend in adults."],
  ])("accepts a sentence that starts with a lower-case or non-ASCII word in %j", (source, quote) => {
    expect(checkEvidence(quote, source)).toMatchObject({ ok: true });
  });

  it("treats a paragraph break as a sentence boundary, as after a heading", () => {
    const source = "Results\n\nSurvival increased by 20% in the treatment group.";
    expect(checkEvidence("Survival increased by 20% in the treatment group.", source)).toEqual({
      ok: true,
      before: "Results",
      after: "",
    });
  });

  it("accepts a quote that runs across a paragraph break", () => {
    const source = "Treatment improved survival.\n\nRecovery improved after treatment.\n\nNo other change was seen.";
    expect(checkEvidence("Treatment improved survival. Recovery improved after treatment.", source)).toEqual({
      ok: true,
      before: "",
      after: "No other change was seen.",
    });
  });

  it("rejects a quote that stops in the middle of a sentence", () => {
    expect(checkEvidence("Participants slept 7.1 hours", SOURCE)).toEqual({
      ok: false,
      reason: "not_full_sentence",
    });
  });

  it("rejects a quote with one changed word", () => {
    const result = checkEvidence("Participants slept 8.1 hours on average.", SOURCE);
    expect(result).toEqual({ ok: false, reason: "not_found" });
  });

  it("rejects a quote whose case differs", () => {
    const result = checkEvidence("participants slept 7.1 hours on average.", SOURCE);
    expect(result).toEqual({ ok: false, reason: "not_found" });
  });

  it("rejects a quote shorter than the minimum length", () => {
    expect(MIN_EVIDENCE_LENGTH).toBe(20);
    expect(checkEvidence("It faded.", "It faded. Then more.")).toEqual({
      ok: false,
      reason: "too_short",
    });
  });

  it("rejects an empty quote", () => {
    expect(checkEvidence("   ", SOURCE)).toEqual({ ok: false, reason: "too_short" });
  });

  it("rejects any quote when the source is empty", () => {
    expect(checkEvidence("Participants slept 7.1 hours on average.", "")).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});
