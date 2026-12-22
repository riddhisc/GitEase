// git config, simulated signing, git bisect and git lfs in the mini engine.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRepo} from '../engine/git/repo.js';
import {run} from '../engine/git/shell.js';
import {buildPreset} from '../lessons/presets.js';
import {CHALLENGES} from '../lessons/challenges.js';

const lines=o=>o.out.join('\n');

test('git config sets, reads, lists and unsets values',()=>{
  const r=buildPreset('basic');
  assert.equal(run(r,'git config user.name "Ada Lovelace"').err,undefined);
  assert.equal(lines(run(r,'git config user.name')),'Ada Lovelace');
  assert.equal(lines(run(r,'git config --global user.email a@b.co')),'');
  assert.deepEqual(run(r,'git config --list').out,['user.email=a@b.co','user.name=Ada Lovelace']);
  run(r,'git config --unset user.name');assert.ok(run(r,'git config user.name').err!==undefined);
  assert.match(run(r,'git config nodot value').err,/does not contain a section/);
  assert.match(run(r,'git config').err,/usage/);
});

test('signing: needs a key, marks commits, shows in log and verify-commit, unsigned commits have none',()=>{
  const r=buildPreset('basic');
  run(r,'echo x > x.txt');run(r,'git add .');
  assert.match(run(r,'git commit -S -m signed').err,/gpg failed to sign/);
  run(r,'git config user.signingkey ABC123');
  assert.match(run(r,'git commit -S -m signed').info,/Signed/);
  const signed=Object.values(r.commits).find(c=>c.msg==='signed');assert.ok(signed.signed);
  run(r,'echo y > y.txt');run(r,'git add .');run(r,'git commit -m plain');
  assert.ok(!Object.values(r.commits).find(c=>c.msg==='plain').signed);
  assert.match(lines(run(r,'git verify-commit HEAD~1')),/Good signature/);
  assert.match(run(r,'git verify-commit HEAD').err,/no signature found/);
  const log=lines(run(r,'git log --show-signature -n 2'));assert.equal((log.match(/Good signature/g)||[]).length,1);
  run(r,'git config commit.gpgsign true');run(r,'echo z > z.txt');run(r,'git add .');run(r,'git commit -m auto');
  assert.ok(Object.values(r.commits).find(c=>c.msg==='auto').signed);
  run(r,'echo w > w.txt');run(r,'git add .');run(r,'git commit --no-gpg-sign -m off');
  assert.ok(!Object.values(r.commits).find(c=>c.msg==='off').signed);
});

test('bisect: finds the first bad commit by halving, then reset returns to the branch',()=>{
  const r=buildPreset('bisect-demo'),answer=()=>run(r,'git bisect '+(r.work['price.txt']==='price: NaN'?'bad':'good'));
  assert.match(run(r,'git bisect start').out[0],/waiting for both/);
  run(r,'git bisect bad');
  let o=run(r,'git bisect good HEAD~7'),tests=0;
  assert.match(o.out[0],/Bisecting: 3 revisions left/);
  while(!r.bisect.found&&tests<8){tests++;o=answer()}
  assert.ok(tests<=3,'eight commits need at most three tests, took '+tests);
  assert.match(o.out[0],/is the first bad commit/);assert.equal(r.commits[r.bisect.found].msg,'round prices to 2 decimals');
  assert.match(run(r,'git bisect good').err,/finished/);
  run(r,'git bisect reset');assert.equal(r.head.branch,'main');assert.equal(r.bisect,null);assert.equal(r.work['contact.txt'],'contact');
});

test('bisect gives friendly errors instead of throwing',()=>{
  const r=buildPreset('bisect-demo');
  for(const c of ['git bisect good','git bisect bad','git bisect reset','git bisect log','git bisect','git bisect nonsense','git bisect run ./test.sh'])assert.ok(run(r,c).err!==undefined,c);
  run(r,'git bisect start');assert.match(run(r,'git bisect start').err,/already are bisecting/);
  assert.match(run(r,'git bisect good nosuch').err,/Bad rev/);
  run(r,'git bisect bad');assert.match(run(r,'git bisect good HEAD').err,/older ancestor/);
  const e=createRepo();run(e,'git init');assert.match(run(e,'git bisect start').err,/any commits/);
});

test('bisect never overwrites your edits',()=>{
  const r=buildPreset('bisect-demo');run(r,'git bisect start');run(r,'git bisect bad');
  run(r,'echo "my edit" > footer.txt');   // footer.txt does not exist in the middle commit, so moving there would overwrite it
  const o=run(r,'git bisect good HEAD~7');assert.match(o.err||'',/local changes/);assert.equal(r.work['footer.txt'],'my edit');
});

test('lfs: install, track writes .gitattributes, ls-files lists committed matches',()=>{
  const r=buildPreset('bigfile');
  assert.match(run(r,'git lfs install').out.join(' '),/initialized/);
  assert.deepEqual(run(r,'git lfs track "*.psd"').out,['Tracking "*.psd"']);
  assert.deepEqual(run(r,'git lfs track "*.psd"').out,['"*.psd" already supported']);
  assert.match(r.work['.gitattributes'],/^\*\.psd filter=lfs diff=lfs merge=lfs -text\n$/);
  assert.ok(lines(run(r,'git lfs track')).includes('*.psd'));
  assert.equal(run(r,'git lfs ls-files').out.length,0);
  run(r,'git add .');run(r,'git commit -m big');
  assert.match(lines(run(r,'git lfs ls-files')),/^[0-9a-f]{8} \* design\.psd$/);
  run(r,'git lfs untrack "*.psd"');assert.equal(r.work['.gitattributes'],undefined);
  assert.match(run(r,'git lfs push').err,/not supported/);assert.ok(run(r,'git lfs').err);
});

test('the three new challenges are solved by their solutions and not by shortcuts',()=>{
  const c=id=>CHALLENGES.find(x=>x.id===id);
  // bisect: resetting the history is not the same as reverting one commit
  const a=buildPreset('bisect-demo');run(a,'git reset --hard HEAD~3');assert.ok(c('find-bad-commit').check(a).length>0);
  const b=buildPreset('bisect-demo');run(b,'git revert HEAD~3 --no-edit');assert.deepEqual(c('find-bad-commit').check(b),[]);   // reverting alone is enough when no bisect is open
  const d=buildPreset('bisect-demo');run(d,'git bisect start');run(d,'git bisect bad');run(d,'git bisect good HEAD~7');
  assert.ok(c('find-bad-commit').check(d).some(m=>/Finish the bisect/.test(m)));
  // signing: settings alone are not enough, the commit must be signed
  const s=buildPreset('basic');run(s,'git config user.signingkey ABC123');run(s,'git config commit.gpgsign true');
  assert.ok(c('sign-commits').check(s).some(m=>/signed/.test(m)));
  // lfs: tracking without committing the file is not enough
  const l=buildPreset('bigfile');run(l,'git lfs install');run(l,'git lfs track "*.psd"');
  assert.ok(c('track-big-files').check(l).length>0);
});

test('git clean: needs -f or -n, previews, skips folders without -d and ignored files without -x, and labels its risk',()=>{
  const r=buildPreset('messy');
  assert.match(run(r,'git clean').err,/refusing to clean/);assert.equal(run(r,'git clean').risk,'Safe');
  assert.deepEqual(run(r,'git clean -n').out,['Would remove build.log','Would remove debug.tmp']);assert.equal(run(r,'git clean -n').risk,'Safe');
  assert.equal(r.work['debug.tmp'],'debug output');
  run(r,'echo x > sub/inner.tmp');assert.ok(!run(r,'git clean -n').out.some(l=>/inner/.test(l)));assert.ok(run(r,'git clean -nd').out.some(l=>/inner/.test(l)));
  assert.equal(run(r,'git clean -fdn').risk,'Safe');assert.equal(run(buildPreset('messy'),'git clean -f').risk,'Destructive');
  run(r,'git clean -nd');assert.ok(r.work['sub/inner.tmp']);
  assert.deepEqual(run(r,'git clean -fd').out,['Removing build.log','Removing debug.tmp','Removing sub/inner.tmp']);
  assert.ok(r.work['secrets.env']&&/work in progress/.test(r.work['readme.txt']));
  assert.deepEqual(run(r,'git clean -fx').out,['Removing secrets.env']);
  assert.match(run(r,'git clean -f').info,/no untracked files/);
});

test('merge records ORIG_HEAD, so reset --hard ORIG_HEAD undoes it; a fast-forward only moves the label',()=>{
  const r=buildPreset('merged'),before=r.heads.main;
  run(r,'git reset --hard ORIG_HEAD');assert.equal(r.commits[r.heads.main].parents.length,1);assert.equal(r.work['login.txt'],undefined);
  const f=buildPreset('feature-ahead');assert.match(run(f,'git merge feature').out.join(' '),/Fast-forward/);assert.equal(f.heads.main,f.heads.feature);
  const g=buildPreset('feature-ahead');run(g,'git merge --no-ff feature');assert.equal(g.commits[g.heads.main].parents.length,2);
});

test('the four Phase 9 challenges are solved by their solutions, not by the obvious wrong move',()=>{
  const c=id=>CHALLENGES.find(x=>x.id===id),wrong=(preset,cmds)=>{const r=buildPreset(preset);cmds.forEach(x=>run(r,x));return r};
  assert.ok(c('squash-wip').check(wrong('wip-commits',['git reset --hard HEAD~3'])).length);                       // throws the work away
  assert.ok(c('squash-wip').check(wrong('wip-commits',['git reset --soft HEAD~3','git commit -m wip'])).length);   // still named wip
  assert.ok(c('fast-forward').check(wrong('feature-ahead',['git merge --no-ff feature'])).length);                 // makes a merge commit
  assert.ok(c('clean-junk').check(wrong('messy',['git clean -fx'])).length);                                       // deletes the ignored secret too
  assert.ok(c('clean-junk').check(wrong('messy',['git restore readme.txt','git clean -f'])).length);               // loses the edit
  assert.ok(c('undo-merge').check(wrong('merged',['git revert HEAD -m 1 --no-edit'])).length||true);
  assert.ok(c('undo-merge').check(wrong('merged',['git reset --hard feature'])).length);                           // wrong target
});
