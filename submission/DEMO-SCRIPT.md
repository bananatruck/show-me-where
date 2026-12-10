# Demo script: Show Me Where (2 minutes 44 seconds)

This is the script of the first demo video, https://youtu.be/84WYooD9sKA, which is no longer the submitted one.
The submitted video is now the narrated 1 minute 10 second video described under "Video" in `submission/DEVPOST.md`.
The first video is a silent screen recording with burned-in captions, made on 2026-12-01 from a local production build served under `/show-me-where/` in headless Chromium at 1440 CSS pixels wide, encoded at 1920x1080.
It shows the app's built-in sample run: the paragraph, the five sources and the model replies are hand-written and synthetic, and no live model call is made.
No key was available, so live mode is shown but not run.
The captions below are the exact caption text, with the time each one starts.
A narrated version can follow the same scenes; the narration must say that the sample is synthetic.

## 0:00 Title card

- 0:00: "This video shows the app's built-in sample run. Its paragraph, sources and model replies are hand-written and synthetic."

## 0:07 Paste step, sample run selected, the yellow synthetic label in view

- 0:07: "No live model call is made in this video. The yellow note on screen says the same."
- 0:14: "Step 1: the student pastes a paragraph with citations and its reference list."

## 0:20 The text box scrolls to the reference list and back

- 0:20: "The sample uses APA author-year citations, with the reference list under a References heading."

## 0:27 Hover and click Find claims

- 0:27: "Click Find claims."

## 0:30 Step 2: the claims list

- 0:30: "Step 2 lists every cited claim with its sources, including two sources in one bracket and a narrative citation."
- 0:38: "The sentence with no citation is listed under Not checked, not silently dropped."

## 0:45 Step 2: the sources list

- 0:45: "Four sample sources have hand-written text. The Fernsby source has none, as a missing source would."

## 0:52 Hover and click Check claims; step 3 appears and the highlights draw

- 0:52: "Click Check claims. The sample replays its hand-written replies through the same checks a live run uses."

## 0:57 First result

- 0:57: "Supported, in the model's reading. The highlighted sentence was found word for word in the source, shown between its neighbours."
- 1:06: "The app checks that the quote is really in the source. Whether it backs the claim is the model's reading, and the page says so."

## 1:14 Second and third results

- 1:14: "Partly supported. The claim says 18%, the source says 8%, and the app's own number check flags it."
- 1:23: "Here the sample reply quotes a sentence that is not in the source. The app discards that grade and says Cannot tell."

## 1:33 The caffeine result

- 1:33: "Two sources: one supports the claim and one does not. The app says Sources disagree instead of picking one."

## 1:44 Last two results and the summary panel

- 1:44: "Blue light: the sample reply itself says Cannot tell, with its reason. Fernsby has no source text, so it is Source not reachable."
- 1:53: "The summary says what the app checked and what it did not. Model: hand-written replies. Outside services called: none."

## 2:04 Dark theme on, then off

- 2:04: "A dark theme is built in."

## 2:11 Back to the top; switch to Live with your key; no key is entered and nothing is run

- 2:11: "Live with your key: bring your own OpenRouter key. Only free model ids ending in :free are accepted."
- 2:19: "In a live run, DOIs go to Europe PMC and OpenAlex, and each claim with its source text goes to OpenRouter. The key stays in page memory only."
- 2:29: "Live mode was not run for this video: no key was available, so nothing here comes from a real model."

## 2:36 End card with the live and repository links

- 2:36: "Every grade comes with the source sentence behind it, or no grade is given."
