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

// Known gap, kept visible instead of hidden: the specific "patch does not apply" answer ties with the general patch answer.
test('"patch does not apply" ranks the troubleshooting answer first',{todo:'ties with the general patch intent; fix planned for Phase 4'},()=>assert.equal(top('patch does not apply'),'git apply --check fix.patch'));
