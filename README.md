# Show Me Where

Paste a paragraph that cites sources, and Show Me Where checks each cited claim against the cited source, showing the exact source sentence behind every grade.
If the model's quote is not a whole sentence found word for word in the source, the app throws the grade away and says "cannot tell".

![The landing page hero: the interactive proof sheet running its synthetic sample and highlighting the verified source sentence](docs/screenshots/landing-hero-1440.jpg)

## Status

- The sample run works end to end with no key, and is labelled on screen as a synthetic, hand-written example.
- Live mode is built: citation parsing, source fetching from Europe PMC and OpenAlex, the OpenRouter call, and every check.
- The live model call has been tested against two recorded HTTP 401 replies (`src/fixtures/openrouter/`) and hand-written replies in the documented response shape. It has not yet run with a real key. Until it has, nothing in this repository claims a real model result.
- Live at https://bananatruck.github.io/show-me-where/, which opens on the landing page. The app itself is at https://bananatruck.github.io/show-me-where/app/, and the privacy page is at https://bananatruck.github.io/show-me-where/privacy/. `.github/workflows/pages.yml` deploys the static build to GitHub Pages under `/show-me-where/` on every push to `main`, after lint, type-check, tests and build pass.

## Run it

You need Node 22+ (CI runs Node 26) and pnpm 10.

```sh
pnpm install
pnpm dev        # local dev server: landing at /show-me-where/, app at /show-me-where/app/, privacy at /show-me-where/privacy/
pnpm test       # unit and component tests
pnpm lint
pnpm typecheck
pnpm build      # static files in dist/: index.html, app/index.html, and privacy/index.html
```

For a live run you need an OpenRouter key.
Only free models, whose ids end in `:free`, are accepted.

## How it works

1. The text is split into body and reference list at a `References`, `Bibliography` or `Works Cited` heading.
2. The citation style is read from the list: numbered (`[1]`, `[2, 3]`, `[2-4]` in the text, with list entries that start `[1]` or `1.`) or APA author-year (`(Smith & Jones, 2020)`, `(Lee et al., 2019a, p. 4; Smith, 2020)`, `Smith (2020) found`, and `(Rabbitt, 1982, as cited in Lyon, 2014)`, which is checked against the source that was read, Lyon).
3. Each sentence with a citation becomes a claim. Sentences without one are listed as not checked. Citations that match nothing in the list are named (bracketed numbers above 999 are read as years, not references).
4. Every cited source is checked against the whole sentence, even in "A rose [1], while B fell [2]".
   The app does not cut a sentence into parts for each source, because a part can lean on the rest of the sentence ("; the placebo, only in younger adults", "but often has adverse effects"), and a part graded without that could show a wrong grade as supported.
   The cost is precision: a source cited for half a sentence usually reads "partly supported" because it answers for the whole sentence.
5. For each cited reference with a DOI, the app reads open-access full text from Europe PMC, or else the abstract from OpenAlex. Other sources are pasted by the user.
   Scientific superscripts and subscripts stay explicit, such as `10^(6)` and `H_(2)O`.
   Full text is limited to 120,000 characters at a paragraph boundary, or a complete sentence boundary if the first paragraph is too long.
   If no complete sentence fits, the app tries the abstract.
6. Each claim and one source's text go to a free OpenRouter model. The model must answer with a grade, one whole sentence copied from the source, and a reason.
7. The app keeps a grade only if the quote is one or more whole sentences found in the source text and shares at least one key word with the claim when the claim has extractable key words. It normalises only quotes, dashes, ligatures, invisible characters and whitespace.
8. A kept quote is shown highlighted between the sentences before and after it. For kept backing grades (`supported` and `partly_supported`), deterministic warnings point out when the claim has a number or negation the quote lacks, or the quote has a negation, a hedge, or earlier-work wording that the claim lacks.
9. Both `supported` and `partly_supported` count as backing grades.
   If every cited source has a backing grade, the headline is `partly_supported` when any source has that grade, otherwise `supported`.
   If some sources back the sentence and others do not, it reads "Not every cited source backs it".
   The exception is a `supported` source paired with a `not_supported` source, which gives "Sources disagree".

## What it does not do

- It does not decide whether a quote really backs a claim. That is the model's reading, and the page says so beside every quote.
- It does not read paywalled papers, PDFs, or web pages. Paste their text instead.
- It does not support citation styles other than numbered and APA author-year.
- It does not judge whether a source is trustworthy.
- Its prompt-injection defences (a per-call random fence around the writer's text and the source, the rules repeated after them, links stripped from model text, and quotes that share no key word with a claim that has extractable key words discarded) lower the risk from hostile text but do not remove it. A hostile source could still steer the model to a real sentence that shares a word with the claim.
- Sentence boundaries come from a rule-based splitter. It knows common abbreviations, dotted initials such as "J.A." and "U.S.", and ellipses, but an abbreviation it does not know can still end a sentence early, which could let a quote start mid-sentence.
- A reference line that does not look like the start of an entry is joined to the entry above it. Step 2 shows each cited reference entry as parsed, so check it there.
- A DOI containing `<` or `>` (old Wiley SICI DOIs) is cut short and will not be found; paste that source's text instead.

## Outside services and privacy

In the sample run, zero network requests are made.
In a live run, and only then:

| Service | What is sent | Why |
|---|---|---|
| Europe PMC REST API (`www.ebi.ac.uk/europepmc/webservices/rest`) | The DOI | Find and read open-access full text |
| OpenAlex (`api.openalex.org`) | The DOI | Read the abstract when there is no open-access full text |
| OpenRouter (`openrouter.ai/api/v1/chat/completions`) | Each claim and its source text, with your key | Ask a free model for its reading |

Your OpenRouter key is kept only in page memory. It is never written to browser storage, because storage is shared by every page on the same github.io origin, and it is cleared when you switch to the sample run or close the tab.
Browser `localStorage` is used only for the optional theme choice (`show-me-where.theme`) when you click `Dark theme`.
The site sets no cookies, runs no analytics, and bundles all fonts locally so no external font service is called.
Full details are on the [Privacy page](https://bananatruck.github.io/show-me-where/privacy/).

## Third-party code and licences

| What | Source | Licence | How it is used |
|---|---|---|---|
| Highlighter component | Magic UI, `apps/www/registry/magicui/highlighter.tsx` | MIT | Adapted in `src/ui/Highlighter.tsx` with the notice kept; draws the highlighter stroke behind the verified quote |
| rough-notation 0.5.1 | npm | MIT | Draws the stroke for the highlighter |
| Space Grotesk | `@fontsource/space-grotesk` | SIL OFL 1.1 | Headline typeface, weights 500 and 600, Latin subset, bundled |
| DM Sans | `@fontsource/dm-sans` | SIL OFL 1.1 | Text typeface for the interface and claims, weights 400, 400 italic and 600, Latin subset, bundled |
| JetBrains Mono | `@fontsource/jetbrains-mono` | SIL OFL 1.1 | Code, DOIs, and identifiers, weight 400, Latin subset, bundled |
| React, React DOM, scheduler | npm | MIT | Bundled into the site; the build drops their licence headers, so the notices file carries them |
| Vite, Vitest, ESLint, TypeScript | npm | MIT or Apache-2.0 | Build and test tooling, not shipped |

The full licence texts for these, including the SIL Open Font License for the bundled fonts, are in [public/THIRD_PARTY_NOTICES.txt](public/THIRD_PARTY_NOTICES.txt), which ships with the site and is linked from its footer.
Show Me Where itself is released under the [MIT License](LICENSE).

## Design

The site opens on a landing page with an interactive Proof Sheet showing the real app pipeline at work, then hands over to the app at `/app/` and the privacy disclosure at `/privacy/`.
All three pages share one set of colour tokens and three self-hosted font families in `src/styles.css`, plus a system scholarly serif stack for quoted source passages so cited publications stand visually apart from draft prose.

- The hero Proof Sheet runs the app's own pipeline (`src/sampleRun.ts`) and `ResultItem` component on the bundled synthetic sample. It steps through paste, claims, checking, and verified quotes on a loop, and lets visitors click any cited claim directly to inspect its source sentence, discarded quote, or disagreeing sources. A "Pause the walkthrough" button controls playback; under reduced motion it opens on the "rose by 18%" vs "rose by 8%" claim while staying clickable.
- Lower proof rows render the same sample's discarded quote, disagreeing sources, and run summary with the app's own components.
- Palette: cool mineral paper (`#f4f6f9`) and white sheets (`#ffffff`) in light mode, deep slate (`#0f141f` / `#171e2e`) in dark mode, with cobalt controls (`#1d4ed8` with `#ffffff` text at 6.7:1; `#1a44bd` links at 7.4:1 on paper; `#7da6ff` focus rings at 7.7:1 on dark) and one citron highlighter stroke reserved strictly for verified quotes.
- Reading text contrast passes 7:1 AAA in both themes: `#333e4f` on `#f4f6f9` (10.0:1) and `#111827` on `#f7e353` (13.6:1) in light mode; `#c2cde0` on `#0f141f` (11.5:1) and `#fff7bd` on `#4a420c` (9.3:1) in dark mode. `src/ui/contrast.test.ts` checks every contrast pair automatically.
- The dark theme follows `prefers-color-scheme` unless toggled with the "Dark theme" button, and all pages declare `color-scheme`.

## Screenshots

Screenshots are in [docs/screenshots](docs/screenshots).
`landing-hero-1440.jpg`, at the top of this file, is captured from the current production build at 1440 CSS pixels wide with reduced motion on, showing the Proof Sheet hero on the "18% vs 8%" claim.
The remaining screenshots in `docs/screenshots` show earlier app state captures of the sample and error flows; the core checking behaviour they illustrate is unchanged.
