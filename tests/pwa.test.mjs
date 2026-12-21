// Offline app: the manifest is valid, the service worker caches every file the app needs, and versions agree.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';

const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const sw=read('sw.js'),html=read('index.html'),pkg=JSON.parse(read('package.json'));
const precache=JSON.parse(sw.match(/const PRECACHE=(\[[\s\S]*?\]);/)[1]);

test('manifest: installable, with real icons including a maskable one',()=>{
  const m=JSON.parse(read('manifest.webmanifest'));
  assert.ok(m.name&&m.short_name&&m.start_url&&m.display==='standalone'&&m.background_color&&m.theme_color);
  for(const i of m.icons)assert.ok(existsSync(new URL(i.src,root)),`${i.src} is missing`);
  assert.ok(m.icons.some(i=>i.sizes==='192x192')&&m.icons.some(i=>i.sizes==='512x512')&&m.icons.some(i=>i.purpose==='maskable'));
  assert.match(html,/rel="manifest" href="manifest.webmanifest"/);
});
test('service worker: every file the app runs is in the offline cache, and nothing in it is missing',()=>{
  const need=['index.html','styles.css','favicon.svg','manifest.webmanifest'];
  for(const d of ['engine','engine/git','lessons','finder','ui','i18n'])for(const f of readdirSync(new URL(d+'/',root)))if(f.endsWith('.js'))need.push(`${d}/${f}`);
  const missing=need.filter(f=>!precache.includes(f));assert.deepEqual(missing,[],'add these to PRECACHE in sw.js');
  const gone=precache.filter(f=>f!=='./'&&!existsSync(new URL(f,root)));assert.deepEqual(gone,[],'PRECACHE lists files that do not exist');
  assert.ok(precache.includes('./'),'the start URL must be cached too');
});
test('service worker: versioned cache that matches package.json, same-origin only, update on request',()=>{
  assert.equal(sw.match(/const VERSION='([^']+)'/)[1],'gitease-'+pkg.version);
  assert.match(sw,/origin!==location.origin/);assert.match(sw,/e\.data==='skip'/);assert.ok(!/skipWaiting\(\)\s*\}\)\s*\)\s*;\s*$/m.test(sw.split('addEventListener(\'install\'')[1].split('\n')[0]),'install must not skip waiting by itself');
});
test('the page registers the worker and has an update bar',()=>{assert.match(read('ui/pwa.js'),/register\('sw.js'\)/);assert.match(html,/id="update"/);assert.match(html,/id="update-btn"/)});
test('regressions: stale review entries are dropped and Space still presses a focused button',()=>{
  const src=f=>readFileSync(new URL('../ui/'+f,import.meta.url),'utf8');
  assert.match(src('quiz.js'),/\.filter\(m=>m&&LESSONS\.some/);
  assert.match(src('keys.js'),/closest\('button,a,summary'\)/);
});
