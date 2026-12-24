# GitEase – Git, without the fear

[![CI](https://github.com/riddhisc/GitEase/actions/workflows/ci.yml/badge.svg)](https://github.com/riddhisc/GitEase/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

An interactive Git and GitHub teacher that runs entirely in your browser. No install, no account, no backend, no build step, and no AI service. Everything is static files.

**Live demo:** https://riddhisc.github.io/GitEase/

![A GitEase lesson playing: Merge vs Rebase](assets/demo.gif)

<table>
<tr><td><img src="docs/screenshots/learn-light.png" alt="A lesson in the light theme: Merge vs Rebase"><br><sub>Lessons: script, animated diagram, caption</sub></td>
<td><img src="docs/screenshots/learn-dark.png" alt="The same lesson in the dark theme"><br><sub>Dark theme</sub></td></tr>
<tr><td><img src="docs/screenshots/sandbox.png" alt="The Sandbox: a terminal, a live commit graph and a challenge that has just been solved"><br><sub>Sandbox: a terminal, a live commit graph and checked challenges</sub></td>
<td><img src="docs/screenshots/finder.png" alt="The Finder answering: I forgot to add a file to my last commit"><br><sub>Finder: describe a problem in your own words</sub></td></tr>
<tr><td><img src="docs/screenshots/rescue.png" alt="The I messed up wizard offering a fix with a safety badge"><br><sub>"I messed up" wizard, with a safety badge on every fix</sub></td>
<td><img src="docs/screenshots/phone.png" alt="A lesson on a phone" width="45%"> <img src="docs/screenshots/hindi.png" alt="The same kind of lesson in Hindi, on a phone" width="45%"><br><sub>Phone layout, and Hindi (beta)</sub></td></tr>
</table>

**UI documentation:** [docs/UI.md](docs/UI.md) covers the lo-fi wireframes, hi-fi screens, colour palette, typography, components and accessibility.

## What is inside

### 26 animated lessons in 6 groups
Each lesson is a short "video-style" walkthrough: the script on the left with the active line highlighted, an animated diagram on the right, a plain-English caption, and clickable step dots. The sidebar groups fold away, and the group you are in stays open.

**Level 0: start here**
1. Your First Repository

**Git basics**
2. Branching
3. Merge vs Rebase
4. Stash
5. Reset vs Revert
6. Cherry-pick
7. Merge Conflicts
8. .gitignore
9. Recover with the Reflog
10. Tags & Releases

**GitHub & deployment**
11. Push & Pull Request
12. CI: Automatic Checks
13. The Workflow File
14. Deploy with GitHub Pages
15. When the Build Fails

**Workflow tools**
16. Share Changes as a Patch

**Safety & collaboration**
17. Forks vs Branches
18. Branch Protection
19. Secrets in Workflows

Every lesson ends with a quick check (37 quick-check questions in all). Besides multiple choice there are three richer kinds: **put the commands in order**, **spot the mistake** in a transcript, and **predict the graph**, where the options are drawn by the real Sandbox engine so the right answer is always correct. Passing a lesson ticks it off and fills the progress meter. Questions you miss go into a **review queue** (kept in your browser) that you can work through any time.

### Learning tools
- **"I messed up" wizard:** a button in the top bar opens a short question flow (did you commit? did you push? is the branch shared?) that ends in the safest fix. It covers 22 situations, from a bad edit to a secret pushed to GitHub. Each fix shows the exact commands with a safety badge and a plain-English note, links to the matching lesson, and opens a matching practice repo or challenge in the Sandbox. Every piece of advice is rehearsed in the Sandbox engine by the tests, so it is proven to work.
- **Sandbox:** a practice repository inside your browser. Type real Git commands (`init`, `status`, `add`, `commit`, `log`, `branch`, `switch`, `checkout`, `merge`, `rebase`, `stash`, `reset`, `revert`, `cherry-pick`, `restore`, `reflog`, `tag`, `config`, `bisect`, `lfs`, `verify-commit`, plus a simulated remote and simulated commit signing) and watch the commit graph animate after every command. Each command gets a safety badge (Safe, Rewrites history, Destructive), errors are explained in plain English, and Tab completes. There are 28 starting repos for free play and 21 challenges grouped by difficulty, each with a goal, three progressive hints, a Reset button and a "Check my repo" button that checks the final state of your repo, not the commands you typed, so any valid solution passes. Lessons with a matching starting repo or challenge have a "Try this in the Sandbox" button.
- **Finder ("Which command do I need?"):** describe a problem in your own words, such as "I need my old repo back", and get up to three possible answers with the command, a plain-English explanation, a safety badge (Safe, Rewrites history, Destructive) and what happens if you get it wrong. It covers about 120 common problems and understands everyday wording and small typos. It is rule-based (keywords, synonyms and fuzzy matching), not AI, so it works offline.
- **Every command, with a real example:** 39 commands and workflow tasks. For each one: an example in a small shop-website project, what happens if you skip it, what happens if you do it wrong, and how to fix it. It has a live filter.
- **Worked examples:** 6 step-by-step situations (start and share a project, build a feature safely, a hotfix mid-work, undo a mistake, pull before you push, ship a change as a patch).
- **Cheat sheet:** 19 commands with safety badges. Copy as Markdown or print.
- **Glossary** of the terms used.

### Interface
- App-style layout: top navigation (Learn, Sandbox, Finder, Commands, Examples, Cheat sheet) with a lesson sidebar.
- **Watch full screen:** stretches a lesson to fill the whole screen, like a video. It becomes a tall reel shape on phones, loops, and hides its controls when idle.
- Light and dark themes with a toggle (follows your system setting the first time).
- Bottom tab bar on phones.
- Keyboard: `Space` play or pause, `←` `→` step, `Esc` leaves full screen.
- Printing: use your browser's print (Ctrl+P) on a lesson, the cheat sheet, the command guide or the examples for a clean black-on-white handout with every section open.
- Tested twice: hundreds of Node tests (`node --test`, nothing to install) and a real-browser smoke test (`python e2e/smoke.py`, see CONTRIBUTING) that plays every lesson, solves every challenge in the terminal and checks layout, focus, offline and print.
- Light and quick: no framework and no dependencies. A first visit fetches 63 files, 590 KB (307 KB compressed, of which about 230 KB are the two app-install icons). On a laptop the first lesson appears in about 0.4 seconds, and in about 1 second with the processor slowed 4 times (measured locally). Everything works offline after that. `tests/performance.test.mjs` keeps a size budget.
- Accessible by design: WCAG AA text colours in both themes, a skip link, visible focus rings, keyboard operable, live captions for screen readers, and reduced-motion support.

### Links, progress, offline and Hindi
- **Deep links:** every lesson, challenge, practice repo, command, section and the wizard has its own address (for example `#stash`, `#challenge/amend-message`, `#sandbox/basic`, `#command/git-init`, `#rescue`), with Copy link buttons. Opening the site with no address continues where you left off.
- **Progress and badges:** the progress pill opens a dialog with 10 badges and lets you download your progress as a file, load it in another browser (this replaces what is there, after you confirm) or clear it.
- **Finder questions:** it also uses a number in your question ("last 3 commits" becomes `HEAD~3`), avoids a command you say you do not want, and answers two-part questions ("cherry-pick it and then push") with one answer per part, and questions typed in simple Hindi.
- **Finder feedback:** each answer shows the words it matched and asks "Did this help?". When nothing matches it offers three example questions and a "Report this question" button, which adds the question to a list on your device that you can copy.
- **Offline:** after the first visit the app works without a network and can be installed. When a new version is published, a "New version ready" bar offers to reload.
- **Hindi (beta):** choose the language in the top bar. It covers the interface, the whole "I messed up" wizard, and every lesson’s title, captions and first quiz question. Lesson subtitles and tips (except in the first lesson), the command guide, examples, challenges, later quiz questions and finder questions stay in English, as do all commands and code. The translation still needs review by a native reader.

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
lessons/        lesson, guide, example and cheat-sheet content, Sandbox starting repos and challenges, all plain data
finder/         the finder's knowledge base and matcher (no DOM)
engine/         scene helpers and the renderer that draws each step
engine/git/     the mini Git engine: repository model, commands, terminal shell, commit-graph layout (no DOM)
ui/             player, tabs, finder screen, theme, full screen, keyboard
tests/          node --test suites
i18n/           Hindi (beta) interface strings and content overlays
sw.js           service worker (offline support); manifest.webmanifest makes the app installable
docs/           UI documentation, wireframes, screenshots
assets/         social image, app icons, demo GIF
.github/        CI and GitHub Pages workflow
```

## How it works

- **Lessons are data.** A lesson is an object with a script (`lines`), a list of `steps`, a quick-check question and short text. Each step names the line to highlight, a caption and a scene. See [CONTRIBUTING.md](CONTRIBUTING.md) for the format.
- **Scenes** are one of three kinds: a commit diagram drawn from small items (commits, edges, branch pills, labels) that animate between steps; a two-box view (for example working tree and stash, or your computer and GitHub); or a pipeline of job cards (waiting, running, passed, failed, skipped) used for CI and deployment.
- **The Sandbox engine** (`engine/git/`) keeps a repository as plain data (commits with full snapshots, branches, tags, HEAD, staging area, stash, reflog, a simulated remote). Each command is a function that returns output, an error with a plain-English explanation, and a safety label. Merges use a line-based three-way merge, so conflicts and rebases behave like the real thing. The commit graph is computed from the repo and drawn by the same renderer as the lessons.
- **The finder** turns your sentence into stems (with a synonym table and typo tolerance) and scores it against keyword phrases for each problem.
- **Saved in your browser** (`localStorage`): theme, language, passed lessons, solved challenges, questions to review, finder misses, your last lesson and badges. Nothing is sent anywhere. The service worker also caches the app files.

## Deploy it

The workflow in `.github/workflows/ci.yml` runs the tests on every push and pull request, and publishes the site to GitHub Pages when you push to the main branch.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**. (On a free GitHub account, Pages needs a public repository.)

It also works on Vercel or Netlify: import the repository and leave the build command empty.

## Limits

- Everything is simulated; no real Git runs. Diagrams are simplified.
- The Sandbox covers the commands above, plus `.gitignore` and `git rm`. It does not support `rebase -i`, `clean`, `bisect`, `config`, `clone`, or reverting and cherry-picking merge commits, and the remote is a single simulated one with no other users. Files are plain text in one flat folder.
- Hindi is partial and in beta. The Finder understands a small list of Hindi words (`finder/hindi.js`, not yet reviewed by a native reader); its answers stay in English. The seven newest lessons are English only for now.
- Signing and Git LFS in the Sandbox are simulations: there are no real keys or LFS server, and `git bisect run` is not available.
- Progress lives in one browser; use the download and load buttons to move it.
- The finder uses built-in rules, so an unusual wording can miss. It then suggests words to try.

## Roadmap

1. ✅ Foundation: modules, tests, CI, metadata
2. ✅ Mini Git engine, Sandbox terminal and challenge mode
3. ✅ "I messed up" rescue wizard, eight new lessons and richer quick checks
4. ✅ Polish: finder feedback, badges, offline PWA, deep links, Hindi (beta), accessibility pass
5. ✅ Hardening: fuzz-tested engine, wider finder coverage, Hindi for every lesson (beta)
6. ✅ Finder depth: handles "don't delete" style questions, suggests examples when nothing matches, first-visit card
7. ✅ New lessons (bisect, signing commits, Git LFS) with Sandbox support, two-part and Hindi questions in the Finder
8. ✅ Finder gaps closed: counts ("last 3 commits"), concept answers (HEAD, merge vs rebase), refused commands ("never use reset"), force push, git mv, dropped stash
9. ✅ More content: four lessons (squash commits, fast-forward merges, git clean, undo a merge), `git clean` in the Sandbox, four challenges and the Finder answers to match
10. ✅ Polish: all tabs reachable at laptop widths, printable handouts, page structure and tap-target fixes, the last finder gaps closed
11. ✅ Showcase: current screenshots, demo and social image, wireframes and palette, an architecture guide, docs links and a size budget under test
12. ✅ Browser tests: a Python and Playwright smoke test that plays every lesson, solves every challenge in the real terminal and checks layout, focus, offline and print, run in CI as its own job (this release)

## Contributing

Pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

[MIT](LICENSE)
