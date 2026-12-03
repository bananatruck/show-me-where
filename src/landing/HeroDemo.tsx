import { useEffect, useState } from "react";
import { SAMPLE_RUN } from "../fixtures/sample";
import type { SampleOutcome } from "../sampleRun";
import { Mark } from "../ui/Brand";
import { ResultItem } from "../ui/Results";

/**
 * The hero walkthrough: the app's own pipeline and result component, running the
 * bundled synthetic sample on a loop. It ends on a claim whose source sentence is
 * highlighted. Under reduced motion it is a still of that last step.
 */
export type Phase = "paste" | "claims" | "checking" | "first" | "last";

const ORDER: readonly Phase[] = ["paste", "claims", "checking", "first", "last"];
/** How long each step stays on screen, in milliseconds. */
const HOLD: Record<Phase, number> = { paste: 2600, claims: 3000, checking: 1900, first: 4200, last: 7000 };
/** The claims shown at the end of the walkthrough: one supported, then one only partly. */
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
  const [phase, setPhase] = useState<Phase>("paste");
  const [checked, setChecked] = useState(0);
  const [paused, setPaused] = useState(false);
  const shown: Phase = reduced ? "last" : phase;
  const total = outcome ? outcome.report.results.reduce((n, r) => n + r.perSource.length, 0) : 0;

  // Advance one step at a time; nothing moves before the sample has been checked,
  // while paused, or under reduced motion.
  useEffect(() => {
    if (!outcome || paused || reduced) return;
    const id = window.setTimeout(() => {
      const next = ORDER[(ORDER.indexOf(phase) + 1) % ORDER.length] ?? "paste";
      setChecked(0);
      setPhase(next);
    }, HOLD[phase]);
    return () => window.clearTimeout(id);
  }, [outcome, paused, reduced, phase]);

  // While checking, count the claim and source pairs the way the app reports them.
  useEffect(() => {
    if (phase !== "checking" || paused || reduced || total === 0 || checked >= total) return;
    const id = window.setTimeout(() => setChecked((n) => n + 1), Math.floor(HOLD.checking / (total + 1)));
    return () => window.clearTimeout(id);
  }, [phase, paused, reduced, total, checked]);

  const claims = outcome?.analysis.claims ?? [];
  const lineClaim = (line: string) => claims.findIndex((c) => line.startsWith(c.text.slice(0, 24)));
  const focusClaim = shown === "first" ? FIRST : shown === "last" ? LAST : -1;
  const result = focusClaim >= 0 ? outcome?.report.results[focusClaim] : undefined;

  return (
    <div className="paint-stage">
      {!reduced && (
        <div className="art-controls">
          <button
            type="button"
            className={`pill demo-toggle${paused ? " is-paused" : ""}`}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "Play the walkthrough" : "Pause the walkthrough"}
          </button>
        </div>
      )}
      <figure className="window" data-phase={shown} data-testid="hero-demo">
        <div className="window-bar">
          <span className="window-name">
            <Mark size={16} />
            Show Me Where
          </span>
          <span className="window-file">Synthetic sample</span>
        </div>
        <div className="window-body" inert>
          <div className="demo-text">
            <p className="demo-label">Your text</p>
            <div className="demo-doc">
              {BODY_LINES.map((line) => {
                const i = lineClaim(line);
                const state =
                  i < 0 || shown === "paste" ? "plain" : i === focusClaim ? "focus" : "found";
                return (
                  <p key={line} className="demo-line" data-state={state}>
                    {line}
                  </p>
                );
              })}
              <p className="demo-refs">References: five synthetic sources</p>
            </div>
          </div>
          <div className="demo-stage">
            {shown === "paste" && (
              <div className="demo-step" key="paste">
                <h3 className="demo-h">
                  <span className="step-number">1</span> Paste your text
                </h3>
                <p className="demo-note">{SAMPLE_RUN.label}</p>
                <div className="demo-doc demo-doc--inline">
                  {BODY_LINES.slice(0, 3).map((line) => (
                    <p key={line} className="demo-line">
                      {line}
                    </p>
                  ))}
                </div>
                <span className="button demo-press">Find claims</span>
              </div>
            )}
            {(shown === "claims" || shown === "checking") && (
              <div className="demo-step" key="claims">
                <h3 className="demo-h">
                  <span className="step-number">2</span> Claims and sources
                </h3>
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
                  <span className={`button${shown === "checking" ? " is-pressed" : ""}`}>Check claims</span>
                  <span className="quiet">
                    {shown === "checking" ? `Checked ${checked} of ${total} claim and source pairs.` : ""}
                  </span>
                </div>
              </div>
            )}
            {result && outcome && (
              <div className="demo-step demo-result" key={`result-${focusClaim}`}>
                <h3 className="demo-h">
                  <span className="step-number">3</span> What the sources say
                </h3>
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
        <figcaption className="window-note">
          Sample data: the paragraph, its five sources and the model's replies are synthetic and were written by hand.
          The app's own code checks them live in this page; no real model run is shown.
        </figcaption>
      </figure>
    </div>
  );
}
