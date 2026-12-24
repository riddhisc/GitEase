// The browser smoke test is Python, so Node cannot run it, but it can make sure the file is still valid Python
// and covers what it should (it runs for real in CI and with `python e2e/smoke.py`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const file=new URL('../e2e/smoke.py',import.meta.url),src=readFileSync(file,'utf8');
const python=['python3','python'].find(p=>spawnSync(p,['--version']).status===0);

test('e2e/smoke.py is valid Python',{skip:!python&&'Python is not installed here'},()=>{
  const r=spawnSync(python,['-m','py_compile',file.pathname.replace(/^\/([A-Za-z]:)/,'$1')],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
});
test('the smoke test covers the layout, accessibility, challenge, finder, offline and print checks',()=>{
  const names=[...src.matchAll(/@check\(f?'([^']+)'\)/g)].map(m=>m[1]).join('\n');
  for(const w of ['lessons play','tabs are never clipped','progress pill','exactly one h1','24 by 24','challenges are solved','Finder answers','dialogs take focus','first-visit card','works offline','printing hides','Hindi mode'])assert.ok(names.includes(w),w);
});
