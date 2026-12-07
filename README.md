# GitEase – Git, without the fear

An interactive Git and GitHub teacher that runs entirely in your browser. No install, no account, no backend, and no AI service. Everything is a single static page.

**Live demo:** https://riddhisc.github.io/GitEase/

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

Open `index.html` in any browser. That is all.

## Deploy it

- **GitHub Pages:** Settings → Pages → deploy from the `main`/`master` branch, root folder. (On a free GitHub account, Pages needs a public repository.)
- **Vercel / Netlify:** import the repository. No build step is needed.

## How it works

One file, `index.html`, with plain HTML, CSS and JavaScript. There are no dependencies, no build step and no network requests.

- **Lessons are data.** A lesson is an object with a script (`lines`), a list of `steps`, a quick-check question and short text. Each step names the line to highlight, a caption and a scene.
- **Scenes** are one of three kinds: a commit diagram drawn from small items (commits, edges, branch pills, labels) that animate between steps; a two-box view (for example working tree and stash, or your computer and GitHub); or a pipeline of job cards (waiting, running, passed, failed, skipped) used for CI and deployment.
- **The finder** turns your sentence into stems (with a synonym table and typo tolerance) and scores it against keyword phrases for each problem.
- **Saved in your browser** (`localStorage`): your theme and which quick checks you passed. Nothing is sent anywhere.

To add a lesson, add one object to the `L` list with its steps and quick-check question. The sidebar, step dots, progress meter and full-screen mode pick it up automatically.

## Limits

- Everything is simulated; no real Git runs. Diagrams are simplified.
- The finder uses built-in rules, so an unusual wording can miss. It then suggests words to try.

## Roadmap

- Sandbox terminal backed by a small Git engine, so you can type commands and watch the diagram react
- "I messed up" rescue wizard
- More lessons (branch protection, secrets in workflows, Level 0 basics) with badges
