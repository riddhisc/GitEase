# Contributing to GitEase

Thanks for helping people learn Git without the fear. GitEase is plain HTML, CSS and JavaScript: no framework, no bundler, no runtime dependencies, and no AI service. Please keep it that way.

## Run it

Browsers block ES modules on pages opened straight from disk, so serve the folder:

```
python -m http.server 8000
```

then open http://localhost:8000 (any static server works, for example `npx serve`).

## Test it

```
node --test
```

Needs Node 18 or newer and nothing else to install. The same command runs in GitHub Actions on every push and pull request.

## How the code is organised

| Folder | What lives there | Touches the DOM? |
|---|---|---|
| `lessons/` | All lesson, guide, example and cheat-sheet content as plain data | No |
| `finder/` | The "which command do I need?" knowledge base (`intents.js`) and matcher (`matcher.js`) | No |
| `engine/` | `scene-items.js` (helpers lessons use to describe a diagram) and `render.js` (draws a scene) | `render.js` only |
| `engine/git/` | The mini Git engine: `repo.js` (model), `commands.js`, `shell.js` (terminal, safety labels, Tab completion), `graph.js` (commit-graph layout), `text.js` (diff and merge) | No |
| `ui/` | Everything that reads or changes the page: player, tabs, finder screen, theme, full screen, keyboard | Yes |
| `tests/` | `node --test` suites for the data, the finder and consistency checks | No |

Data modules must stay DOM-free so they can be tested in Node. A test enforces this.

## Add or change a lesson

A lesson is an object in `lessons/basics.js`, `github.js` or `tools.js`:

```js
{id:'my-lesson',file:'my_lesson.sh',cmd:'git something',title:'My Lesson',
 lines:['git something','git something --else'],          // the script shown on the left
 steps:[{l:-1,c:'caption before anything runs',s:[...]},    // l = line to highlight (-1 = none)
        {l:0,c:'what the first command did',s:[...]}],
 when:'When you would use it.',mist:'The common mistake.',
 q:['Quick-check question?',['wrong','right','wrong'],1,'Why the right one is right.']}
```

Each step has a caption `c`, a script line `l`, and exactly one scene:

- `s`: a commit diagram built from `N` (commit), `E` (edge), `TIP` (branch pill, optionally with HEAD) and `X` (label) in `engine/scene-items.js`
- `b` (with `h` headings): two boxes, for example `[['app.py'],[]]` for working tree and stash
- `p` (with `t` trigger text): job cards `[name, state, detail]` where state is `ok`, `bad`, `run`, `skip` or `wait`

Lessons are numbered automatically from their position. Add the lesson to a file in `lessons/` and to the group list (`LAYOUT`) and subtitle list (`SUBS`) in `lessons/index.js`, add its commands to `lessons/guide.js`, and update the counts in the README. The tests tell you if something is inconsistent.

## Sandbox: engine, presets and challenges

- **A new git command:** add a function to `engine/git/commands.js` that returns `ok(lines, info)` or `fail(err, why)` (put the plain-English explanation in `why`), register it in the `TABLE` and `SUBCOMMANDS`, give it a safety label in `riskOf` (`engine/git/shell.js`), and add tests to `tests/engine.test.mjs`, including the error cases.
- **A starting repo:** add a script of commands to `lessons/presets.js` and a label. A test runs every script and fails on any error.
- **A challenge:** add an entry to `lessons/challenges.js` with a goal, a preset, exactly three progressive hints (no single hint may give the whole answer), a `solution` (only used by tests) and a `check(repo)` that returns the list of unmet requirements. Check the final repo state, never the commands typed. The tests prove the challenge is unsolved at the start and solved by its solution.

## Quick checks and the rescue wizard

- **Quick checks:** a lesson's first question lives with the lesson (`q`). More go in `lessons/quizzes.js` by lesson id: `order` (put the steps in order), `spot` (click the line with the mistake) or `predict` (name a starting repo, the command, and wrong commands as decoys; the option graphs are drawn by the engine, and a test checks they all look different).
- **Rescue wizard:** `lessons/rescue.js` holds the question tree (`QUESTIONS`) and the advice (`FIXES`). Every fix needs a `rehearse` block: a starting repo, the commands, and a `verify` function. The tests run it in the Sandbox engine, check that the repo is broken before and fixed after, and check each safety label against the engine's own.

## Add finder phrasings

Add or edit an intent in `finder/intents.js`: `[phrases, command, explanation, safety, if you do it wrong]`. Then add the real sentence a learner would type to `tests/finder.test.mjs`. If a phrasing misses, add the test first, watch it fail, then fix the phrases.

## Browser tests

`node --test` cannot see layout, focus or real clicks, so `e2e/smoke.py` drives a real Chromium. It needs Python 3 and Playwright (test tooling only, nothing the site uses):

```
pip install playwright
python -m playwright install chromium
python e2e/smoke.py              # all checks, about a minute
python e2e/smoke.py --only tabs  # just the checks whose name contains "tabs"
```

It starts its own web server and reads lessons and challenges from the app's own data, so it does not go stale when content is added. Every check exists because a real bug once got past the Node tests (hidden tabs, an empty progress button, tiny tap targets, a challenge whose solution no longer worked). CI runs it as a separate `browser` job; it does not block the deploy yet.

## Hindi (and other overlays)

English is the source. `i18n/hi.js` maps exact English interface strings to Hindi: wrap new interface text in `t('...')` (placeholders look like `{n}`). `i18n/hi-content.js` overlays content by id: wizard questions, fixes and step notes, lessons, badges and sidebar groups. Overlays replace text only. Commands, code, steps and checks always come from the English data, and anything untranslated shows in English. `tests/i18n.test.mjs` checks that keys exist, shapes match and git commands stay unchanged. After changing any Hindi, run `node docs/make-translation-review.mjs` to refresh `TRANSLATION_REVIEW.md` for reviewers. A change to the English wording needs the matching key updated.

## Finder: Hindi words and known gaps

`finder/hindi.js` maps everyday Hindi words to the English words the intents use (a typed word matches when it starts with a listed one). Add words there, never Hindi answers. `tests/finder.test.mjs` keeps real questions the finder gets wrong as skipped tests (`GAPS`): when you fix one, move it to a normal test.

## Engine extras

`engine/git/extras.js` holds `git config`, simulated signing, `git bisect` and `git lfs`. New commands need an entry in `TABLE` and `SUBCOMMANDS` (commands.js), a word or two in `tests/fuzz.test.mjs`, and a line in `sw.js` if you add a file.

## Routes (deep links)

`lessons/routes.js` turns a `#hash` into a route (`parseRoute`) and back (`hashFor`); `ui/router.js` shows it. Lesson and challenge ids are part of public links, so do not rename them. A new kind of link needs both functions and a test in `tests/routes.test.mjs`.

## Offline: the `PRECACHE` rule

`sw.js` caches every file the app needs. Add new files under `engine/`, `lessons/`, `finder/`, `ui/` or `i18n/` (and new icons) to `PRECACHE`; `tests/pwa.test.mjs` fails otherwise. Whenever a cached file changes in a release, bump `VERSION` in `sw.js` and `version` in `package.json`, or returning visitors keep the old copy. While developing, tick "Bypass for network" or unregister the worker in your browser's developer tools.

## Progress file format

```json
{"app":"gitease","version":1,"exported":"ISO date","lessons":["first-repo"],"challenges":["amend-message"],
 "misses":[{"l":"stash","i":0}],"finder":["a question"],"theme":"dark","lang":"en","last":"stash","rescued":false}
```

`lessons/progress-data.js` validates imports strictly: wrong `app` or `version` is rejected, unknown ids are dropped, and files over 200,000 characters are refused. If you change the shape, raise the version and keep reading old files. Badges are defined there too; each needs Hindi text.

## Style

- Vanilla JavaScript with ES modules. No new dependencies.
- Keep files short and readable, with a comment saying what each file is for.
- Plain, friendly wording in anything a learner reads. Say what happens if they get it wrong.
- Meaning must never rely on colour alone, and everything must work with the keyboard.

## Before you open a pull request

- [ ] `node --test` passes
- [ ] Tried it in a browser (light and dark theme, and at 360 px wide)
- [ ] README counts and screenshots still match
- [ ] One focused change per pull request, with a short description of why

By contributing you agree that your work is released under the MIT licence in `LICENSE`.
