/**
 * The built-in sample run, shared by the app and by the walkthrough on the landing page,
 * so the product shown on the landing page is the same code a visitor opens.
 */
import { analyzeText, runCheck, type Analysis, type CheckReport } from "./core/pipeline";
import { createReplayProvider } from "./core/provider";
import type { SourceText } from "./core/types";
import { SAMPLE_RUN } from "./fixtures/sample";

export const SAMPLE_MISSING =
  "The sample has no text for this source. In a live run you would paste it in step 2.";

export const SAMPLE_MODEL_LABEL = "Hand-written replies (synthetic sample)";

/** Source text for every reference the analysis cites; a reference the sample has no text for is not reachable. */
export function sampleSources(analysis: Analysis): Record<number, SourceText> {
  const out: Record<number, SourceText> = {};
  for (const n of analysis.citedRefs) {
    const text = SAMPLE_RUN.sources[n];
    out[n] = text === undefined ? { status: "unreachable", reason: SAMPLE_MISSING } : { status: "ok", text, origin: "fixture" };
  }
  return out;
}

export function sampleProvider() {
  return createReplayProvider(SAMPLE_RUN.replies, SAMPLE_MODEL_LABEL);
}

export interface SampleOutcome {
  analysis: Analysis;
  sources: Record<number, SourceText>;
  report: CheckReport;
}

/** Runs the whole sample through the real pipeline: find claims, read the sources, check every pair. */
export async function runSample(onProgress?: (done: number, total: number) => void): Promise<SampleOutcome> {
  const analysis = analyzeText(SAMPLE_RUN.text);
  const sources = sampleSources(analysis);
  const report = await runCheck(analysis, sources, sampleProvider(), onProgress);
  return { analysis, sources, report };
}
