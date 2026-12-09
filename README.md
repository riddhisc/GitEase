# GitEase – Git, without the fear

[![CI](https://github.com/riddhisc/GitEase/actions/workflows/ci.yml/badge.svg)](https://github.com/riddhisc/GitEase/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

An interactive Git and GitHub teacher that runs entirely in your browser. No install, no account, no backend, no build step, and no AI service. Everything is static files.

**Live demo:** https://riddhisc.github.io/GitEase/

![A GitEase lesson playing: Merge vs Rebase](assets/demo.gif)

![GitEase lesson player in light theme](docs/screenshots/learn-light.png)

**UI documentation:** [docs/UI.md](docs/UI.md) covers the lo-fi wireframes, hi-fi screens, colour palette, typography, components and accessibility.

## What is inside

### 11 animated lessons in three tracks
Each lesson is a short "video-style" walkthrough: the script on the left with the active line highlighted, an animated diagram on the right, a plain-English caption, and clickable step dots.

**Git basics**
1. Branching
2. Merge vs Rebase
3. Stash
4. Reset vs Revert
5. Cherry-pick

**GitHub & deployment**
6. Push & Pull Request
7. CI: Automatic Checks
8. The Workflow File (GitHub Actions YAML)
9. Deploy with GitHub Pages
10. When the Build Fails (reading a failed run and fixing it)

**Workflow tools**
11. Share Changes as a Patch (`git diff`, `git apply`, `git checkout -- file`)

Every lesson ends with a quick-check question. Correct answers tick the lesson off and fill the progress meter.

### Learning tools
- **Finder ("Which command do I need?"):** describe a problem in your own words, such as "I need my old repo back", and get up to three possible answers with the command, a plain-English explanation, a safety badge (Safe, Rewrites history, Destructive) and what happens if you get it wrong. It covers about 64 common problems and understands everyday wording and small typos. It is rule-based (keywords, synonyms and fuzzy matching), not AI, so it works offline.
- **Every command, with a real example:** 31 commands and workflow tasks. For each one: an example in a small shop-website project, what happens if you skip it, what happens if you do it wrong, and how to fix it. It has a live filter.
- **Worked examples:** 6 step-by-step situations (start and share a project, build a feature safely, a hotfix mid-work, undo a mistake, pull before you push, ship a change as a patch).
- **Cheat sheet:** 15 commands with safety badges. Copy as Markdown or print.
- **Glossary** of the terms used.

### Interface
- App-style layout: top navigation (Learn, Finder, Commands, Examples, Cheat sheet) with a lesson sidebar.
- **Watch full screen:** stretches a lesson to fill the whole screen, like a video. It becomes a tall reel shape on phones, loops, and hides its controls when idle.
- Light and dark themes with a toggle (follows your system setting the first time).
- Bottom tab bar on phones.
- Keyboard: `Space` play or pause, `←` `→` step, `Esc` leaves full screen.
- Accessible by design: keyboard operable, live captions for screen readers, and reduced-motion support.

## Run it

The code uses ES modules, which browsers block when a page is opened straight from disk. Serve the folder with any static server:

```
python -m http.server 8000
```

then open http://localhost:8000. There is nothing to install or build.

## Test it

```
node --test
```

Uses Node's built-in test runner (Node 18 or newer, nothing to install). The tests check every lesson's data, the finder's answers for real phrasings (including typos), that this README's numbers match the app, and that the page's element ids match the code.

## Project layout

```
index.html      page markup, metadata and the entry script
styles.css      all styling (light and dark themes, full screen, phone layout)
lessons/        lesson, guide, example and cheat-sheet content as plain data
finder/         the finder's knowledge base and matcher (no DOM)
engine/         scene helpers and the renderer that draws each step
ui/             player, tabs, finder screen, theme, full screen, keyboard
tests/          node --test suites
docs/           UI documentation, wireframes, screenshots
assets/         social image, touch icon, demo GIF
.github/        CI and GitHub Pages workflow
```

## How it works

- **Lessons are data.** A lesson is an object with a script (`lines`), a list of `steps`, a quick-check question and short text. Each step names the line to highlight, a caption and a scene. See [CONTRIBUTING.md](CONTRIBUTING.md) for the format.
- **Scenes** are one of three kinds: a commit diagram drawn from small items (commits, edges, branch pills, labels) that animate between steps; a two-box view (for example working tree and stash, or your computer and GitHub); or a pipeline of job cards (waiting, running, passed, failed, skipped) used for CI and deployment.
- **The finder** turns your sentence into stems (with a synonym table and typo tolerance) and scores it against keyword phrases for each problem.
- **Saved in your browser** (`localStorage`): your theme and which quick checks you passed. Nothing is sent anywhere.

## Deploy it

The workflow in `.github/workflows/ci.yml` runs the tests on every push and pull request, and publishes the site to GitHub Pages when you push to the main branch.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**. (On a free GitHub account, Pages needs a public repository.)

It also works on Vercel or Netlify: import the repository and leave the build command empty.

## Limits

- Everything is simulated; no real Git runs. Diagrams are simplified.
- The finder uses built-in rules, so an unusual wording can miss. It then suggests words to try.

## Roadmap

1. ✅ Foundation: modules, tests, CI, metadata (this release)
2. Mini Git engine and a sandbox terminal with challenge mode
3. "I messed up" rescue wizard and more lessons (merge conflicts, `.gitignore`, reflog, tags, forks, branch protection, secrets)
4. Polish: finder feedback, badges, offline PWA, deep links, translations, accessibility pass

## Contributing

Pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

[MIT](LICENSE)
