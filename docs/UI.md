# GitEase UI documentation

How GitEase looks and why. Every colour, size and behaviour below was read from the app's own styles (`styles.css` and the `ui/` modules), and every screenshot is the real app, not a mock-up.

**Contents:** [Goals](#1-design-goals) · [Information architecture](#2-information-architecture) · [Lo-fi wireframes](#3-lo-fi-wireframes) · [Hi-fi designs](#4-hi-fi-designs) · [Colour system](#5-colour-system) · [Typography](#6-typography) · [Layout and shape](#7-layout-spacing-and-shape) · [Components](#8-components) · [Motion](#9-motion) · [Responsive behaviour](#10-responsive-behaviour) · [Accessibility](#11-accessibility) · [Design decisions](#12-design-decisions) · [Known gaps](#13-known-gaps-and-next-steps)

## 1. Design goals

1. **Show, do not tell.** Every command is a short animation: the line you are reading is highlighted and the diagram reacts to it. The split-screen lesson format (script on the left, animated diagram on the right) comes from the short Git explainer reel this project was modelled on.
2. **Calm, not scary.** Git feels risky, so the UI uses plain words, one accent colour, and colour that *means* something (green is safe, amber rewrites history, red destroys).
3. **Works anywhere, needs nothing.** One static page: no account, no backend, no AI service. It must work on a phone, a laptop and a projector.

## 2. Information architecture

```
GitEase
├── Learn            26 animated lessons in 6 collapsible groups, each with a quick check
├── Sandbox          practice repo, live graph, 14 challenges
├── Finder           describe a problem, get up to 3 answers
├── Commands         39 commands: example, if you skip it, if you do it wrong, fix
├── Examples         6 step-by-step situations
├── Cheat sheet      19 commands with safety badges, glossary
├── "I messed up" wizard (top bar, opens as a dialog)
└── Review missed questions (appears in the Learn sidebar when you have some)
```

**Main flow:** pick a lesson, press play, step through with the dots, answer the quick check (a correct answer ticks the lesson and fills the progress meter). **Rescue flow:** press "I messed up", answer a few questions, follow the fix.

## 3. Lo-fi wireframes

Grey-box structure of each main screen, drawn from the final layout. The numbers match the lists under each image.

### Learn (desktop)
![Lo-fi wireframe of the desktop Learn screen](wireframes/learn-desktop.svg)

1. Header: logo, five section pills, progress meter, theme toggle
2. Lesson sidebar in labelled groups, each lesson with a number badge
3. Player window: title bar, script on the left, animated diagram on the right, caption pill
4. Lesson title and clickable step dots
5. Controls: Back, Play, Next, Restart, speed, Copy commands, Watch full screen
6. Three info cards: when to use it, common mistake, quick check

### Learn (phone)
![Lo-fi wireframe of the phone Learn screen](wireframes/learn-mobile.svg)

1. Slim top bar (logo, progress, theme toggle)
2. The sidebar becomes a swipeable row of lesson chips; the player stacks script above diagram
3. The five sections move to a bottom tab bar

### Watch full screen
![Lo-fi wireframe of Watch full screen](wireframes/watch-full-screen.svg)

1. Script fills the left 38 percent, big text
2. Diagram fills the right 62 percent
3. Large caption, lesson title and step dots at the bottom
4. Controls float over the bottom and fade after 3 seconds without movement

### Finder
![Lo-fi wireframe of the Finder screen](wireframes/finder.svg)

1. Same header, Finder selected
2. Search box with a Find button
3. Tappable example questions
4. Up to three result cards, each with a command block, safety badge, plain-English text and "if you do it wrong"

## 4. Hi-fi designs

Real screenshots of the finished app.

| | |
|---|---|
| ![Learn screen, light theme](screenshots/learn-light.png) **Learn, light theme.** Merge vs Rebase: two stacked diagrams advance together. | ![Learn screen, dark theme](screenshots/learn-dark.png) **Learn, dark theme.** The Stash lesson uses two boxes (working tree, stash). |
| ![Pipeline lesson](screenshots/pipeline-lesson.png) **Pipeline scene.** Job cards for CI and deployment (here, reading a failed build). | ![Finder](screenshots/finder.png) **Finder.** "I need my old repo back" gives three possible meanings. |
| ![Watch full screen](screenshots/watch-full-screen.png) **Watch full screen.** The lesson stretched to the whole screen, controls hidden. | ![Phone layout](screenshots/mobile.png) **Phone, dark theme.** Bottom tab bar and stacked player. |

## 5. Colour system

![Colour palette](palette.svg)

All colours are CSS custom properties or fixed tokens in `styles.css`. The page follows your system theme the first time, and the sun/moon button overrides it (saved in your browser).

### Roles
| Token | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | `#f4f6fb` | `#0a0d14` | Page background (with a soft blue and violet glow) |
| `--card` | `#ffffff` | `#111622` | Cards, sidebar items, inputs |
| `--bd` | `#e2e6ef` | `#212939` | Borders, unfinished step dots |
| `--fg` | `#14181f` | `#e8ecf2` | Main text |
| `--mut` | `#5d6679` | `#97a3b6` | Secondary text |
| `--ac` | `#3b5bdb` | `#6c8bff` | Accent: links, borders, focus rings |
| `--g1` / `--g2` | `#3b5bdb` / `#6741d9` | same | 135 degree gradient behind white text (active nav pill, active lesson, Play) |
| `--ok` / `--bad` | `#15803d` / `#b91c1c` | `#4ade80` / `#ff8a80` | Right and wrong feedback text |

### The terminal panel
The player is always dark, in both themes, because it is a "screen" inside the page: panel `#0d1117` (a gradient from `#0f141d` to `#0a0e15`), text `#d6dde8`, line numbers `#7d8aa0`, the word `git` in `#ff7b72`, numbers in `#79c0ff`. The active line gets a `#f2e15c` bar at 18 percent opacity with a solid left edge. Window dots are `#ff5f57`, `#febc2e`, `#28c840`.

### Diagram language
| Thing | Colour | Meaning |
|---|---|---|
| Commit circle | edge `#8b96a8` | A saved snapshot, labelled A, B, C |
| New commit | fill `#1f9d4d`, edge `#4ade80`, glow | Created by the command just run (M, C&prime;, N) |
| Selected commit | ring `#f2e15c` | The commit a command points at (cherry-pick) |
| Faded commit | 30 percent opacity, red "dropped" label | Removed from the branch but not deleted |
| Dashed line | `#c9d36b` | "This is a copy of that" |
| `main` pill | `#1d3a63` / `#8fc1ff` | Blue |
| `feature` pill | `#3b2a5e` / `#cfb3ff` | Purple |
| `HEAD` pill | `#4a5a12` / `#e3f26b` | Yellow-green: where you are |
| "Git" tag | `#4a3417` / `#ffb454` | Orange label in the title bar |

### Meaning colours
| Meaning | Colour | Where |
|---|---|---|
| Safe | green `#22c55e` (badge `#d9f5e3` on `#116b35`) | Finder badge and card edge, cheat sheet, passed jobs `#2ea043` |
| Rewrites history | amber `#f59e0b` (badge `#fff0cc` on `#8a5a00`) | Finder badge and card edge, "common mistake" card |
| Destructive or failed | red `#ef4444` / `#e5534b` (badge `#fde0de` on `#a31d14`) | Finder badge, failed jobs, wrong quiz answer |
| Running | blue `#4c9aff` | Active job card (pulses) |
| Info | accent `#4c6ef5` | "When would I use this" card edge |

**Rule:** colour is never the only signal. Every job card also has an icon (check, cross, dot, dash, circle), every badge has a word, and every node has a letter.

### Contrast check (WCAG 2.1)
Measured from the exact values above. AA needs 4.5:1 for normal text.

| Pair | Colours | Ratio | Result |
|---|---|---|---|
| Body text, light | `#14181f` on `#f4f6fb` | 16.46:1 | Pass |
| Muted text on page, light | `#5d6679` on `#f4f6fb` | 5.33:1 | Pass |
| Muted text on card, light | `#5d6679` on `#ffffff` | 5.77:1 | Pass |
| White on gradient start (nav, Play, lesson) | `#ffffff` on `#3b5bdb` | 5.67:1 | Pass |
| White on gradient end | `#ffffff` on `#6741d9` | 6.30:1 | Pass |
| Body text, dark | `#e8ecf2` on `#0a0d14` | 16.39:1 | Pass |
| Muted text on card, dark | `#97a3b6` on `#111622` | 7.08:1 | Pass |
| Accent on page, dark | `#6c8bff` on `#0a0d14` | 6.27:1 | Pass |
| Code text on panel | `#d6dde8` on `#0d1117` | 13.85:1 | Pass |
| git keyword on panel | `#ff7b72` on `#0d1117` | 7.51:1 | Pass |
| Line numbers on panel | `#7d8aa0` on `#0d1117` | 5.42:1 | Pass |
| main pill text | `#8fc1ff` on `#1d3a63` | 6.12:1 | Pass |
| feature pill text | `#cfb3ff` on `#3b2a5e` | 6.88:1 | Pass |
| HEAD pill text | `#e3f26b` on `#4a5a12` | 6.22:1 | Pass |
| Git pill text | `#ffb454` on `#4a3417` | 6.64:1 | Pass |
| Safe badge, light | `#116b35` on `#d9f5e3` | 5.7:1 | Pass |
| Rewrites badge, light | `#8a5a00` on `#fff0cc` | 5.25:1 | Pass |
| Destructive badge, light | `#a31d14` on `#fde0de` | 6.16:1 | Pass |

## 6. Typography

| Use | Font | Size and weight |
|---|---|---|
| Interface | system stack: `system-ui, -apple-system, Segoe UI, Roboto, sans-serif` | 16 px body, 14 px nav and controls, 12 to 13 px captions and badges |
| Lesson title | same | 22 px, 600 |
| Card headings | same | 13 px, 700, uppercase, wide letter-spacing |
| Code, scripts, labels in diagrams | `ui-monospace, Menlo, Consolas, monospace` | 13 px with 1.9 line height in the script, 12 to 13 px bold in commit nodes and pills |
| Watch full screen | same families | Sized in container units (`cqmin`) so text scales with the screen |

No web fonts are loaded, so the page is fast and works offline; it looks native on each device.

## 7. Layout, spacing and shape

- **Page:** content width up to 1360 px, 20 px padding. Learn view is a 270 px sidebar and a flexible stage with a 20 px gap.
- **Player:** script column 42 percent, diagram 58 percent, minimum height 460 px.
- **Spacing scale:** 4, 8, 12, 16, 20 px (gaps and padding follow these).
- **Radius:** player 18, cards 14, details and result cards 12, inputs 14, buttons and pills fully round (999).
- **Elevation:** cards use a soft two-layer shadow; the player has a wide blue-violet glow so it reads as the focus.
- **Breakpoint:** 860 px (see below).

## 8. Components

| Component | States | Notes |
|---|---|---|
| Section pill (nav) | default, hover, current (gradient) | Emoji icon plus label; icon above label on phones |
| Lesson item | default, hover (nudges right), current (gradient), done (green badge) | Number badge, title, one-line subtitle |
| Player window | playing, paused | Traffic-light dots, filename, command label, "Git" tag |
| Script line | normal, active | Active line has a yellow edge and tint |
| Commit node | normal, new, selected, faded | Letter inside; new nodes grow in and glow |
| Branch pill | main, feature, HEAD | Slides when a branch moves |
| Box scene | filled, empty | Two boxes for stash and for local vs GitHub |
| Job card | waiting, running, passed, failed, skipped | Icon, name, detail; running one pulses |
| Step dots | past, current, future | Clickable; current is taller with a glow |
| Controls | default, hover, Play (gradient), idle (hidden in full screen) | Fully round buttons |
| Info card | when (blue), mistake (amber), quiz (green) | Coloured left edge |
| Quiz option | default, hover, correct (green), wrong (red) | Feedback text announced to screen readers |
| Finder input and chips | default, focus ring | Chips fill the input and search |
| Result card | Safe, Rewrites history, Destructive | Coloured top edge matches the badge |
| Guide item, example | closed, open | Native expandable section; the current lesson's items open themselves |
| Badge | Safe, Rewrites history, Destructive | Word plus colour |

## 9. Motion

- Switching section: 350 ms fade and rise.
- Commits scale in over 450 ms; branch and HEAD pills slide with a soft spring; faded commits drop to 30 percent opacity over 400 ms.
- Within a step, the script highlight moves first, then the diagram reacts.
- Running job cards pulse once per 1.2 s.
- Watch full screen loops with a 2.2 s pause and hides its controls after 3 s.
- `prefers-reduced-motion`: all of the above are switched off and states simply swap.

## 10. Responsive behaviour

| Screen | Behaviour |
|---|---|
| Wider than 860 px | Sidebar plus stage, top navigation, three cards in a row |
| 860 px or narrower | Sidebar becomes a swipeable row, cards stack, top navigation moves to a bottom tab bar, group headings hidden |
| Watch full screen, landscape | Script left, diagram right, everything scaled to fill the window |
| Watch full screen, portrait | Script on top, diagram below, a tall reel shape on phones |
| Print | The Cheat sheet has a Print / PDF button that opens the browser print dialog (no dedicated print layout yet) |

## 11. Accessibility

- Text colours meet WCAG AA in both themes; `tests/contrast.test.mjs` reads the colours from `styles.css`.
- A **Skip to content** link moves focus to the main area. The active section and lesson carry `aria-current="page"`.
- Visible 3 px focus rings. In dialogs, `Esc` closes; the wizard focuses its first answer and works by keyboard alone.
- `Space` plays or pauses a lesson, but on a focused button or link it presses that control.
- The site name is the page's only `h1`; each lesson title is an `h2` and the scene boxes use `h3`. The footer text sits after `main` as the page footer.
- Every control is at least 24 by 24 CSS pixels (the step dots get an invisible larger hit area). The progress pill is filled in at start-up, so it has a name on every page.
- Layout: phones (860px and below) use the bottom bar; from 861 to 1339px the tabs sit on their own row under the header; the tagline shows from 1480px.
- Printing: `@media print` hides the interface and prints the current view in black on white. A lesson prints its steps as a numbered list (`ui/print.js`).
- Live regions for captions, quiz feedback, the terminal and toasts; an `aria-label` on each diagram; reduced-motion support; meaning never relies on colour alone.

## 12. Design decisions

- **A dark panel on a light page.** It reads as a screen, keeps code legible, and means the animation colours look the same in both themes.
- **One accent.** A single blue-violet gradient marks "where you are" and "press this"; all other colours carry meaning.
- **Rule-based help, not AI.** The finder uses keywords, a synonym table and typo tolerance, so it is free, instant, private and works offline.
- **Sections instead of one long page.** Early versions read like a document; separate sections plus a bigger player make it feel like an app.
- **Full screen as a mode, not a separate page.** The same lesson data drives the normal and the full-screen view.

## 13. Known gaps and next steps

- Not yet tried with a real screen reader.
- Diagram text is in English in every language.
- No dedicated print stylesheet, so printing uses the screen layout.
- No tablet-specific layout; tablets use the desktop or phone layout depending on width.

## 14. Sandbox (Phase 2)

![The Sandbox](screenshots/sandbox.png)

A new top-level section next to Learn, using the same split as the lessons: a **terminal on the left** and a **live commit graph on the right**; on a phone they stack.

- **Challenge bar** above the terminal: a scenario picker (Free play, then challenges grouped Beginner, Intermediate, Advanced), the goal, **Check my repo**, a hint button that reveals three hints one at a time, and **Reset**. A solved challenge gets a check mark in the picker.
- **Terminal** reuses the dark panel and traffic-light bar of the lesson player. Each command is followed by a safety badge (Safe in green, Rewrites history in amber, Destructive in red, same as the Finder). Errors are red, followed by an amber "What this means" note; friendly explanations are blue. Tab completes, the up arrow repeats.
- **Graph** is drawn by the same renderer as the lessons, so commits grow in, branch labels slide and the commit HEAD is on gets the yellow ring. `main` always runs along the top row. Commits that only the reflog remembers (for example after a hard reset) stay visible but faded, like the "dropped" commits in the lessons. Tags are amber pills and remote branches grey pills.
- **Status line** under the graph: current branch, staged, changed and untracked counts, conflicts, stash size, and any merge or rebase in progress.
- **Lessons** with a matching starting repo end with a **Try this in the Sandbox** button.

## 15. Rescue wizard, quick checks and sidebar groups (Phase 3)

![The rescue wizard](screenshots/rescue.png)

- **"I messed up" button:** an amber pill in the top bar (icon only on phones). It opens a modal dialog with one question at a time, large tappable answers, **Back** and **Start over**. The result shows the title, a one-line summary, an amber warning when there is a catch, each command in a dark code block with a safety badge, a note and a Copy button, then links to the lesson and the Sandbox. Esc or a click outside closes it.
- **Sidebar groups** fold away with a chevron. The group of the lesson you are on always stays open. On phones all lessons stay in one swipeable row.

![A predict-the-graph question](screenshots/quick-check.png)

- **Quick checks** now span the full width of the lesson page and show "(2 of 3)". Kinds: multiple choice; **order** (tap commands into place, then Check); **spot the mistake** (tap a line of a dark transcript); **predict the graph** (tap one of three small dark commit graphs). Right answers turn green, wrong ones red. A wrong answer is added to the **review queue**, a dialog that serves the missed questions one at a time.

## 16. Progress, offline and Hindi (Phase 4)

- **Progress dialog:** opened from the progress pill. A Continue button, a summary line, the badge grid, then Download, Load from a file (asks before replacing) and Clear.
- **Badges:** 10 cards with an icon, name and rule; locked ones show a padlock and say so to screen readers. Earning one shows a toast.
- **Language select:** in the top bar, English or Hindi (beta). Changing it reloads the page.
- **Update bar:** "New version ready" with a Reload to update button, under the top bar. It appears only when a newer offline copy is waiting.
- **Skip link:** hidden until focused with the keyboard.
- **Narrow phones:** at 420 px and below the logo is hidden and the top bar and bottom tabs tighten; at 350 px the name is hidden too.
