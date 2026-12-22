// Tests for the mini Git engine: every command, plus the friendly errors. The engine is DOM-free, so these run in plain Node.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRepo,headHash,resolve,teammatePush,ancestors} from '../engine/git/repo.js';
import {run,tokenize,riskOf,completions} from '../engine/git/shell.js';
import {merge3} from '../engine/git/text.js';
import {buildGraph} from '../engine/git/graph.js';

const R=(...lines)=>{const r=createRepo();for(const l of lines)run(r,l);return r};
const text=x=>x.out.join('\n');
const base=['git init','echo one > a.txt','git add .','git commit -m first','echo two >> a.txt','git commit -am second'];
const tip=(r,b='main')=>r.heads[b];
const msgs=r=>[...ancestors(r,headHash(r))].map(h=>r.commits[h].msg);

test('shell: quotes, redirects and echo/cat/ls/rm',()=>{
  assert.deepEqual(tokenize('echo "a b" >> f.txt').map(t=>t.v),['echo','a b','>>','f.txt']);
  const r=R('echo "hello world" > a.txt','echo more >> a.txt');
  assert.equal(r.work['a.txt'],'hello world\nmore');
  assert.deepEqual(run(r,'cat a.txt').out,['hello world','more']);
  assert.deepEqual(run(r,'ls').out,['a.txt']);
  assert.match(run(r,'rm nope.txt').err,/No such file/);run(r,'rm a.txt');assert.deepEqual(run(r,'ls').out,[]);
  assert.equal(run(r,'nonsense').risk,null);
});
test('errors explain themselves: no repo, unknown command, unsupported command',()=>{
  const r=R();
  const a=run(r,'git status');assert.match(a.err,/not a git repository/);assert.match(a.why,/git init/);
  run(r,'git init');
  assert.match(run(r,'git comit').err,/not a git command/);
  assert.match(run(r,'git submodule').err,/does not support/);
});
test('init, status, add, commit, clean tree',()=>{
  const r=R('git init','echo hi > a.txt');
  let s=text(run(r,'git status'));assert.match(s,/No commits yet/);assert.match(s,/Untracked files/);
  run(r,'git add a.txt');s=text(run(r,'git status'));assert.match(s,/new file:   a.txt/);
  const c=run(r,'git commit -m "first"');assert.match(c.out[0],/^\[main \(root-commit\) [0-9a-f]{7}\] first/);
  assert.match(text(run(r,'git status')),/nothing to commit, working tree clean/);
  run(r,'echo x >> a.txt');s=text(run(r,'git status'));assert.match(s,/Changes not staged/);assert.match(s,/modified:   a.txt/);
});
test('commit refuses nothing-to-commit and missing message, and explains both',()=>{
  const r=R('git init','echo hi > a.txt','git add .');
  const m=run(r,'git commit');assert.match(m.err,/empty commit message/);assert.match(m.why,/-m/);
  run(r,'git commit -m a');
  const n=run(r,'git commit -m b');assert.match(n.err,/nothing to commit/);
  run(r,'echo y >> a.txt');assert.match(run(r,'git commit -m c').why,/git add|-am/);
});
test('log: default, --oneline, decorations, -n',()=>{
  const r=R(...base);
  const l=run(r,'git log --oneline').out;assert.equal(l.length,2);assert.match(l[0],/\(HEAD -> main\) second/);
  assert.equal(run(r,'git log -n 1 --oneline').out.length,1);
  assert.match(text(run(r,'git log')),/commit [0-9a-f]{7}[\s\S]*second/);
});
test('branch: create, list, current marker, delete, unmerged refusal, force delete',()=>{
  const r=R(...base,'git branch dev');
  assert.deepEqual(run(r,'git branch').out,['  dev','* main']);
  assert.match(run(r,'git branch dev').err,/already exists/);
  run(r,'git switch dev');run(r,'echo d > d.txt');run(r,'git add .');run(r,'git commit -m d');run(r,'git switch main');
  const bad=run(r,'git branch -d dev');assert.match(bad.err,/not fully merged/);assert.match(bad.why,/-D/);
  assert.match(run(r,'git branch -D dev').out[0],/Deleted branch dev/);
  assert.match(run(r,'git branch -d main').err,/not found|Cannot delete/);
});
test('switch: carries unrelated changes, blocks overwriting ones, detaches on old commit',()=>{
  const r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m feat','git switch main','echo local >> a.txt');
  assert.equal(run(r,'git switch feature').err,undefined);assert.equal(r.work['a.txt'],'one\ntwo\nlocal');   // a.txt same on both branches -> change travels
  run(r,'git commit -am "a on feature"');run(r,'git switch main');run(r,'echo conflict >> a.txt');
  const b=run(r,'git switch feature');assert.match(b.err,/would be overwritten/);assert.match(b.why,/stash|commit/i);
  run(r,'git restore a.txt');
  const d=run(r,'git checkout '+tip(r,'main'));assert.match(d.out.join(' '),/detached HEAD/);assert.equal(r.head.detached,tip(r,'main'));
  assert.match(run(r,'git switch main').out[0],/Switched to branch/);
  assert.match(run(r,'git switch '+tip(r)).err,/branch is expected|invalid/i);
});
test('merge: already up to date, fast-forward, --no-ff, clean three-way',()=>{
  let r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m feat','git switch main');
  assert.match(run(r,'git merge feature').out.join(' '),/Fast-forward/);assert.equal(tip(r),tip(r,'feature'));
  assert.match(run(r,'git merge feature').out[0],/Already up to date/);
  r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m feat','git switch main');
  run(r,'git merge --no-ff feature');assert.equal(r.commits[tip(r)].parents.length,2);
  r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m feat','git switch main','echo m > m.txt','git add .','git commit -m m');
  const m=run(r,'git merge feature');assert.match(m.out[0],/ort/);assert.equal(r.commits[tip(r)].parents.length,2);assert.deepEqual(Object.keys(r.work).sort(),['a.txt','f.txt','m.txt']);
});
const conflict=()=>R('git init','echo "title: shop" > app.txt','git add .','git commit -m base','git switch -c feature','echo "title: feature" > app.txt','git commit -am f','git switch main','echo "title: main" > app.txt','git commit -am m');
test('merge conflict: markers, unmerged status, commit blocked, resolve and finish',()=>{
  const r=conflict();const m=run(r,'git merge feature');
  assert.ok(m.conflict);assert.match(text(m),/CONFLICT \(content\): Merge conflict in app.txt/);assert.match(m.info,/<<<<<<</);
  assert.match(r.work['app.txt'],/<<<<<<< HEAD\ntitle: main\n=======\ntitle: feature\n>>>>>>> feature/);
  assert.match(text(run(r,'git status')),/Unmerged paths[\s\S]*both modified:   app.txt/);
  assert.match(run(r,'git commit -m x').err,/unmerged files/);
  run(r,'echo "title: both" > app.txt');run(r,'git add app.txt');
  const c=run(r,'git commit -m "Merge feature"');assert.equal(c.err,undefined);
  assert.equal(r.pending,null);assert.equal(r.commits[tip(r)].parents.length,2);assert.equal(r.work['app.txt'],'title: both');
});
test('merge --abort restores the files; abort with no merge is explained',()=>{
  const r=conflict();assert.match(run(r,'git merge --abort').err,/no merge to abort/);
  run(r,'git merge feature');run(r,'git merge --abort');
  assert.equal(r.work['app.txt'],'title: main');assert.equal(r.pending,null);assert.match(text(run(r,'git status')),/clean/);
});
test('stash: save, list, pop, drop, nothing to stash, -u',()=>{
  const r=R(...base,'echo wip >> a.txt','echo new > n.txt');
  assert.match(run(r,'git stash').out[0],/Saved working directory/);assert.equal(r.work['a.txt'],'one\ntwo');assert.ok(r.work['n.txt']!==undefined);   // untracked stays without -u
  assert.equal(run(r,'git stash list').out.length,1);
  assert.match(run(r,'git stash pop').out[0],/Applied/);assert.equal(r.work['a.txt'],'one\ntwo\nwip');assert.equal(r.stash.length,0);
  run(r,'git stash');assert.match(run(r,'git stash drop').out[0],/Dropped/);assert.equal(r.stash.length,0);
  run(r,'rm n.txt');run(r,'git restore a.txt');const e=run(r,'git stash');assert.match(e.err,/No local changes/);
  run(r,'echo u > u.txt');assert.match(run(r,'git stash -u').out[0],/Saved/);assert.equal(r.work['u.txt'],undefined);run(r,'git stash pop');assert.equal(r.work['u.txt'],'u');
});
test('reset: soft keeps index, mixed unstages, hard discards; path reset unstages one file',()=>{
  let r=R(...base);const old=tip(r);
  run(r,'git reset --soft HEAD~1');assert.notEqual(tip(r),old);assert.match(text(run(r,'git status')),/Changes to be committed/);
  r=R(...base);run(r,'git reset HEAD~1');assert.match(text(run(r,'git status')),/Changes not staged/);assert.equal(r.work['a.txt'],'one\ntwo');
  r=R(...base);const h=run(r,'git reset --hard HEAD~1');assert.match(h.out[0],/HEAD is now at/);assert.match(h.info,/reflog/);assert.equal(r.work['a.txt'],'one');
  r=R(...base,'echo x > x.txt','git add x.txt');run(r,'git reset x.txt');assert.equal(r.index['x.txt'],undefined);assert.equal(r.work['x.txt'],'x');
  assert.match(run(r,'git reset --hard nosuch').err,/unknown revision/);
});
test('revert makes an inverse commit and keeps history; cherry-pick copies one commit',()=>{
  let r=R(...base,'echo bad >> a.txt','git commit -am "bad change"');
  const v=run(r,'git revert HEAD');assert.match(v.out[0],/Revert "bad change"/);assert.equal(r.work['a.txt'],'one\ntwo');assert.ok(msgs(r).includes('bad change'));
  r=R(...base,'git switch -c feature','echo fix > fix.txt','git add .','git commit -m fix','echo wip > wip.txt','git add .','git commit -m wip','git switch main');
  const c=run(r,'git cherry-pick feature~1');assert.match(c.out[0],/\] fix/);assert.equal(r.work['fix.txt'],'fix');assert.equal(r.work['wip.txt'],undefined);assert.equal(r.commits[tip(r)].parents.length,1);
  assert.match(run(r,'git cherry-pick feature~1').err,/now empty/);
  assert.match(run(r,'git cherry-pick nosuch').err,/bad revision/);
});
test('cherry-pick conflict can be resolved with git commit, or aborted',()=>{
  const r=conflict();const c=run(r,'git cherry-pick feature');assert.ok(c.conflict);
  run(r,'echo "title: picked" > app.txt');run(r,'git add app.txt');assert.equal(run(r,'git commit -m "pick"').err,undefined);assert.equal(r.pending,null);
  const q=conflict();run(q,'git cherry-pick feature');run(q,'git cherry-pick --abort');assert.equal(q.work['app.txt'],'title: main');
});
test('restore: discard edits, unstage, restore from a commit',()=>{
  const r=R(...base,'echo oops >> a.txt');
  assert.match(run(r,'git restore a.txt').risk,/Destructive/);assert.equal(r.work['a.txt'],'one\ntwo');
  run(r,'echo s > s.txt');run(r,'git add s.txt');run(r,'git restore --staged s.txt');assert.equal(r.index['s.txt'],undefined);assert.equal(r.work['s.txt'],'s');
  run(r,'git restore --source=HEAD~1 a.txt');assert.equal(r.work['a.txt'],'one');
  assert.match(run(r,'git restore nope.txt').err,/did not match/);
  run(r,'git checkout -- a.txt');
});
test('reflog records moves; HEAD@{n} rescues a hard-reset commit',()=>{
  const r=R(...base,'echo imp > imp.txt','git add .','git commit -m important','git reset --hard HEAD~1');
  assert.equal(r.work['imp.txt'],undefined);
  assert.match(run(r,'git reflog').out[0],/HEAD@\{0\}: reset: moving to HEAD~1/);
  run(r,'git reset --hard HEAD@{1}');assert.equal(r.work['imp.txt'],'imp');assert.equal(resolve(r,'ORIG_HEAD')!==null,true);
});
test('tag: create, list, duplicate refused, shows in log, delete',()=>{
  const r=R(...base,'git tag v1.0');
  assert.deepEqual(run(r,'git tag').out,['v1.0']);assert.match(run(r,'git tag v1.0').err,/already exists/);
  assert.match(run(r,'git log --oneline -n 1').out[0],/tag: v1.0/);run(r,'git tag -d v1.0');assert.deepEqual(run(r,'git tag').out,[]);
});
test('rebase: straight line, up to date, conflict then --continue, --abort',()=>{
  let r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m feat','git switch main','echo m > m.txt','git add .','git commit -m m','git switch feature');
  const b=run(r,'git rebase main');assert.match(b.out[0],/Successfully rebased/);assert.equal(r.commits[tip(r,'feature')].parents[0],tip(r,'main'));assert.equal(r.commits[tip(r,'feature')].parents.length,1);assert.equal(r.work['m.txt'],'m');
  assert.match(run(r,'git rebase main').out[0],/up to date/);
  r=conflict();run(r,'git switch feature');const c=run(r,'git rebase main');assert.ok(c.conflict);assert.match(text(run(r,'git status')),/rebase in progress/);
  assert.match(run(r,'git rebase --continue').err,/unmerged/);
  run(r,'echo "title: rebased" > app.txt');run(r,'git add app.txt');assert.match(run(r,'git rebase --continue').out[0],/Successfully rebased/);
  assert.equal(r.work['app.txt'],'title: rebased');assert.equal(r.pending,null);
  const a=conflict();run(a,'git switch feature');const before=tip(a,'feature');run(a,'git rebase main');run(a,'git rebase --abort');assert.equal(tip(a,'feature'),before);assert.equal(a.pending,null);
  assert.match(run(a,'git rebase -i HEAD~2').err,/interactive/);
});
test('remote: push needs upstream, set-upstream, reject non-fast-forward, pull merges, force is Destructive',()=>{
  const r=R(...base,'git remote add origin https://example.com/shop.git');
  const p=run(r,'git push');assert.match(p.err,/no upstream branch/);assert.match(p.err,/--set-upstream origin main/);
  assert.match(run(r,'git push -u origin main').out.join(' '),/new branch/);assert.equal(r.upstream.main,'origin/main');
  assert.match(text(run(r,'git status')),/up to date with 'origin\/main'/);
  run(r,'echo l >> a.txt');run(r,'git commit -am local');assert.match(text(run(r,'git status')),/ahead of 'origin\/main' by 1 commit/);
  teammatePush(r,'origin','main','team.txt','hi','teammate');
  const rej=run(r,'git push');assert.match(rej.err,/rejected/);assert.match(rej.why,/git pull/);
  const pl=run(r,'git pull');assert.equal(pl.err,undefined);assert.equal(r.work['team.txt'],'hi');
  assert.equal(run(r,'git push').err,undefined);assert.equal(r.remotes.origin.heads.main,tip(r));
  assert.equal(riskOf(r,['push','--force']),'Destructive');
  assert.match(run(R(...base),'git push origin main').err,/does not appear to be a git repository/);
  assert.match(run(R('git init'),'git push -u origin main').err,/does not appear|src refspec/);
});
test('push says why when the branch is called master, not main',()=>{
  const r=R('git init','git remote add origin u');assert.match(run(r,'git push -u origin main').err,/src refspec main does not match any/);assert.match(run(r,'git push -u origin main').why,/master|commits/);
});
test('safety labels',()=>{
  const r=R(...base);const k=l=>run(r,l).risk;
  assert.equal(k('git status'),'Safe');assert.equal(k('git reset --hard HEAD'),'Destructive');assert.equal(k('git reset --soft HEAD'),'Rewrites history');
  assert.equal(k('git commit --amend -m x'),'Rewrites history');assert.equal(k('git rebase main'),'Rewrites history');assert.equal(k('git branch -D x'),'Destructive');
  assert.equal(k('git restore --staged a.txt'),'Safe');assert.equal(k('git restore a.txt'),'Destructive');assert.equal(k('git stash drop'),'Destructive');assert.equal(k('git revert HEAD'),'Safe');
});
test('amend rewrites the last commit',()=>{
  const r=R(...base);const before=tip(r);run(r,'echo z >> a.txt');run(r,'git add .');const a=run(r,'git commit --amend -m "better"');
  assert.notEqual(tip(r),before);assert.equal(r.commits[tip(r)].msg,'better');assert.equal(r.commits[tip(r)].parents.length,1);
});
test('diff and show print changes',()=>{
  const r=R(...base,'echo three >> a.txt');
  assert.ok(run(r,'git diff').out.some(l=>l==='+three'));run(r,'git add .');assert.equal(run(r,'git diff').out.length,0);assert.ok(run(r,'git diff --staged').out.some(l=>l==='+three'));
  assert.ok(run(r,'git show HEAD').out.some(l=>l==='+two'));
});
test('tab completion: commands, subcommands, branches and files',()=>{
  const r=R(...base,'git branch feature');
  assert.deepEqual(completions(r,'gi').matches,['git']);
  assert.ok(completions(r,'git sw').matches.includes('switch'));
  assert.deepEqual(completions(r,'git switch fe').matches,['feature']);
  assert.deepEqual(completions(r,'git add a').matches,['a.txt']);
  assert.deepEqual(completions(r,'cat ').matches,['a.txt']);
});
test('merge3: separate edits merge, same-line edits conflict, identical edits agree',()=>{
  assert.equal(merge3('a\nb\nc','A\nb\nc','a\nb\nC').text,'A\nb\nC');
  const c=merge3('a\nb','x\nb','y\nb',['HEAD','other']);assert.ok(c.conflict);assert.match(c.text,/<<<<<<< HEAD\nx\n=======\ny\n>>>>>>> other/);
  assert.equal(merge3('a','z','z').conflict,false);
});
test('graph: one node per commit, branch pills, HEAD ring, ghost commits after reset',()=>{
  const r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m f');
  let g=buildGraph(r);assert.equal(g.items.filter(i=>i.t==='n').length,3);
  const pills=g.items.filter(i=>i.t==='p').map(i=>i.txt);assert.ok(pills.includes('HEAD \u2192 feature')&&pills.includes('main'));
  assert.equal(g.items.filter(i=>i.t==='n'&&i.c==='s').length,1);
  run(r,'git reset --hard HEAD~1');g=buildGraph(r);assert.ok(g.items.some(i=>i.t==='n'&&i.c==='d'),'the dropped commit stays visible, faded');
  assert.equal(buildGraph(createRepo()).items[0].t,'x');
  for(const i of g.items.filter(i=>i.t==='e'))assert.ok(g.items.some(n=>n.k===i.a)&&g.items.some(n=>n.k===i.b));
});

test('graph: main stays on the top row, branches get their own rows below it',()=>{
  const r=R(...base,'git switch -c feature','echo f > f.txt','git add .','git commit -m f','git switch main','echo m > m.txt','git add .','git commit -m m');
  const g=buildGraph(r),nodes=g.items.filter(i=>i.t==='n'),y=h=>nodes.find(n=>n.id===h).y;
  const mainRow=y(r.heads.main);assert.equal(y(resolve(r,'main~1')),mainRow);assert.equal(y(resolve(r,'main~2')),mainRow);
  assert.ok(y(r.heads.feature)>mainRow,'feature is drawn below main');
});

test('.gitignore hides untracked files from status and add, but explicit add and -f still work',()=>{
  const r=R(...base,'echo noise > debug.log','echo "SECRET=1" > .env','echo "*.log" > .gitignore');
  assert.ok(!text(run(r,'git status')).includes('debug.log'));assert.match(text(run(r,'git status')),/\.env/);
  run(r,'echo ".env" >> .gitignore');run(r,'git add .');assert.equal(r.index['debug.log'],undefined);assert.equal(r.index['.env'],undefined);assert.ok(r.index['.gitignore']!==undefined);
  const e=run(r,'git add debug.log');assert.match(e.err,/ignored by one of your .gitignore/);assert.match(e.why,/-f/);
  assert.equal(run(r,'git add -f debug.log').err,undefined);assert.ok(r.index['debug.log']!==undefined);
  run(r,'echo more >> debug.log');assert.match(text(run(r,'git status')),/modified:   debug.log/);   // tracked files are never ignored
});
test('.gitignore patterns: folder/, leading slash, comments, wildcards',()=>{
  const r=R('git init','echo "# comment\nbuild/\n/secret.txt\ntemp?.txt" > .gitignore','echo a > build/out.js','echo b > secret.txt','echo c > sub/secret.txt','echo d > temp1.txt','echo e > keep.txt');
  const s=text(run(r,'git status'));assert.ok(!s.includes('build/out.js')&&!/\tsecret.txt/.test(s)&&!s.includes('temp1.txt'));assert.match(s,/sub\/secret.txt/);assert.match(s,/keep.txt/);
});
test('git rm: --cached keeps the file, plain rm deletes it, untracked files are refused with an explanation',()=>{
  let r=R(...base);const a=run(r,'git rm --cached a.txt');assert.match(a.out[0],/rm 'a.txt'/);assert.equal(r.index['a.txt'],undefined);assert.equal(r.work['a.txt'],'one\ntwo');assert.match(text(run(r,'git status')),/deleted:    a.txt[\s\S]*Untracked[\s\S]*a.txt/);
  r=R(...base);run(r,'git rm a.txt');assert.equal(r.work['a.txt'],undefined);
  r=R(...base,'echo x > x.txt');const e=run(r,'git rm x.txt');assert.match(e.err,/did not match/);assert.match(e.why,/not tracking/);
  assert.equal(riskOf(r,['rm','--cached','a.txt']),'Safe');assert.equal(riskOf(r,['rm','a.txt']),'Destructive');
});
test('push tags: needs the remote, pushes one tag or all, repeat is up to date',()=>{
  const r=R(...base,'git remote add origin https://example.com/s.git','git push -u origin main','git tag v1.0','git tag v1.1');
  assert.match(run(r,'git push origin v1.0').out.join(' '),/new tag.*v1.0/);assert.equal(r.remotes.origin.tags['v1.0'],r.tags['v1.0']);assert.equal(r.remotes.origin.tags['v1.1'],undefined);
  assert.match(run(r,'git push --tags').out.join(' '),/v1.1/);assert.match(run(r,'git push --tags').out[0],/up-to-date/);
});

test('stash before the first commit is a friendly error, with or without -u',async()=>{
  const {createRepo}=await import('../engine/git/repo.js'),{run}=await import('../engine/git/shell.js');
  for(const cmd of ['git stash','git stash -u','git stash push']){
    const r=createRepo();run(r,'git init');run(r,'echo hi > a.txt');run(r,'git add a.txt');
    const out=run(r,cmd);
    assert.equal(out.err,'You do not have the initial commit yet');assert.ok(out.why);
    assert.equal(r.work['a.txt'],'hi');assert.equal(r.stash.length,0);
  }
});

test('reserved JavaScript names are refused politely, but are fine inside messages and text',async()=>{
  const {createRepo}=await import('../engine/git/repo.js'),{run}=await import('../engine/git/shell.js');
  const r=createRepo();run(r,'git init');
  for(const cmd of ['cat constructor','echo x > __proto__','git branch toString','git switch -c valueOf','git push constructor main','git log constructor~1'])
    assert.match(run(r,cmd).err||'',/cannot use the name/,cmd);
  assert.equal(run(r,'echo constructor > a.txt').err,undefined);
  run(r,'git add a.txt');assert.equal(run(r,'git commit -m constructor').err,undefined);
});

test('echo > is Destructive only when it overwrites uncommitted changes',async()=>{
  const {createRepo}=await import('../engine/git/repo.js'),{run}=await import('../engine/git/shell.js');
  const r=createRepo(),risk=c=>run(r,c).risk;
  run(r,'echo one > a.txt');assert.equal(risk('echo two > a.txt'),'Safe','no repository yet');
  run(r,'git init');assert.equal(risk('echo three > a.txt'),'Safe','untracked');
  run(r,'git add a.txt');assert.equal(risk('echo four > a.txt'),'Destructive','staged, never committed');
  run(r,'git commit -am first');assert.equal(risk('echo five > a.txt'),'Safe','clean');
  assert.equal(risk('echo six > a.txt'),'Destructive','edited');
  assert.equal(risk('echo six > a.txt'),'Safe','same text loses nothing');
  assert.equal(risk('echo more >> a.txt'),'Safe','appending');
  run(r,'git add a.txt');assert.equal(risk('echo seven > a.txt'),'Destructive','staged edit');
});
