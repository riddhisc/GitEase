// Guards against the page, the README and the data drifting apart (and against broken element ids after refactors).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {LESSONS} from '../lessons/index.js';
import {GUIDE} from '../lessons/guide.js';
import {EXAMPLES} from '../lessons/examples.js';
import {CHEATSHEET} from '../lessons/cheatsheet.js';
import {INTENTS} from '../finder/intents.js';
import {CHALLENGES} from '../lessons/challenges.js';
import {PRESET_LABELS} from '../lessons/presets.js';
import {FIXES} from '../lessons/rescue.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const readme=read('README.md'),html=read('index.html');

test('README numbers match the real data',()=>{
  const n=re=>{const m=readme.match(re);assert.ok(m,`README is missing text matching ${re}`);return +m[1]};
  assert.equal(n(/(\d+) animated lessons/),LESSONS.length);
  assert.equal(n(/(\d+) commands and workflow tasks/),GUIDE.length);
  assert.equal(n(/about (\d+) common problems/),INTENTS.length);
  assert.equal(n(/(\d+) step-by-step situations/),EXAMPLES.length);
  assert.equal(n(/(\d+) commands with safety badges/),CHEATSHEET.length);
  assert.equal(n(/(\d+) challenges/),CHALLENGES.length);
  assert.equal(n(/(\d+) starting repos/),Object.keys(PRESET_LABELS).length);
  assert.equal(n(/(\d+) quick-check questions/),LESSONS.reduce((a,l)=>a+l.quiz.length,0));
  assert.equal(n(/covers (\d+) situations/),Object.keys(FIXES).length);
});

test('page description and metadata are present and agree with the lesson count',()=>{
  assert.match(html,new RegExp(`${LESSONS.length} animated lessons`));
  for(const needle of ['rel="canonical"','property="og:title"','property="og:image"','name="twitter:card"','name="description"','rel="icon"','type="application/ld+json"','type="module" src="ui/main.js"'])assert.ok(html.includes(needle),`index.html is missing ${needle}`);
  for(const f of ['favicon.svg','assets/og-image.png','assets/apple-touch-icon.png','styles.css','LICENSE','CONTRIBUTING.md'])assert.ok(existsSync(new URL('../'+f,import.meta.url)),`${f} is missing`);
});

test('every element id the code asks for exists in index.html',()=>{
  const files=['ui','engine'].flatMap(d=>readdirSync(new URL('../'+d,import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>`${d}/${f}`));
  const missing=[];
  for(const f of files)for(const m of read(f).matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g))if(!html.includes(`id="${m[1]}"`))missing.push(`${f}: #${m[1]}`);
  assert.deepEqual(missing,[]);
});

test('lessons, finder and engine data modules never touch the DOM',()=>{
  for(const d of ['lessons','finder','engine/git'])for(const f of readdirSync(new URL('../'+d,import.meta.url)))assert.ok(!/document\.|window\.|localStorage/.test(read(`${d}/${f}`)),`${d}/${f} must stay DOM-free`);
});
