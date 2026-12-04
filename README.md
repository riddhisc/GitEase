# GitEase – Git, without the fear

An interactive Git teacher that runs entirely in your browser. No install, no account, no backend.

## What is in it

- **Animated lessons** in a split-screen format: the script on the left with the active line highlighted, an animated repo diagram on the right.
  Branching, Merge vs Rebase, Stash, Reset vs Revert, Cherry-pick.
- **A second track, "GitHub & deployment":** five animated lessons on pull requests, CI checks, the workflow file (YAML), deploying with GitHub Pages, and reading a failed build, using a real failed-build error as the worked example.
- **App-style layout:** top navigation (Learn, Find a command, Every command, Examples, Cheat sheet), a lesson sidebar, clickable step dots, a quick-check question after each lesson with progress ticks, and a filter for the command guide.
- **"Which command do I need?"** – describe a problem in your own words ("I need my old repo back") and get the command, a plain-English explanation, a safety badge and what happens if you do it wrong. It understands everyday wording and small typos, and covers 50+ common problems.
- **Every command with a real example** – what it does in a project, what happens if you skip it, what happens if you do it wrong, and how to fix it.
- **Worked examples**, a **cheat sheet** (copy as Markdown or print) and a **glossary**.
- **Reel view** – a clean vertical card of a lesson, handy for screen recording.
- Keyboard controls: `Space` play/pause, `←` `→` step.

## Run it

Open `index.html` in any browser. That is all.

## Host it

- **Vercel / Netlify:** import the repository, no build step needed.
- **GitHub Pages:** Settings → Pages → deploy from the `main` branch, root folder. (On a free GitHub account, Pages needs a public repository.)

## Limits

Everything is simulated; no real Git runs. Diagrams are simplified, and the answers in the command finder come from built-in rules, so an unusual wording can miss.

## Roadmap

- Sandbox terminal backed by a small Git engine
- "I messed up" rescue wizard
- Level 0, 1 and 3 lessons with quizzes and badges
