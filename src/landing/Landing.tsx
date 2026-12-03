import { useEffect, useState } from "react";
import { ArrowIcon, Mark, SOURCE_URL } from "../ui/Brand";
import { HEADLINE_TEXT, CheckSummary, ResultItem } from "../ui/Results";
import { HIGHLIGHT, applyTheme, initialTheme, type Theme } from "../ui/theme";
import { HeroDemo } from "./HeroDemo";
import { PaintPanel } from "./PaintPanel";
import { useReducedMotion, useSample } from "./useSample";

const APP = `${import.meta.env.BASE_URL}app/`;

const TAGS = [
  "APA author-year citations",
  "Numbered citations",
  "Open-access full text",
  "Abstracts",
  "Sources you paste",
  "Number and negation warnings",
];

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
  const story = results[1];
  const storyCheck = story?.perSource[0]?.judgement;
  const proof = (index: number) => {
    const result = results[index];
    if (!result || !outcome) return null;
    return (
      <ol className="results">
        <ResultItem result={result} references={outcome.analysis.references} sources={outcome.sources} highlight={highlight} />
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
                <a href="#example">Example</a>
              </li>
              <li>
                <a href="#limits">Limits</a>
              </li>
            </ul>
          </nav>
          <div className="topbar-end">
            <a className="quiet-link" href={SOURCE_URL}>
              Source code
            </a>
            <a className="btn fill small" href={APP}>
              Open the app
            </a>
          </div>
        </div>
      </header>

      <main id="main" className="landing">
        <section className="hero wrap" aria-labelledby="hero-h">
          <div className="hero-left">
            <p className="pill status-pill">
              <span className="dot" aria-hidden="true" />
              The sample run needs no key
            </p>
            <h1 id="hero-h">Know your sources say what you wrote</h1>
          </div>
          <div className="hero-right">
            <p>
              Paste a paragraph with its references and see, for every claim, the sentence in the source that backs it,
              highlighted where it sits.
            </p>
            <p>If no real sentence backs a grade, the grade is thrown away and you see "cannot tell".</p>
            <a className="btn fill" href={APP}>
              Try the sample <ArrowIcon />
            </a>
          </div>
          <ul className="tags" aria-label="What it reads">
            {TAGS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <section
          className="art wrap"
          aria-label="The app checking its synthetic sample, live in this page"
        >
          <div className="paint-panel">
            <PaintPanel />
            <HeroDemo outcome={outcome} reduced={reduced} highlight={highlight} />
          </div>
        </section>

        <section className="facts wrap" aria-label="What is true of every check">
          <div className="fact">
            <h2>The quote must really be there</h2>
            <p>A grade is kept only if its quote is one or more whole sentences found word for word in the source.</p>
          </div>
          <div className="fact">
            <h2>The sample sends nothing</h2>
            <p>The sample run needs no key and makes no network calls. It runs in your browser.</p>
          </div>
          <div className="fact">
            <h2>Your key stays in page memory</h2>
            <p>A live run uses your own OpenRouter key and free models only. The key is never stored.</p>
          </div>
          <div className="fact">
            <h2>Re-run every check</h2>
            <p>
              The source is MIT licensed, and <code>pnpm test</code> runs its unit and component tests.
            </p>
          </div>
        </section>

        <section id="how" className="how wrap" aria-labelledby="how-h">
          <div className="section-head">
            <h2 id="how-h">How it finds the place</h2>
            <p>
              A model reads each claim against its source. The app, not the model, decides what reaches you: only a
              sentence that is really in the source.
            </p>
          </div>
          <div className="diagram">
            <ol className="flow">
              <li className="node">
                <h3>Your paragraph</h3>
                <p>Paste it with its reference list, in APA author-year or numbered style.</p>
              </li>
              <li className="node">
                <h3>Claims and sources</h3>
                <p>
                  Every sentence with a citation becomes a claim. A DOI is read as open-access full text from Europe
                  PMC, or the abstract from OpenAlex. Other sources you paste.
                </p>
              </li>
              <li className="node split">
                <div className="node ai">
                  <p className="pill ai-pill">Where the AI is</p>
                  <h3>A free model reads one claim and one source</h3>
                  <p>It must answer with a grade, one whole sentence copied from the source, and a reason.</p>
                </div>
                <div className="node">
                  <h3>The app checks the quote</h3>
                  <p>
                    The quote must be whole sentences found word for word in the source. If it is not, the grade is
                    thrown away.
                  </p>
                </div>
              </li>
              <li className="node">
                <h3>The place, highlighted</h3>
                <p>
                  The kept sentence is shown between the sentences around it, with warnings for numbers, negations and
                  hedges worth a second look.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section className="proofs wrap" aria-label="The app at work on the synthetic sample">
          <div className="proof">
            <div className="proof-text">
              <h2>A made-up quote does not get through</h2>
              <p>
                In the sample, the model claims a source says naps match a full night of sleep. That sentence is not in
                the source, so its answer is struck out and the claim reads "cannot tell".
              </p>
              <p className="proof-src">Live, from the synthetic sample.</p>
            </div>
            <div className="proof-live">{proof(2)}</div>
          </div>
          <div className="proof flip">
            <div className="proof-text">
              <h2>When two sources disagree, it says so</h2>
              <p>
                One cited source backs the claim and the other says the opposite. You see both sentences side by side
                instead of one grade that hides the other.
              </p>
              <p className="proof-src">Live, from the synthetic sample.</p>
            </div>
            <div className="proof-live">{proof(3)}</div>
          </div>
          <div className="proof">
            <div className="proof-text">
              <h2>It tells you what it did not check</h2>
              <p>
                Every run ends with what the app checked, what it left to you, which model answered, and every outside
                service it called.
              </p>
              <p className="proof-src">Live, the summary of the synthetic sample run.</p>
            </div>
            <div className="proof-live proof-summary">
              {outcome && <CheckSummary modelLabel={outcome.report.modelLabel} services={[]} />}
            </div>
          </div>
        </section>

        <section id="example" className="example wrap" aria-labelledby="example-h">
          <div className="example-card">
            <p className="pill scenario">A made-up scenario, on the synthetic sample</p>
            <h2 id="example-h">The 18% that was really 8%</h2>
            <ol className="story">
              <li>
                Say a student is finishing a literature review on sleep and memory. One sentence reads: "In one trial,
                memory scores rose by 18% after two weeks of extra sleep (Alder &amp; Birch, 2025)."
              </li>
              <li>
                Checking by hand means opening every source and hunting for the passage, which few students do before a
                deadline.
              </li>
              <li>She pastes the paragraph into Show Me Where. The source sentence comes back highlighted:</li>
            </ol>
            <div className="story-reading" aria-live="off">
              {story && storyCheck?.evidence && (
                <>
                  <p className="verdict" data-grade={story.headline}>
                    {HEADLINE_TEXT[story.headline]}
                  </p>
                  <p className="story-quote">
                    <mark className="quote">{storyCheck.evidence}</mark>
                  </p>
                  {storyCheck.warnings.map((w) => (
                    <p className="story-warning" key={w}>
                      {w}
                    </p>
                  ))}
                </>
              )}
            </div>
            <p className="story-end">
              She changes 18% to 8% before she hands it in. She read the right sentence of the right source, which is
              the check she would have skipped.
            </p>
          </div>
        </section>

        <section id="limits" className="limits wrap" aria-labelledby="limits-h">
          <div className="limits-main">
            <h2 id="limits-h">What it cannot tell you</h2>
            <ul>
              <li>
                Whether a sentence really backs your claim. That is the model's reading, and the page says so beside
                every quote.
              </li>
              <li>Anything behind a paywall, in a PDF or on a web page. Paste that text in instead.</li>
              <li>Much from an abstract alone: claims checked against an abstract often end at "cannot tell".</li>
              <li>Citation styles other than numbered and APA author-year.</li>
              <li>Whether a source is trustworthy.</li>
              <li>
                Its defences against hostile source text lower the risk but do not remove it. Free models also have rate
                limits, so a long paragraph can end in "check failed".
              </li>
            </ul>
          </div>
          <div className="limits-side">
            <h2>Where the AI is, and how this was made</h2>
            <p>
              The only model is a free OpenRouter model, called in a live run with your own key. The sample on this site
              replays hand-written replies: no real model run is shown anywhere here.
            </p>
            <p>The project was built by AI coding agents directed by Kesh, for SLAY HACKS 2026.</p>
          </div>
        </section>

        <section className="band" aria-labelledby="band-h">
          <div className="wrap band-in">
            <h2 id="band-h">Read the sentence before you hand it in</h2>
            <a className="btn band-btn" href={APP}>
              Try the sample <ArrowIcon />
            </a>
          </div>
        </section>
      </main>

      <footer className="foot wrap">
        <a className="wordmark" href={import.meta.env.BASE_URL}>
          <Mark size={18} />
          Show Me Where
        </a>
        <ul>
          <li>
            <a href={SOURCE_URL}>Source code</a>
          </li>
          <li>
            <a href={`${SOURCE_URL}#how-it-was-built`}>How it was made</a>
          </li>
          <li>
            <a href={`${SOURCE_URL}/blob/main/LICENSE`}>MIT licence</a>
          </li>
          <li>
            <a href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`}>Third-party notices</a>
          </li>
          <li>
            <button type="button" className="theme-toggle" onClick={toggleTheme} aria-pressed={theme === "dark"}>
              Dark theme
            </button>
          </li>
        </ul>
      </footer>
    </>
  );
}
