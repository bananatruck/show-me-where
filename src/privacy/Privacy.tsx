import { useEffect, useState } from "react";
import { Mark, SOURCE_URL } from "../ui/Brand";
import { SummitsFooter } from "../ui/SummitsFooter";
import { applyTheme, initialTheme, type Theme } from "../ui/theme";

const BASE = import.meta.env.BASE_URL;
const APP = `${BASE}app/`;
const PRIVACY = `${BASE}privacy/`;

export function Privacy() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    applyTheme(theme, false);
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next, true);
    setTheme(next);
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-in">
          <a className="wordmark" href={BASE}>
            <Mark />
            Show Me Where
          </a>
          <nav aria-label="Site navigation">
            <ul className="anchors">
              <li>
                <a href={BASE}>Overview</a>
              </li>
              <li>
                <a href={PRIVACY} aria-current="page">
                  Privacy
                </a>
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

      <main id="main" className="privacy-main">
        <div className="privacy-body">
          <h1>Privacy</h1>
          <p className="privacy-lead">
            Show Me Where runs as a static site in your browser. It sets no cookies, runs no analytics, bundles all
            fonts locally, and operates no first-party server.
          </p>

          <section className="privacy-section" aria-labelledby="summary-h">
            <h2 id="summary-h">Summary</h2>
            <dl className="privacy-ledger">
              <dt>Cookies</dt>
              <dd>None. Neither essential nor non-essential cookies are set, so there is no cookie banner.</dd>
              <dt>Analytics and external fonts</dt>
              <dd>None. Space Grotesk, DM Sans, and JetBrains Mono are bundled into the static site.</dd>
              <dt>Sample mode</dt>
              <dd>Zero external network requests. The landing page, this page, and the sample run stay in your browser.</dd>
              <dt>Live mode</dt>
              <dd>Contacts only Europe PMC, OpenAlex, and OpenRouter when you enter your own key and run a check.</dd>
            </dl>
          </section>

          <section className="privacy-section" aria-labelledby="storage-h">
            <h2 id="storage-h">Browser storage and memory</h2>
            <div className="table-scroll">
              <table className="privacy-table">
                <thead>
                  <tr>
                    <th scope="col">Location</th>
                    <th scope="col">Key or data</th>
                    <th scope="col">Behaviour</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>localStorage</code>
                    </td>
                    <td>
                      <code>show-me-where.theme</code>
                    </td>
                    <td>Written only when you click Dark theme, storing "light" or "dark".</td>
                  </tr>
                  <tr>
                    <td>
                      <code>localStorage</code> and <code>sessionStorage</code>
                    </td>
                    <td>
                      <code>claim-check.openrouter-key</code>
                    </td>
                    <td>Never written. Deleted automatically on app load in case an older build stored it.</td>
                  </tr>
                  <tr>
                    <td>IndexedDB and Cache Storage</td>
                    <td>None</td>
                    <td>Not used by the site.</td>
                  </tr>
                  <tr>
                    <td>Page memory (RAM)</td>
                    <td>OpenRouter key, pasted draft, pasted sources</td>
                    <td>
                      Held in tab memory only. Cleared when you switch back to Sample run or close the tab.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="privacy-section" aria-labelledby="network-h">
            <h2 id="network-h">External requests in live mode</h2>
            <p>
              In Sample run mode, no network request is made. In Live with your key mode, clicking Check claims sends
              requests directly from your browser to these services:
            </p>
            <div className="table-scroll">
              <table className="privacy-table">
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Data sent</th>
                    <th scope="col">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>www.ebi.ac.uk/europepmc/webservices/rest</code>
                    </td>
                    <td>DOI from your reference list</td>
                    <td>Find and fetch open-access full text XML.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>api.openalex.org</code>
                    </td>
                    <td>DOI from your reference list</td>
                    <td>Fetch the abstract when Europe PMC has no open-access full text.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>openrouter.ai/api/v1/chat/completions</code>
                    </td>
                    <td>Your OpenRouter key, each cited claim, and its source text</td>
                    <td>Ask a free model (id ending in <code>:free</code>) for a grade, quote, and reason.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Cancelling or replacing your text aborts in-flight requests so no further claims or keys leave the
              browser.
            </p>
          </section>

          <section className="privacy-section" aria-labelledby="hosting-h">
            <h2 id="hosting-h">Static hosting</h2>
            <p>
              The built files are hosted on GitHub Pages. When your browser requests a page, GitHub Pages receives
              standard HTTP request metadata (such as your IP address and user agent) governed by GitHub's privacy
              statement.
            </p>
          </section>

          <section className="privacy-section" aria-labelledby="verify-h">
            <h2 id="verify-h">Inspect the code</h2>
            <p>
              You can confirm these claims directly in your browser's Network and Application tabs, or inspect the full
              MIT-licensed source at{" "}
              <a href={SOURCE_URL} className="inline-link">
                github.com/bananatruck/show-me-where
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <SummitsFooter />
    </>
  );
}
