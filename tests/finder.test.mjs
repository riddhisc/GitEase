// Finder behaviour: real phrasings (including typos) must land on the right command.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {search,tokenize,near} from '../finder/matcher.js';

const top=q=>{const r=search(q);return r&&r.length?r[0].intent[1].split('\n')[0]:null};
const all=q=>(search(q)||[]).map(r=>r.intent[1].split('\n')[0]);

const CASES=[
  ['i need my old repo back','git log --oneline'],
  ['I committed to the wrong branch','git switch -c correct-branch'],
  ['I already pushed a bad commit','git revert <hash>'],
  ['how do i delete a branch','git branch -d <name>'],
  ['push rejected, what now?','git pull'],
  ['how do I undo git add?','git restore --staged <file>'],
  ['i lost my commits after reset','git reflog'],
  ['i accidentally deleted a branch','git reflog'],
  ['how to squash commits','git rebase -i HEAD~3'],
  ['my gitignore is not working','git rm -r --cached .'],
  ['difference between pull and fetch','git fetch   # look, change nothing'],
  ['fatal: not a git repository','git init'],
  ['what does git stash do','git stash -u'],
  ['merge conflict help','git merge --abort'],
  ['error: src refspec main does not match any','git branch'],
  ['LF will be replaced by CRLF','git config --global core.autocrlf true   # Windows'],
  ['No url found for submodule path','git rm --cached <folder>'],
  ['how do I open a pull request','git push -u origin <branch>'],
];
for(const [q,cmd] of CASES)test(`"${q}" -> ${cmd}`,()=>assert.equal(top(q),cmd));

test('typos still match (barnch for branch)',()=>assert.equal(top('how to rename a barnch'),'git branch -m <new-name>'));
test('everyday synonyms: repo = repository = project',()=>{
  assert.deepEqual(tokenize('my repository'),tokenize('my repo'));
  assert.deepEqual(all('I need my old repository back'),all('i need my old repo back'));
});
test('upper case and punctuation do not matter',()=>assert.equal(top('PUSH REJECTED!!!'),top('push rejected')));
test('nothing typed returns null; gibberish returns an empty list',()=>{assert.equal(search(''),null);assert.equal(search('   '),null);assert.deepEqual(search('asdf qwerty'),[])});
test('returns at most three answers, best first',()=>{const r=search('i need my old repo back');assert.ok(r.length<=3);for(let i=1;i<r.length;i++)assert.ok(r[i-1].score>=r[i].score)});
test('near() allows one typo only on longer words',()=>{assert.ok(near('branch','barnch'));assert.ok(near('commit','comit'));assert.ok(!near('add','and'));assert.ok(!near('branch','merge'))});

test('Phase 3 phrasings: protected branch, forks, leaked keys, tags',()=>{
  assert.equal(top('my push was rejected: protected branch'),'git switch -c my-change');
  assert.equal(top('how do I fork a repo'),'git remote add upstream <original-url>');
  assert.equal(top('I pushed my api key to github'),'# 1. revoke the key on the service and make a new one');
  assert.equal(top('how do I push a tag'),'git push origin v1.0');
});

// ---- Phase 4: a broad set of real phrasings, including typos and everyday wording ----
const MORE=[
  ['i commited to the wrong brnach','git switch -c correct-branch'],
  ['how do i undo my last comit','git reset --soft HEAD~1'],
  ['recover a deleted brach','git reflog'],
  ['how do i stahs my changes','git stash -u'],
  ['upload my code to github','git push'],
  ['how do i see what changed','git diff'],
  ['how can i tell who changed this line','git blame <file>'],
  ['my commit message has a typo','git commit --amend -m "better message"'],
  ['delete a file from git but keep it on my computer','git rm --cached <file>'],
  ['how do i make a new branch','git switch -c <name>'],
  ['how to combine two branches','git merge <branch>'],
  ['start a new project','git init'],
  ['show me the commit history','git log --oneline'],
  ['throw away all my changes','git restore .'],
  ['i cannot push to main because the branch is protected','git switch -c my-change'],
  ['what is continuous integration','.github/workflows/ci.yml'],
  ['how do i tag a version','git tag v1.0'],
  ['how do i fork a repo','git remote add upstream <original-url>'],
  ['i pushed my api key to github','# 1. revoke the key on the service and make a new one'],
  ['how do I push a tag','git push origin v1.0'],
  ['what are the conflict marker lines','cat app.txt'],
  ['patch does not apply','git apply --check fix.patch'],
  ['does not match index','git apply --check fix.patch'],
];
for(const [q,cmd] of MORE)test(`"${q}" -> ${cmd}`,()=>assert.equal(top(q),cmd));
for(const q of ['my github build failed','github pages is not updating','my github action failed'])test(`"${q}" points at the Actions tab`,()=>assert.match(top(q),/^GitHub/));
test('every answer says which of your words it matched',()=>{
  const r=search('i need my old repo back');assert.ok(r.length>0);
  for(const x of r){assert.ok(Array.isArray(x.matched)&&x.matched.length>0);assert.ok(x.matched.every(w=>'i need my old repo back'.split(' ').includes(w)))}
  assert.ok(search('how do i stahs my changes')[0].matched.includes('stahs'));
});
test('ties go to the answer that explains more of your words',()=>{
  const r=search('patch does not apply');assert.equal(r[0].intent[1].split('\n')[0],'git apply --check fix.patch');assert.ok(r[0].matched.length>=3);
});
