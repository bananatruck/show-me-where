import { useEffect, useState } from "react";
import { SAMPLE_RUN } from "../fixtures/sample";
import type { SampleOutcome } from "../sampleRun";
import { Mark } from "../ui/Brand";
import { ResultItem } from "../ui/Results";

/**
 * The interactive Proof Sheet hero: runs the app's own pipeline and result component
 * on the bundled synthetic sample. Advances through paste, claims, check, and verified
 * quotes on a loop, and lets visitors click any cited claim directly to inspect its
 * source sentence or discarded quote. Under reduced motion it opens as a still on the
 * 18% vs 8% claim while remaining interactive on click.
 */
export type Phase = "paste" | "claims" | "checking" | "first" | "last" | "inspect";

const ORDER: readonly Exclude<Phase, "inspect">[] = ["paste", "claims", "checking", "first", "last"];
/** How long each step stays on screen during the walkthrough, in milliseconds. */
const HOLD: Record<Exclude<Phase, "inspect">, number> = {
  paste: 2600,
  claims: 3000,
  checking: 1900,
  first: 4200,
  last: 7000,
};
/** Claims shown at the end of the walkthrough: supported, then partly supported (18% vs 8%). */
const FIRST = 0;
const LAST = 1;

const BODY_LINES = SAMPLE_RUN.text.split(/\nReferences\n/)[0]?.split("\n").filter((l) => l.trim() !== "") ?? [];

export function HeroDemo({
  outcome,
  reduced,
  highlight,
}: {
  outcome: SampleOutcome | null;
  reduced: boolean;
  highlight: string;
}) {
  const [phase, setPhase] = useState<Exclude<Phase, "inspect">>("paste");
  const [selectedClaim, setSelectedClaim] = useState<number | null>(null);
  const [checked, setChecked] = useState(0);
  const [paused, setPaused] = useState(false);

  const shown: Phase = selectedClaim !== null ? "inspect" : reduced ? "last" : phase;
  const total = outcome ? outcome.report.results.reduce((n, r) => n + r.perSource.length, 0) : 0;

  // Advance one step at a time unless paused, inspecting a chosen claim, or under reduced motion.
  useEffect(() => {
    if (!outcome || paused || reduced || selectedClaim !== null) return;
    const id = window.setTimeout(() => {
      const next = ORDER[(ORDER.indexOf(phase) + 1) % ORDER.length] ?? "paste";
      setChecked(0);
      setPhase(next);
    }, HOLD[phase]);
    return () => window.clearTimeout(id);
  }, [outcome, paused, reduced, phase, selectedClaim]);

  // While checking, count the claim and source pairs the way the app reports them.
  useEffect(() => {
    if (shown !== "checking" || paused || reduced || total === 0 || checked >= total) return;
    const id = window.setTimeout(() => setChecked((n) => n + 1), Math.floor(HOLD.checking / (total + 1)));
    return () => window.clearTimeout(id);
  }, [shown, paused, reduced, total, checked]);

  const claims = outcome?.analysis.claims ?? [];
  const lineClaim = (line: string) => claims.findIndex((c) => line.startsWith(c.text.slice(0, 24)));
  const focusClaim =
    shown === "inspect" ? (selectedClaim ?? LAST) : shown === "first" ? FIRST : shown === "last" ? LAST : -1;
  const result = focusClaim >= 0 ? outcome?.report.results[focusClaim] : undefined;

  function inspectClaim(index: number) {
    setPaused(true);
    setSelectedClaim(index);
  }

  function togglePlayback() {
    if (paused || selectedClaim !== null) {
      setSelectedClaim(null);
      setPaused(false);
    } else {
      setPaused(true);
    }
  }

  const isStopped = paused || selectedClaim !== null;

  return (
    <figure className="proof-sheet" data-phase={shown} data-testid="hero-demo">
      <div className="sheet-bar">
        <div className="sheet-bar-left">
          <span className="sheet-name">
            <Mark size={16} />
            Show Me Where
          </span>
          <span className="sheet-badge">Synthetic sample</span>
        </div>
        {!reduced && (
          <button
            type="button"
            className={`demo-toggle${isStopped ? " is-paused" : ""}`}
            onClick={togglePlayback}
          >
            {isStopped ? "Play the walkthrough" : "Pause the walkthrough"}
          </button>
        )}
      </div>

      {claims.length > 0 && (
        <div className="sheet-mobile-picker" role="group" aria-label="Pick a claim to inspect">
          {claims.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              className="claim-pill"
              aria-pressed={focusClaim === idx}
              onClick={() => inspectClaim(idx)}
            >
              Claim {idx + 1}
            </button>
          ))}
        </div>
      )}

      <div className="sheet-body">
        <div className="demo-text">
          <div className="folio-head">
            <p className="folio-label">Draft paragraph</p>
            <p className="folio-hint">Click any cited sentence</p>
          </div>
          <div className="demo-doc">
            {BODY_LINES.map((line) => {
              const i = lineClaim(line);
              const state = i < 0 || shown === "paste" ? "plain" : i === focusClaim ? "focus" : "found";
              if (i >= 0) {
                return (
                  <button
                    key={line}
                    type="button"
                    className="demo-line demo-line--btn"
                    data-state={state}
                    aria-pressed={i === focusClaim}
                    onClick={() => inspectClaim(i)}
                  >
                    <span className="line-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span>{line}</span>
                  </button>
                );
              }
              return (
                <p key={line} className="demo-line demo-line--uncited" data-state={state}>
                  <span className="line-num line-num--muted" aria-hidden="true">
                    *
                  </span>
                  <span>{line}</span>
                </p>
              );
            })}
            <p className="demo-refs">References: five synthetic sources (1 sentence uncited)</p>
          </div>
        </div>

        <div className="demo-stage">
          {shown === "paste" && (
            <div className="demo-step" key="paste">
              <p className="folio-label">Source check</p>
              <h2 className="demo-h">
                <span className="step-number">1</span> Paste your text
              </h2>
              <p className="demo-note">{SAMPLE_RUN.label}</p>
              <span className="button demo-press" aria-hidden="true">
                Find claims
              </span>
            </div>
          )}

          {(shown === "claims" || shown === "checking") && (
            <div className="demo-step" key="claims">
              <p className="folio-label">Source check</p>
              <h2 className="demo-h">
                <span className="step-number">2</span> Claims and sources
              </h2>
              <ol className="claims demo-claims">
                {claims.map((c) => (
                  <li key={c.id}>
                    {c.text}
                    {c.refs.map((r) => (
                      <span className="chip" key={r}>
                        {outcome?.analysis.references.find((ref) => ref.number === r)?.label}
                      </span>
                    ))}
                  </li>
                ))}
              </ol>
              <p className="demo-uncited">Not checked, no citation: 1 sentence</p>
              <div className="demo-check">
                <span className={`button${shown === "checking" ? " is-pressed" : ""}`} aria-hidden="true">
                  Check claims
                </span>
                <span className="quiet" aria-live="off">
                  {shown === "checking" ? `Checked ${checked} of ${total} claim and source pairs.` : ""}
                </span>
              </div>
            </div>
          )}

          {result && outcome && (
            <div className="demo-step demo-result" key={`result-${focusClaim}`}>
              <p className="folio-label">Source check</p>
              <h2 className="demo-h">
                <span className="step-number">3</span> What the sources say
              </h2>
              <ol className="results">
                <ResultItem
                  result={result}
                  references={outcome.analysis.references}
                  sources={outcome.sources}
                  highlight={highlight}
                />
              </ol>
            </div>
          )}
        </div>
      </div>

      <figcaption className="sheet-note">
        Sample data: the paragraph, its five sources, and the replies are synthetic and were written by hand. The app's
        own code checks them live in this page; no real model run is shown.
      </figcaption>
    </figure>
  );
}
