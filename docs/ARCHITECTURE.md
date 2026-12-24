# GitEase architecture

GitEase is plain HTML, CSS and JavaScript modules. There is **no backend, no build step, no runtime dependency and no AI service**. Everything, including the Git simulator, runs in the browser, and the same code runs in Node for the tests (`node --test`).

## The idea in one picture

```
 data (pure, no DOM)                     engine (pure, no DOM)            screens (DOM)
 ┌───────────────────┐                ┌─────────────────────┐        ┌───────────────────┐
 │ lessons/*.js      │──steps────────▶│ engine/render.js    │───────▶│ ui/player.js      │
 │ finder/intents.js │                │ engine/git/*.js     │◀──────▶│ ui/sandbox.js     │
 │ lessons/rescue.js │                │ finder/matcher.js   │───────▶│ ui/finder-ui.js   │
 └───────────────────┘                └─────────────────────┘        └───────────────────┘
        ▲  tests read the same data and engine, no browser needed
```

Content lives in data files. Logic that decides things (matching a question, running a Git command, checking a challenge) is pure functions on that data. The `ui/` files only read data, call those functions and draw the result. That is why almost everything can be tested in Node.

## Folders

| Path | What it holds |
| --- | --- |
| `index.html`, `styles.css` | The one page and all styling (light and dark themes, print rules, phone layout) |
| `lessons/` | Lesson content (`basics.js`, `github.js`, `everyday.js`, `collab.js`, `tools.js`, `further.js`, `level0.js`), quick-check questions (`quizzes.js`), Sandbox practice repos (`presets.js`), challenges (`challenges.js`), the "I messed up" flow (`rescue.js`), badges and progress files (`progress-data.js`), deep links (`routes.js`) |
| `engine/` | `engine/render.js` draws a lesson step as boxes or a commit graph, and `engine/git/` is the Git simulator |
| `engine/git/` | `repo.js` (repository as plain data), `commands.js` (the Git commands), `extras.js` (config, signing, bisect, LFS, clean), `shell.js` (the terminal: file commands plus git, and the safety label of each line), `text.js` (diff and three-way merge), `graph.js` (repository to diagram) |
| `finder/` | The "Which command do I need?" search: `intents.js` (the knowledge base), `matcher.js` (matching), `hindi.js`, `suggest.js`, `misses.js` |
| `ui/` | One small module per screen or feature, wired together by `main.js`. No framework |
| `i18n/` | Hindi (beta) strings and content overlays |
| `sw.js`, `manifest.webmanifest` | Offline support and installability |
| `tests/` | The Node test suites |
| `e2e/` | `e2e/smoke.py`: browser smoke tests (Python and Playwright), run in CI as a separate job |
| `docs/` | UI notes (`UI.md`), this file, wireframes, screenshots, and the translation review generator |

## How the pieces work

**Lessons.** A lesson is data: a script (`lines`), a list of `steps` (each one a caption plus a scene), a "when to use it" and "common mistake" text, and a first quiz question. `lessons/index.js` groups them, numbers them and adds the sidebar subtitle. `engine/render.js` turns a step's scene into SVG or boxes. `ui/player.js` steps through it.

**The Git simulator.** A repository is plain data (`engine/git/repo.js`): commits, branches, index, working folder, stash, config and so on. A command is a function `(repo, argv) → {out, err, info, risk}`. Errors are friendly messages, never exceptions: `tests/fuzz.test.mjs` runs thousands of random command sessions from a fixed seed to prove it. Names such as `constructor` that are special in JavaScript are refused politely. Signing and Git LFS are simulated, and `git bisect run` is not available.

**Sandbox and challenges.** `ui/sandbox.js` connects a terminal to the simulator and redraws the graph after every command. A challenge is a starting repo, a goal, three hints and a `check(repo)` that looks only at the **final state**, so any correct route passes. Every challenge also has a `solution` that the tests run to prove it can be solved.

**Finder.** `finder/matcher.js` turns a sentence into stems (synonyms, typo tolerance, a small Hindi word list), scores it against each intent's phrases and returns the best three. It is rules and keywords, not AI, so it works offline. It also handles simple negation ("don't delete..."), numbers ("last 3 commits"), two-part questions ("... and then push") and plain "what is ..." questions. Each answer carries a safety label (Safe, Rewrites history, Destructive).

**Language.** English is the source. `ui/i18n.js` wraps interface text in `t('...')` and `i18n/` maps exact English strings and content ids to Hindi. Anything untranslated falls back to English. Commands and code are never translated.

**Storage.** Everything is in the browser's `localStorage`, under a few keys: `ge` (passed lessons), `ge-ch` (solved challenges), `ge-miss` (quiz questions to review), `ge-fmiss` (finder questions to improve), `ge-last`, `ge-badges`, `ge-theme`, `ge-lang`, `ge-rescued`, `ge-onboard`. `lessons/progress-data.js` exports and imports a progress file with strict validation.

**Offline.** `sw.js` caches every file the app runs (the `PRECACHE` list) under a versioned name. `tests/pwa.test.mjs` fails if a file is missing from the list. When the version changes, visitors see a "New version ready" bar.

## Adding things

- **A lesson:** add an object to a file in `lessons/` (copy a neighbour), give it an id, and register a subtitle in `lessons/index.js`. The tests check its shape, captions and quiz. New lessons show in English until Hindi is added (see `tests/i18n.test.mjs`).
- **A finder answer:** add an intent to `finder/intents.js` (phrases, command, explanation, safety label, what if it goes wrong) and a few phrasings to `tests/finder.test.mjs`. Questions the finder still gets wrong are kept as skipped tests, not hidden.
- **A challenge:** add a practice repo in `lessons/presets.js` and an entry in `lessons/challenges.js` with a `check` and a `solution`.
- **A Git command in the simulator:** add it to `TABLE` in `engine/git/commands.js`, give it a safety label in `shell.js`, add its words to `tests/fuzz.test.mjs`, and list new files in `sw.js`.

## Tests and delivery

`node --test` runs every suite in `tests/` with no install step. They cover the engine (including the fuzz test), every lesson and challenge, the finder (hundreds of real phrasings), Hindi coverage, colour contrast, page structure, layout rules, the offline file list, documentation links and the CI file. A size budget (`tests/performance.test.mjs`) keeps the first load light. Real-browser checks (`e2e/smoke.py`) cover what Node cannot see: layout, focus, offline use, and every challenge solved through the real terminal. `.github/workflows/ci.yml` runs them on every push and pull request, and on `master` it publishes the site to GitHub Pages only if they pass.
