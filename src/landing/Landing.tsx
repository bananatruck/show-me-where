import { useEffect, useState } from "react";
import { Mark, SOURCE_URL } from "../ui/Brand";
import { CheckSummary, ResultItem } from "../ui/Results";
import { SummitsFooter } from "../ui/SummitsFooter";
import { HIGHLIGHT, applyTheme, initialTheme, type Theme } from "../ui/theme";
import { HeroDemo } from "./HeroDemo";
import { useReducedMotion, useSample } from "./useSample";

const APP = `${import.meta.env.BASE_URL}app/`;
const PRIVACY = `${import.meta.env.BASE_URL}privacy/`;

export function Landing() {
  const outcome = useSample();
  const reduced = useReducedMotion();
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const highlight = HIGHLIGHT[theme];

  useEffect(() => {
    applyTheme(theme, false);
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next, true);
    setTheme(next);
  }

  const results = outcome?.report.results ?? [];
  const proof = (index: number) => {
    const result = results[index];
    if (!result || !outcome) return null;
    return (
      <ol className="results">
        <ResultItem
          result={result}
          references={outcome.analysis.references}
          sources={outcome.sources}
          highlight={highlight}
        />
      </ol>
    );
  };

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-in">
          <a className="wordmark" href={import.meta.env.BASE_URL}>
            <Mark />
            Show Me Where
          </a>
          <nav aria-label="On this page">
            <ul className="anchors">
              <li>
                <a href="#how">How it works</a>
              </li>
              <li>
                <a href="#limits">Limits</a>
              </li>
              <li>
                <a href={PRIVACY}>Privacy</a>
              </li>
              <li>
                <a href={SOURCE_URL}>Source code</a>
              </li>
            </ul>
          </nav>
          <div className="topbar-end">
            <button type="button" className="theme-toggle" onClick={toggleTheme} aria-pressed={theme === "dark"}>
              Dark theme
            </button>
            <a className="btn fill small" href={APP}>
              Open the app
            </a>
          </div>
        </div>
      </header>

      <main id="main" className="landing">
        <section className="hero wrap" aria-labelledby="hero-h">
          <div className="hero-copy">
            <h1 id="hero-h">Know your sources say what you wrote</h1>
            <p className="hero-lead">
              Paste a paragraph with its references and see, for every cited claim, the exact sentence in the source
              that backs it, highlighted in context. If no real sentence backs a grade, the grade is thrown away and
              you see "cannot tell".
            </p>
            <div className="hero-actions">
              <a className="btn fill" href={APP}>
                Try the sample
              </a>
              <a className="btn outline" href={PRIVACY}>
                How data stays local
              </a>
            </div>
          </div>
        </section>

        <section
          className="sheet-wrap wrap"
          aria-label="The app checking its synthetic sample, live in this page"
        >
          <HeroDemo outcome={outcome} reduced={reduced} highlight={highlight} />
        </section>

        <section className="facts wrap" aria-label="What is true of every check">
          <div className="fact">
            <h2>The quote must exist</h2>
            <p>A grade is kept only if its quote is one or more whole sentences found word for word in the source.</p>
          </div>
          <div className="fact">
            <h2>The sample sends nothing</h2>
            <p>The sample run needs no key and makes no network calls. Everything runs locally in your browser.</p>
          </div>
          <div className="fact">
            <h2>Your key stays in memory</h2>
            <p>Live runs use your own OpenRouter key and free models only. The key is never saved to storage.</p>
          </div>
          <div className="fact">
            <h2>Open source and tested</h2>
            <p>
              Released under the MIT licence. Run <code>pnpm test</code> to re-run all parsing, grading, and quote
              checks.
            </p>
          </div>
        </section>

        <section id="how" className="how wrap" aria-labelledby="how-h">
          <div className="section-head">
            <h2 id="how-h">How it finds the place</h2>
            <p>
              A model reads each claim against its source. The app, not the model, decides what reaches you: only a
              sentence found verbatim in the source text.
            </p>
          </div>
          <ol className="pipeline">
            <li className="pipe-step">
              <span className="step-number" aria-hidden="true">
                1
              </span>
              <h3>Parse your paragraph</h3>
              <p>
                Paste text with a reference list in APA author-year or numbered style. Every cited sentence becomes a
                claim; uncited sentences are listed separately.
              </p>
            </li>
            <li className="pipe-step">
              <span className="step-number" aria-hidden="true">
                2
              </span>
              <h3>Resolve each source</h3>
              <p>
                In a live run, a DOI fetches open-access full text from Europe PMC or falls back to the abstract from
                OpenAlex. Any other source you paste directly.
              </p>
            </li>
            <li className="pipe-step pipe-step--model">
              <span className="step-number" aria-hidden="true">
                3
              </span>
              <h3>A free model reads the pair</h3>
              <p>
                One claim and one source go to a free OpenRouter model. It must return a grade, one whole sentence
                copied from the source, and a brief reason.
              </p>
            </li>
            <li className="pipe-step pipe-step--gate">
              <span className="step-number" aria-hidden="true">
                4
              </span>
              <h3>The app verifies the quote</h3>
              <p>
                The quote must match whole sentences in the source word for word. Invalid quotes are struck out. Kept
                quotes appear highlighted between their neighbouring sentences, with warnings on numbers, negations,
                and hedges.
              </p>
            </li>
          </ol>
        </section>

        <section className="proofs wrap" aria-label="The app at work on the synthetic sample">
          <div className="section-head">
            <h2>What the verifier catches</h2>
            <p>
              Each block below is rendered live by the app's own result components from the bundled synthetic sample.
            </p>
          </div>
          <div className="proof-list">
            <article className="proof-row">
              <div className="proof-text">
                <h3>A made-up quote does not get through</h3>
                <p>
                  In the sample, the reply claims a source says naps match a full night of sleep. That sentence does
                  not exist in the source, so the answer is struck out and the claim reads "cannot tell".
                </p>
              </div>
              <div className="proof-live">{proof(2)}</div>
            </article>

            <article className="proof-row">
              <div className="proof-text">
                <h3>When two sources disagree, it says so</h3>
                <p>
                  One cited source backs the claim and the other says the opposite. You read both source sentences
                  together instead of one blended verdict.
                </p>
              </div>
              <div className="proof-live">{proof(3)}</div>
            </article>

            <article className="proof-row">
              <div className="proof-text">
                <h3>Every run states what it did not check</h3>
                <p>
                  Results end with a summary naming what the app checked, what stays up to your reading, which model
                  answered, and every external service contacted.
                </p>
              </div>
              <div className="proof-live proof-summary">
                {outcome && <CheckSummary modelLabel={outcome.report.modelLabel} services={[]} />}
              </div>
            </article>
          </div>
        </section>

        <section id="limits" className="limits wrap" aria-labelledby="limits-h">
          <div className="limits-main">
            <h2 id="limits-h">What it cannot tell you</h2>
            <ul>
              <li>
                Whether a sentence truly supports your claim. That judgement is the model's reading, and the page says
                so beside every quote.
              </li>
              <li>Anything behind a paywall, inside a PDF, or on a web page. Paste that text into step 2 instead.</li>
              <li>Much from an abstract alone: claims checked against an abstract often end at "cannot tell".</li>
              <li>Citation styles other than numbered brackets and APA author-year.</li>
              <li>Whether a cited study is accurate, peer reviewed, or trustworthy.</li>
              <li>
                Prompt-injection defences lower the risk from hostile source text but do not remove it. Free models
                also carry rate limits, so a long paragraph can end in "check failed".
              </li>
            </ul>
          </div>
          <aside className="limits-side" aria-labelledby="data-h">
            <h2 id="data-h">Where your data goes</h2>
            <p>
              In the sample run, nothing leaves your browser. Zero requests are sent, fonts are bundled locally, and
              the site sets no cookies.
            </p>
            <p>
              In a live run, DOIs are sent to Europe PMC and OpenAlex to fetch source text, and each claim plus source
              goes to OpenRouter under your own key for free models only. Your key stays in page memory and is never
              saved to storage.
            </p>
            <p className="limits-link">
              <a href={PRIVACY}>Read the privacy page</a>
            </p>
          </aside>
        </section>

        <section className="closing wrap" aria-labelledby="closing-h">
          <div className="closing-in">
            <h2 id="closing-h">Read the sentence before you hand it in</h2>
            <a className="btn fill" href={APP}>
              Try the sample
            </a>
          </div>
        </section>
      </main>

      <SummitsFooter />
    </>
  );
}
