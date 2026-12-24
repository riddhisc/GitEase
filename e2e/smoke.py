#!/usr/bin/env python3
"""Browser smoke tests for GitEase: the things unit tests cannot see (layout, focus, real clicks, offline).

Needs Python 3 and Playwright:  pip install playwright && python -m playwright install chromium
Run from the repository root:   python e2e/smoke.py        (--quiet prints only failures; --only <words> runs the checks whose name contains them)

It starts its own web server, drives a real Chromium, and exits with a non-zero status if anything fails.
Every check here exists because a real bug once slipped past the Node tests.
"""
import functools, http.server, json, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
QUIET = '--quiet' in sys.argv
ONLY = sys.argv[sys.argv.index('--only') + 1].lower() if '--only' in sys.argv else None
RESULTS = []


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):          # no request log: the test output should only show results
        pass


def serve():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_address[1]}/'


def check(name):
    """Register a check. It returns a list of problems; an empty list means it passed."""
    def wrap(fn):
        @functools.wraps(fn)
        def run(*a, **k):
            if ONLY and ONLY not in name.lower():
                return
            started = time.time()
            try:
                problems = fn(*a, **k) or []
            except Exception as e:                      # a crash is a failure with its reason
                problems = [f'crashed: {type(e).__name__}: {e}'.splitlines()[0]]
            RESULTS.append((name, problems))
            if problems or not QUIET:
                print(('FAIL ' if problems else 'ok   ') + f'{name} ({time.time() - started:.1f}s)')
            for p in problems[:6]:
                print('       -', p)
        return run
    return wrap


def new_page(browser, url, width=1280, height=800, lang='en', theme='light', onboard='done', errors=None, **ctx):
    context = browser.new_context(viewport={'width': width, 'height': height}, **ctx)
    # onboard=None means a brand-new visitor: any saved setting at all would make the app treat them as returning
    context.add_init_script((f"localStorage.setItem('ge-lang','{lang}');localStorage.setItem('ge-theme','{theme}');"
                             + f"localStorage.setItem('ge-onboard','{onboard}');") if onboard else '')
    page = context.new_page()
    if errors is not None:
        page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
        page.on('console', lambda m: m.type == 'error' and errors.append(f'console error: {m.text}'))
    return page


def data(page, expr):
    """Read from the app's own data modules, so the test never goes stale."""
    return page.evaluate(f"import('./lessons/index.js').then(async L=>{{const C=await import('./lessons/challenges.js');return ({expr})}})")


OVERFLOW = """() => { const W = document.documentElement.clientWidth, d = document.querySelector('dialog[open]'), bad = [];
  const scrolls = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement)
    if (getComputedStyle(p).overflowX !== 'visible' && p.tagName !== 'DIALOG') return true; return false; };
  for (const e of (d || document.body).querySelectorAll('*')) { const r = e.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1) && !scrolls(e) && !e.closest('svg,.skip,.sr')) bad.push(e.tagName + '.' + e.className); }
  return { page: document.documentElement.scrollWidth - W, bad: bad.slice(0, 3) }; }"""

UNNAMED = """() => { const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const name = e => (e.getAttribute('aria-label') || (e.labels && [...e.labels].map(l => l.textContent).join('')) ||
    (e.tagName !== 'INPUT' && e.tagName !== 'SELECT' && e.textContent) || e.title || e.placeholder || '').trim();
  const ids = {}; document.querySelectorAll('[id]').forEach(e => ids[e.id] = (ids[e.id] || 0) + 1);
  return { unnamed: [...document.querySelectorAll('button,input,select,textarea,a[href],summary')].filter(e => vis(e) && !name(e)).map(e => e.outerHTML.slice(0, 70)),
           dup: Object.keys(ids).filter(k => ids[k] > 1) }; }"""


def main():
    server, base = serve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        probe = new_page(browser, base)
        probe.goto(base)
        lessons = data(probe, "L.LESSONS.map(l => ({id: l.id, steps: l.steps.length}))")
        challenges = data(probe, "C.CHALLENGES.map(c => ({id: c.id, solution: c.solution}))")
        probe.context.close()

        @check(f'all {len(lessons)} lessons play at phone and desktop width, with no overflow and no errors')
        def lessons_render():
            problems, errors = [], []
            for width in (360, 1280):
                page = new_page(browser, base, width=width, height=900, errors=errors)
                for lesson in lessons:
                    page.goto(f"{base}#{lesson['id']}"); page.wait_for_timeout(120)
                    if not page.inner_text('#title').strip(): problems.append(f"{lesson['id']}: no title")
                    dots = page.locator('#dots button').count()
                    if dots != lesson['steps']: problems.append(f"{lesson['id']}: {dots} dots for {lesson['steps']} steps")
                    for k in range(dots):
                        page.evaluate(f"document.querySelectorAll('#dots button')[{k}].click()")
                        if not page.inner_text('#cap').strip(): problems.append(f"{lesson['id']} step {k + 1}: empty caption")
                    o = page.evaluate(OVERFLOW)
                    if o['page'] > 0 or o['bad']: problems.append(f"{lesson['id']} at {width}px overflows: {o}")
                page.context.close()
            return problems + errors[:3]
        lessons_render()

        @check('the six tabs are never clipped, from 861 to 1920 pixels wide, in English and Hindi')
        def tabs_visible():
            problems = []
            for lang in ('en', 'hi'):
                page = new_page(browser, base, lang=lang)
                for w in (861, 1024, 1200, 1280, 1339, 1340, 1366, 1440, 1480, 1920):
                    page.set_viewport_size({'width': w, 'height': 800}); page.goto(base); page.wait_for_timeout(120)
                    r = page.evaluate("""() => { const n = document.querySelector('.nav'), b = n.getBoundingClientRect();
                      return { scroll: n.scrollWidth - n.clientWidth, clipped: [...n.querySelectorAll('button')].filter(x => { const r = x.getBoundingClientRect(); return r.right > b.right + 1 || r.left < b.left - 1 }).length } }""")
                    if r['scroll'] > 0 or r['clipped']: problems.append(f'{lang} {w}px: {r}')
                page.context.close()
            return problems
        tabs_visible()

        @check('the progress pill has text on every page, even when opened on a deep link')
        def pill():
            problems = []; page = new_page(browser, base)
            for route in ('', '#finder', '#sandbox', '#cheat', '#commands', '#stash'):
                page.goto(base + route); page.reload(); page.wait_for_timeout(250)
                if not page.inner_text('#prog').strip(): problems.append(f'empty progress button on {route or "/"}')
            return problems
        pill()

        @check('buttons, links and inputs have names, ids are unique, and there is exactly one h1')
        def names():
            problems = []; page = new_page(browser, base, onboard='show')
            for route in ('', '#sandbox', '#finder', '#commands', '#examples', '#cheat', '#bisect'):
                page.goto(base + route); page.wait_for_timeout(200)
                r = page.evaluate(UNNAMED)
                if r['unnamed'] or r['dup']: problems.append(f'{route or "/"}: {r}')
                if page.locator('h1:visible').count() != 1: problems.append(f'{route or "/"}: expected one h1')
            return problems
        names()

        @check('every control is at least 24 by 24 pixels (the step dots through their invisible hit area)')
        def targets():
            problems = []
            for width, height in ((360, 1500), (1280, 900)):
                page = new_page(browser, base, width=width, height=height)
                for route in ('#first-repo', '#sandbox', '#finder', '#commands', '#cheat'):
                    page.goto(base + route); page.wait_for_timeout(200)
                    small = page.evaluate("""() => [...document.querySelectorAll('button,a[href],input,select,summary')].filter(e => e.getClientRects().length
                      && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]') && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline')
                      && !e.closest('#dots')).map(e => { const r = e.getBoundingClientRect(); return [e.tagName + '#' + e.id + '.' + e.className, Math.round(r.width), Math.round(r.height)] })
                      .filter(x => x[1] < 24 || x[2] < 24)""")
                    if small: problems.append(f'{route} at {width}px: {small[:3]}')
                    if route == '#first-repo':
                        ok = page.evaluate("""() => [...document.querySelectorAll('#dots button')].every(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2;
                          return document.elementFromPoint(x, r.top - 8) === b && document.elementFromPoint(x, r.bottom + 8) === b })""")
                        if not ok and width == 1280: problems.append('step dots have no enlarged hit area')
                page.context.close()
            return problems
        targets()

        @check(f'all {len(challenges)} challenges are solved by their own solution in the real terminal, and not by doing nothing')
        def challenge_flow():
            problems = []; page = new_page(browser, base, errors=problems)
            for c in challenges:
                page.goto(f"{base}#challenge/{c['id']}"); page.reload(); page.wait_for_timeout(200)
                page.click('#sb-check'); page.wait_for_timeout(50)
                if 'complete' in page.inner_text('#sb-result').lower(): problems.append(f"{c['id']}: passes before anything is done")
                for cmd in c['solution']:
                    page.fill('#sb-in', cmd); page.press('#sb-in', 'Enter')
                page.click('#sb-check'); page.wait_for_timeout(80)
                if 'complete' not in page.inner_text('#sb-result').lower():
                    problems.append(f"{c['id']}: {page.inner_text('#sb-result')[:90]!r}")
            page.context.close(); return problems
        challenge_flow()

        @check('the Finder answers real questions, including two-part, negated and Hindi ones')
        def finder():
            problems = []; page = new_page(browser, base)
            cases = [('i forgot to add a file to my last commit', ['git add', 'git commit --amend --no-edit']),
                     ('cherry pick a commit and then push it', ['git cherry-pick', 'git push', 'step 1', 'step 2']),   # one answer per part, labelled
                     ('do not delete my branch, just rename it', ['git branch -m']),
                     ('delete the last 3 commits but not the changes', ['git reset --soft HEAD~3']),
                     ('मेरा आखिरी कमिट कैसे हटाऊं', ['git reset']),
                     ('what is HEAD', ['HEAD is a label'])]
            for q, expected in cases:
                page.goto(base + '#finder'); page.fill('#q', q); page.click('#go'); page.wait_for_timeout(120)
                text = page.inner_text('#ans')
                for e in expected:
                    if e.lower() not in text.lower(): problems.append(f'{q!r}: answer lacks {e!r}')
            page.goto(base + '#finder'); page.fill('#q', 'zzz purple wombat'); page.click('#go')
            if page.locator('#ans .chips button').count() != 3: problems.append('no-match panel does not offer 3 suggestions')
            before = page.evaluate("localStorage.getItem('ge-fmiss')"); page.click('#report')
            if page.evaluate("localStorage.getItem('ge-fmiss')") == before: problems.append('Report this question saved nothing')
            return problems
        finder()

        @check('dialogs take focus, close with Escape, and give focus back')
        def dialogs():
            problems = []; page = new_page(browser, base)
            for opener, dlg in (('#rescue-btn', 'rescue'), ('#prog', 'profile')):
                page.goto(base + '#first-repo'); page.focus(opener); page.keyboard.press('Enter'); page.wait_for_timeout(150)
                if not page.evaluate("!!document.activeElement.closest('dialog')"): problems.append(f'{dlg}: focus did not move into the dialog')
                for _ in range(10):
                    page.keyboard.press('Tab')
                    if not page.evaluate("document.activeElement === document.body || !!document.activeElement.closest('dialog')"):
                        problems.append(f'{dlg}: focus escaped to the page behind'); break
                page.keyboard.press('Escape'); page.wait_for_timeout(150)
                if page.evaluate("document.activeElement.id") != opener[1:]: problems.append(f'{dlg}: focus not returned to {opener}')
            return problems
        dialogs()

        @check('the first-visit card shows once, and stays dismissed')
        def onboarding():
            problems = []; page = new_page(browser, base, onboard=None)
            page.goto(base); page.wait_for_timeout(300)
            if not page.is_visible('#onboard'): problems.append('card not shown on a first visit')
            page.click('#onboard-close'); page.reload(); page.wait_for_timeout(300)
            if page.is_visible('#onboard'): problems.append('card came back after being dismissed')
            return problems
        onboarding()

        @check('the app works offline after the first visit')
        def offline():
            problems = []
            page = new_page(browser, base, service_workers='allow'); page.goto(base)
            page.evaluate("navigator.serviceWorker.ready"); page.wait_for_timeout(1500)
            page.context.set_offline(True); page.reload(); page.wait_for_timeout(500)
            for route in ('#stash', '#sandbox', '#finder'):
                page.goto(base + route); page.wait_for_timeout(200)
            page.goto(base + '#branching'); page.wait_for_timeout(300)
            if not page.inner_text('#title').strip(): problems.append('lesson does not render offline')
            page.context.close(); return problems
        offline()

        @check('printing hides the interface and lists the steps of the lesson')
        def printing():
            problems = []; page = new_page(browser, base)
            page.goto(base + '#stash'); page.wait_for_timeout(300); page.emulate_media(media='print')
            page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
            for sel, shown in (('.top', False), ('.nav', False), ('#printsteps', True)):
                if page.evaluate(f"!!document.querySelector('{sel}').getClientRects().length") != shown:
                    problems.append(f'{sel} should be {"shown" if shown else "hidden"} when printing')
            if page.locator('#printsteps li').count() < 3: problems.append('no step list in print')
            return problems
        printing()

        @check('Hindi mode loads lessons without errors and the interface is translated')
        def hindi():
            errors = []; page = new_page(browser, base, lang='hi', errors=errors)
            page.goto(base + '#first-repo'); page.wait_for_timeout(300)
            if not any('\u0900' <= ch <= '\u097f' for ch in page.inner_text('#title') + page.inner_text('#prog')): errors.append('title and progress pill are not in Hindi')
            for lesson in lessons[:6]:
                page.goto(f"{base}#{lesson['id']}"); page.wait_for_timeout(100)
            return errors
        hindi()
        browser.close()
    server.shutdown()

    failed = [n for n, p in RESULTS if p]
    print(f'\n{len(RESULTS) - len(failed)} of {len(RESULTS)} browser checks passed')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
