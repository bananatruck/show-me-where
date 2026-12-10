# Show Me Where

Paste a paragraph that cites sources, and Show Me Where checks each cited claim against the cited source, showing the exact source sentence behind every grade.
If the model's quote is not a whole sentence found word for word in the source, the app throws the grade away and says "cannot tell".

Built for SLAY HACKS 2026.
The full design is in [SPEC.md](SPEC.md), and the submission text is in [submission/DEVPOST.md](submission/DEVPOST.md).

![The landing page hero: the app running its synthetic sample, ending on a claim with its source sentence highlighted](docs/screenshots/landing-hero-1440.jpg)

## Status

- The sample run works end to end with no key, and is labelled on screen as a synthetic, hand-written example.
- Live mode is built: citation parsing, source fetching from Europe PMC and OpenAlex, the OpenRouter call, and every check.
- The live model call has been tested only against a recorded HTTP 401 reply and a hand-written reply in the documented response shape. It has not yet run with a real key. Until it has, nothing in this repository claims a real model result.
- Live at https://bananatruck.github.io/show-me-where/, which opens on a landing page; the app itself is at https://bananatruck.github.io/show-me-where/app/, one click from the landing page ("Try the sample" or "Open the app"). `.github/workflows/pages.yml` deploys the static build to GitHub Pages under `/show-me-where/` on every push to `main`, after lint, type-check, tests and build pass.

## Run it

You need Node 26 and pnpm 10.

```sh
pnpm install
pnpm dev        # local dev server: the landing page at /show-me-where/, the app at /show-me-where/app/
pnpm test       # unit and component tests
pnpm lint
pnpm typecheck
pnpm build      # static files in dist/: index.html (landing page) and app/index.html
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
8. A kept quote is shown highlighted between the sentences before and after it, with warnings when the claim has a number or a negation the quote lacks, or the quote has a negation, a hedge, or earlier-work wording that the claim lacks.
9. Both `supported` and `partly_supported` count as backing grades.
   If every cited source has a backing grade, the headline is `partly_supported` when any source has that grade, otherwise `supported`.
   If some sources back the sentence and others do not, it reads "Not every cited source backs it".
   The exception is a `supported` source paired with a `not_supported` source, which gives "Sources disagree".

## What it does not do

- It does not decide whether a quote really backs a claim. That is the model's reading, and the page says so beside every quote.
- It does not read paywalled papers, PDFs, or web pages. Paste their text instead.
- It does not support citation styles other than numbered and APA author-year.
- It does not judge whether a source is trustworthy.
- Its prompt-injection defences (a per-call random fence around the student's text and the source, the rules repeated after them, links stripped from model text, and quotes that share no key word with a claim that has extractable key words discarded) lower the risk from hostile text but do not remove it. A hostile source could still steer the model to a real sentence that shares a word with the claim.
- Sentence boundaries come from a rule-based splitter. It knows common abbreviations, dotted initials such as "J.A." and "U.S.", and ellipses, but an abbreviation it does not know can still end a sentence early, which could let a quote start mid-sentence.
- A reference line that does not look like the start of an entry is joined to the entry above it. Step 2 shows every source's full text, so check it there.
- A DOI containing `<` or `>` (old Wiley SICI DOIs) is cut short and will not be found; paste that source's text instead.

## Outside services it calls

In the sample run, none.
In a live run, and only then:

| Service | What is sent | Why |
|---|---|---|
| Europe PMC REST API (`www.ebi.ac.uk/europepmc/webservices/rest`) | The DOI | Find and read open-access full text |
| OpenAlex (`api.openalex.org`) | The DOI | Read the abstract when there is no open-access full text |
| OpenRouter (`openrouter.ai/api/v1/chat/completions`) | Each claim and its source text, with your key | Ask a free model for its reading |

Your key is kept only in the page's memory. It is never written to browser storage, because storage is shared by every page on the same github.io address, and it is forgotten when you switch to the sample run or close the page.
There is no server, proxy, or analytics of ours.
Fonts are bundled with the app, so no font service is called.

## Third-party code and licences

| What | Source | Licence | How it is used |
|---|---|---|---|
| Highlighter component | Magic UI, `apps/www/registry/magicui/highlighter.tsx` | MIT | Adapted in `src/ui/Highlighter.tsx` with the notice kept; draws the highlighter stroke behind the verified quote |
| rough-notation 0.5.1 | npm | MIT | Draws the stroke for the highlighter |
| Space Grotesk | `@fontsource/space-grotesk` | SIL OFL 1.1 | Headline typeface, weight 500, Latin subset, bundled |
| DM Sans | `@fontsource/dm-sans` | SIL OFL 1.1 | Text typeface for the interface, student text and source passages, weights 400, 400 italic and 600, Latin subset, bundled |
| JetBrains Mono | `@fontsource/jetbrains-mono` | SIL OFL 1.1 | Code and identifiers, weight 400, Latin subset, bundled |
| React, React DOM, scheduler | npm | MIT | Bundled into the site; the build drops their licence headers, so the notices file carries them |
| Vite, Vitest, ESLint, TypeScript | npm | MIT or Apache-2.0 | Build and test tooling, not shipped |

The full licence texts for these, including the SIL Open Font License for the bundled fonts, are in [public/THIRD_PARTY_NOTICES.txt](public/THIRD_PARTY_NOTICES.txt), which ships with the site and is linked from its footer.
Show Me Where itself is released under the [MIT License](LICENSE).

Considered and not used:

- React Bits: its licence (MIT plus Commons Clause) allows its components inside an app like this one, but the ones that fit the highlight moment (TrueFocus, BlurText, FadeContent) need the `motion` or `gsap` library, and the highlighter stroke is already drawn here. The way the sentences around a quote settle to a softer ink after the stroke lands is plain CSS in `src/styles.css`, inspired by TrueFocus; no React Bits code is copied. The landing page and its walkthrough use no React Bits component either: the walkthrough is the app's own components, and its motion is CSS.
- 21st.dev: not used; the one component this design needed came from Magic UI.

## Design

The site opens on a landing page that shows the real app at work, then hands over to the app at `/app/`.
Both pages share one set of colour tokens and three self-hosted fonts in `src/styles.css`.

- The hero runs the app's own pipeline (`src/sampleRun.ts`) and its result component on the bundled synthetic sample, in a loop: paste, find claims, check, then two results, ending on the claim "rose by 18%" with the source sentence "rose by 8%" highlighted. It is live, not a recording.
  A "Pause the walkthrough" button stops it, and under reduced motion it is a still of the last step with no button.
  The window carries the same "Synthetic sample" label and disclosure as the app.
- The proof blocks lower on the page render the same sample's discarded quote, disagreeing sources and summary with the app's own components.
- Accent: highlighter yellow `#ffd23f`, used as a fill only, with ink `#151413` on it (12.7:1).
  Yellow fails as text or as a focus ring on the light canvas (1.2:1), so text, focus rings and markers there use a dark amber, `#7a5600` (5.6:1 on the canvas, 4.6:1 on the yellow).
  In the dark theme the focus ring is the yellow itself (13.5:1 on the dark canvas).
- The highlight behind a verified quote is `#ffd23f` with ink on it (12.7:1) in the light theme, and a deep amber `#5c4d0c` with `#fff6cf` on it (7.7:1) in the dark theme, because a bright stroke under light text would leave unreadable gaps. `src/ui/contrast.test.ts` checks these pairs.
- The dark theme follows the system setting (`prefers-color-scheme`) unless the reader picks one with the "Dark theme" button, and both pages declare `color-scheme`, so a browser's automatic dark mode does not recolour them on its own.
- The painted panel behind the hero is an SVG drawn for this site (`src/landing/PaintPanel.tsx`): bands of amber pulled into brush strokes by an `feTurbulence` displacement. It does not move.

## Screenshots

All screenshots are from a local build in Chrome, at 1440 or 390 CSS pixels wide, and are in [docs/screenshots](docs/screenshots).
`landing-hero-1440.jpg`, at the top of this file, was taken on 2026-12-03 from the current build with reduced motion on, so it shows the walkthrough's last step.
The other twelve show the app before the 2026-12-03 restyle (an earlier colour scheme and fonts, and the app at the site's root rather than at `/app/`); the screens, wording and behaviour they show are unchanged.
The sample screens show the synthetic example.
The live-mode error screens used a placeholder key that is not a real key.
For the bad-key screen, retaken on 2026-12-01, the browser answered the OpenRouter request with the recorded 401 reply in `src/fixtures/openrouter/unauthorized.recorded.json`, so no request left the machine.

## How it was built

The project was built by AI coding agents directed by Kesh and reviewed by independent automated reviewers.
