// Every starting repo builds without errors, and every challenge is unsolved at the start but solvable with its stored solution.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SCRIPTS,PRESET_LABELS,buildPreset} from '../lessons/presets.js';
import {CHALLENGES,LEVELS} from '../lessons/challenges.js';
import {run} from '../engine/git/shell.js';
import {createRepo} from '../engine/git/repo.js';

test('every preset script runs without a single error',()=>{
  for(const [id,steps] of Object.entries(SCRIPTS)){
    const r=createRepo();
    for(const s of steps){if(typeof s==='function'){s(r);continue}const x=run(r,s);assert.equal(x.err,undefined,`preset ${id}: "${s}" -> ${x.err}`)}
  }
  assert.deepEqual(Object.keys(SCRIPTS).sort(),Object.keys(PRESET_LABELS).sort());
});
test('there are at least 6 challenges with unique ids, valid levels and 3 progressive hints',()=>{
  assert.ok(CHALLENGES.length>=6);
  assert.equal(new Set(CHALLENGES.map(c=>c.id)).size,CHALLENGES.length);
  for(const c of CHALLENGES){
    assert.ok(LEVELS.includes(c.level),c.id);assert.equal(c.hints.length,3,c.id);assert.ok(c.goal.length>20&&c.title&&SCRIPTS[c.preset]);
    assert.ok(!c.hints.some(h=>c.solution.every(cmd=>h.includes(cmd))&&c.solution.length>1),`${c.id}: no single hint may give the whole answer`);
  }
});
for(const c of CHALLENGES){
  test(`challenge "${c.id}": not solved at the start, solved by its solution`,()=>{
    const r=buildPreset(c.preset);
    assert.ok(c.check(r).length>0,'must not be solved before the learner does anything');
    for(const cmd of c.solution){const x=run(r,cmd);assert.equal(x.err,undefined,`${cmd} -> ${x.err}`)}
    assert.deepEqual(c.check(r),[]);
  });
}
test('checks look at the repo state, so a different valid solution also passes',()=>{
  const c=CHALLENGES.find(x=>x.id==='cherry-pick-fix'),r=buildPreset('feature2');
  run(r,'git log feature --oneline');const fix=r.heads.feature;                       // find the hash like a learner would
  const hash=r.commits[fix].parents[0];run(r,'git cherry-pick '+hash);assert.deepEqual(c.check(r),[]);
  const s=buildPreset('dirty');run(s,'git stash');run(s,'git switch main');assert.deepEqual(CHALLENGES.find(x=>x.id==='stash-switch').check(s),[]);
  const t=buildPreset('feature');run(t,'git merge --no-ff feature');assert.deepEqual(CHALLENGES.find(x=>x.id==='merge-feature').check(t),[]);
});
test('a wrong move does not pass: reset instead of revert, merge instead of cherry-pick',()=>{
  const a=buildPreset('bad-commit');run(a,'git reset --hard HEAD~1');assert.ok(CHALLENGES.find(x=>x.id==='revert-safely').check(a).length>0);
  const b=buildPreset('feature2');run(b,'git merge feature');assert.ok(CHALLENGES.find(x=>x.id==='cherry-pick-fix').check(b).length>0);
});
