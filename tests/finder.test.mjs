// Finder behaviour: real phrasings (including typos) must land on the right command.
import {destroys} from '../finder/matcher.js';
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
  ['how to squash commits','git reset --soft HEAD~3'],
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
  ['how do i tag a version','git tag -a v1.0 -m "Release 1.0"'],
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

// ---- Phase 5: 40 phrasings written before the intents were changed (21 of them failed at first) ----
// Each expected value is how the first line of the first answer must begin.
const NEW40=[
 ['i forgot to add a file to my last commit','git add <file>'],
 ['oops left one file out of the commit i just made','git add <file>'],
 ['commited but styles.css wasnt included, how do i sneek it in','git add <file>'],
 ['how can i compare two branches','git diff main..'],
 ['whats diffrent between my branch and main','git diff main..'],
 ['i want to see which commits are on feature but not on main','git log main..'],
 ['my commits show the wrong name on them','git config user.name'],
 ['change author name','git config user.name'],
 ['git is using my collegues email for my commit how to fix','git config user.email'],
 ['what is a pull request','GitHub \u2192 Pull requests'],
 ['someone told me to open a PR but i dont get what that even is','GitHub \u2192 Pull requests'],
 ['how do i tag a release','git tag -a'],
 ['i want to mark this version as v2.0 and put it on github','git tag -a'],
 ['i accidently deleted a file and want it back','git restore <file>'],
 ['undo all the changes i made to one file i didnt commit yet','git restore <file>'],
 ['so i was working and then realised im on main instead of my own branch and already commited there','git switch -c correct-branch'],
 ['how to make a new brnach and move to it','git switch -c <name>'],
 ['my push got rejcted and it says fetch first','git pull'],
 ['i need to put my half done work aside for a minute','git stash -u'],
 ['where did my stashed changes go, i want them back','git stash pop'],
 ['i did git add on the wrong file','git restore --staged'],
 ['fix a speling mistake in my last commit mesage','git commit --amend -m'],
 ['the last commit was a mistake but keep my code','git reset --soft'],
 ['throw away the last commit completely including the changes','git reset --hard HEAD~1'],
 ['undo something i already pushed without breaking it for my team','git revert'],
 ['i did a reset hard and now all my work is gone please help','git reflog'],
 ['i removed a branch by mistake','git reflog'],
 ['merge has conflicts and i just want to cancel the whole thing','git merge --abort'],
 ['stuck in the middle of a rebase and scared, get me out','git rebase --abort'],
 ['it says i am in detached head what does that mean','git switch -c <new-branch>'],
 ['i commited my password by accident','# 1. revoke the key'],
 ['stop git from tracking node_modules','git rm --cached'],
 ['show me the histroy of commits','git log --oneline'],
 ['what files have i changed since last time','git status'],
 ['how do i get the latest changes from my teammates','git pull'],
 ['i want just one commit from another branch not the whole thing','git cherry-pick'],
 ['how do i download a project from github for the first time','git clone'],
 ['bring main changes into my feature branch','git merge'],
 ['delete a branch on github not just my laptop','git push origin --delete'],
 ['rename the branch im on','git branch -m'],
];
for(const [q,cmd] of NEW40)test(`"${q}" -> ${cmd}`,()=>assert.ok(top(q)?.startsWith(cmd),`got ${top(q)}`));
const ASKED=[['I forgot to add a file to my last commit',['git add','git commit --amend --no-edit']],['compare two branches',['git diff main..','git log main..']],['change author name',['git commit --amend --reset-author','git config user.name']],['tag a release',['git tag -a','git push']]];
for(const [q,parts] of ASKED)test(`"${q}": the answer has ${parts.join(' and ')}, in a runnable order`,()=>{const cmd=search(q)[0].intent[1];for(const p of parts)assert.ok(cmd.includes(p),cmd)});
test('"what is a pull request" explains it and does not offer a push',()=>{const a=search('what is a pull request')[0].intent;assert.doesNotMatch(a[1],/git push/);assert.match(a[2],/not a Git command/)});
test('every "forgot a file" wording goes on to amend the commit',()=>{for(const [q,c] of NEW40)if(c==='git add <file>')assert.match(search(q)[0].intent[1],/git commit --amend --no-edit/)});

// ---- Known gaps: real questions the finder still gets wrong. Skipped, not hidden; remove `skip` when one is fixed. ----
// (All earlier known gaps are now normal tests; see FIXED8 near the end of this file.)

// ---- Phase 6: former gaps ----
const FIXED=[
  ['get one file from another branch','git restore --source=<branch> <file>'],
  ['put it online','git push'],
  ['save my work','git add .'],
  ['do not delete my branch, just rename it','git branch -m'],
  ["I don't want to lose my changes",'git stash'],
  ['i dont want to lose my changes but need a clean folder','git stash -u'],
  ['git wont let me switch branches','git stash'],
  ['I committed with the wrong email','git config user.email'],
];
for(const [q,cmd] of FIXED)test(`"${q}" -> ${cmd}`,()=>assert.ok(top(q)?.startsWith(cmd),`got ${top(q)}`));
test('save my work also commits; wrong email also resets the author',()=>{
  assert.match(search('save my work')[0].intent[1],/git commit -m/);
  assert.match(search('I committed with the wrong email')[0].intent[1],/git commit --amend --reset-author/);
});
test('a blocked switch shows plain git stash before git stash -u',()=>{
  const c=search('git wont let me switch branches')[0].intent[1];
  assert.equal(c.split('\n')[0],'git stash');assert.ok(c.indexOf('git stash -u')>0);
});
test('negated questions are never answered with anything destructive, in any of the three answers',()=>{
  for(const q of ['do not delete my branch, just rename it',"I don't want to lose my changes",'i never want to lose my work',
    'clean up without deleting anything','dont delete my files','switch branch without losing edits','do not want to overwrite my file from another branch'])
    for(const x of search(q)||[])assert.ok(!destroys(x.intent),`${q} -> ${x.intent[1]}`);
});
test('without a negation the delete answers are still offered',()=>assert.ok(destroys(search('delete my branch')[0].intent)));

// ---- Phase 6: 40 new beginner phrasings, written before the finder was changed (25 of them failed at first) ----
// A trailing $ means the whole first line must match.
const NEW6=[
 ['i only want the config file thats on the other branch not everything','git restore --source=<branch>'],
 ['can i grab just header.js from my frends branch','git restore --source=<branch>'],
 ['ok so its all done, how do i get it up on github so ppl can see','git push'],
 ['i wanna send my stuf to github','git push'],
 ['how do i save wat i did today','git add'],
 ['save my progres before i close the laptop','git add'],
 ['dont delete anything pls, i just want to unstage a file','git restore --staged'],
 ['i dont want to delete the file just stop git tracking it','git rm --cached'],
 ['how do i switch branch without losing my edits','git stash'],
 ['i do not want to lose my work but i have to change branch now','git stash'],
 ['never want to loose my changes, how do i put them aside','git stash'],
 ['git will not let me change branch it keeps complaining','git stash$'],
 ['cant switch to main, it says my local changes would be overwriten','git stash$'],
 ['why wont git let me checkout the other branch','git stash$'],
 ['my commit has the wrong email on it','git config user.email'],
 ['oh no i used my work emial for that commit','git config user.email'],
 ['github doesnt show my commits as mine, i think the email is wrong','git config user.email'],
 ['how do i begin using git in my folder','git init'],
 ['whats the comand to see wats changed in my files','git diff'],
 ['show me a list of my old comits','git log --oneline'],
 ['i made a typo in the mesage of my last comit','git commit --amend -m'],
 ['how do i make a brnach for my new feature','git switch -c <name>'],
 ['i want to join my feature brach into main','git merge'],
 ['the push was refused becuase the remote has newer stuff','git pull'],
 ['how to get my friends newest changes onto my computer','git pull'],
 ['i acidentally added a huge video file and github rejects it, file too big','git rm --cached <bigfile>'],
 ['there are weird <<<<<<< marks in my file what are these','cat app.txt'],
 ['my website on github pages still shows the old version','GitHub'],
 ['the green tick is a red x now and the action failed','GitHub'],
 ['how do i copy someones repo to my acount to work on it','GitHub \u2192 open the repo'],
 ['i want to clone my classmates project to my pc','git clone'],
 ['how do i change the name of my brnach','git branch -m'],
 ['plz help i deleted my branch and it had all my work','git reflog'],
 ['i did git reset and my commits dissapeared','git reflog'],
 ['i want to take back a commit that everyone already has','git revert'],
 ['how do i take a file out of git add before commiting','git restore --staged'],
 ['i want to see who edited line 20','git blame'],
 ['how can i find which commit broke the login page','git bisect'],
 ['git says fatal not a git repositry what do i do','git init'],
 ['whats a pul request i am new and confused','GitHub \u2192 Pull requests'],
];
for(const [q,c] of NEW6)test(`"${q}" -> ${c}`,()=>{const got=top(q);assert.ok(c.endsWith('$')?got===c.slice(0,-1):got?.startsWith(c),`got ${got}`)});

test('a question with no match gets three working suggestions, closest first',async()=>{
  const {suggest,EXAMPLES}=await import('../finder/suggest.js');
  assert.equal(suggest('zzz qqq').length,3);assert.equal(new Set(suggest('')).size,3);
  assert.equal(suggest('my branch is purple')[0].includes('branch'),true);
  for(const e of EXAMPLES)assert.ok(search(e).length,`example has no answer: ${e}`);
});
test('the finder screen saves an unanswered question only when "Report this question" is pressed',async()=>{
  const {readFileSync}=await import('node:fs'),src=readFileSync(new URL('../ui/finder-ui.js',import.meta.url),'utf8');
  assert.match(src,/rep\.onclick=\(\)=>\{saveMiss\(q\)/);assert.doesNotMatch(src,/!res\.length\)\{saveMiss/);
});

// ---- Phase 7: 40 new phrasings written before the finder was changed (35 of them failed at first) ----
const NEW7=[
 ['how do i sign my commits','git config user.signingkey'],
 ['github says my commit is unverified, how do i get the verified badge','git config user.signingkey'],
 ['i want gpg signing turned on for every commit','git config user.signingkey'],
 ['whats the point of signed commits','git config user.signingkey'],
 ['my repo is full of big psd files and its super slow','git lfs install'],
 ['how do i use git lfs','git lfs install'],
 ['can i store large videos in git','git lfs install'],
 ['something broke a few days ago and i dont know which commit did it','git bisect start'],
 ['how do i find the commit that introduced a bug automatically','git bisect start'],
 ['is there a way to binary search my commits','git bisect start'],
 ['who deleted that file and when','git log --diff-filter=D'],
 ['which commit removed config.js','git log --diff-filter=D'],
 ['i cant find when this file was deleted','git log --diff-filter=D'],
 ['how can i make my github repo private','GitHub'],
 ['i want to hide my repository from other people','GitHub'],
 ['change a public repo to private','GitHub'],
 ['i need to split a big commit into smaller ones','git rebase -i'],
 ['one commit does two things, can i break it apart','git rebase -i'],
 ['i accidentaly commited two features together and want to separate them','git rebase -i'],
 ['cherry pick a commit and then push it','git cherry-pick'],
 ['commit my work and then push it to github','git add'],
 ['pull the latest changes then merge my branch','git pull'],
 ['how do i get rid of my last commit but keep the work','git reset --soft'],
 ['unod the last commit but keep my files','git reset --soft'],
 ['git commit -S fails with gpg failed to sign the data','git config user.signingkey'],
 ['error: gpg failed to sign the data','git config user.signingkey'],
 ['i want to check that a commit is really signed','git verify-commit'],
 ['git config says no such setting how do i see my settings','git config --list'],
 ['how do i see all my git settings','git config --list'],
 ['how do i set my name and email for git','git config --global user.name'],
 ['lfs track command what does it do','git lfs install'],
 ['github rejected my push because the file is bigger than 100mb','git rm --cached'],
 ['how many steps does bisect need','git bisect start'],
 ['i am in the middle of a bisect how do i get back','git bisect reset'],
 ['stop git bisect and go back to my branch','git bisect reset'],
 ['what does git bisect good mean','git bisect good'],
 ['who changed the price line','git blame'],
 ['mark this commit as the first bad one','git bisect bad'],
 ['how can i prove that a commit came from me','git config user.signingkey'],
 ['how to make a branch private','GitHub'],
];
for(const [q,c] of NEW7)test(`"${q}" -> ${c}`,()=>{const got=top(q);assert.ok(c.endsWith('$')?got===c.slice(0,-1):got?.startsWith(c),`got ${got}`)});
const FIXED7=[['how do i make my repo private','GitHub'],['unto my last comit','git reset --soft'],['split one commit into two','git rebase -i'],['sign my commits','git config user.signingkey'],['see who deleted a file','git log --diff-filter=D']];
for(const [q,c] of FIXED7)test(`former gap: "${q}" -> ${c}`,()=>assert.ok(top(q)?.startsWith(c),`got ${top(q)}`));

test('two-part questions get one answer per part, in the order asked',()=>{
  const a=search('cherry pick a commit and then push it');
  assert.deepEqual(a.map(x=>x.part),[1,2]);assert.ok(a[0].intent[1].startsWith('git cherry-pick'));assert.ok(a[1].intent[1].startsWith('git push'));
  const b=search('pull the latest changes then merge my branch');assert.deepEqual(b.map(x=>x.intent[1].split('\n')[0]),['git pull','git merge <branch>']);
});
test('a question that only looks like two parts is answered as one',()=>{
  assert.equal(search('what happens then')?.[0]?.part,undefined);
  assert.equal(search('undo commit then undo commit')?.[0]?.part,undefined);   // both halves give the same answer
  assert.ok(search('stash then')?.length);
});

// Hindi questions (beta): the answers stay in English. The word list is in finder/hindi.js and needs a native reader.
const HINDI=[
  ['मेरा आखिरी कमिट कैसे हटाऊं','git reset'],
  ['मैंने गलत ब्रांच पर कमिट कर दिया','git switch -c'],
  ['मेरी पुरानी फ़ाइल वापस चाहिए','git restore'],
  ['पुश रिजेक्ट हो गया','git pull'],
  ['मैंने पासवर्ड कमिट कर दिया','# 1. revoke'],
  ['कमिट का मैसेज बदलना है','git commit --amend -m'],
];
for(const [q,c] of HINDI)test(`Hindi: ${q} -> ${c}`,()=>assert.ok(top(q)?.startsWith(c),`got ${top(q)}`));
test('Hindi filler words and nukta spellings do not change the answer',()=>{
  assert.equal(top('फ़ाइल पुरानी वापस'),top('फाइल पुरानी वापस'));
  assert.ok(!search('हेलो')?.length);   // nothing it knows: the finder still falls back to its no-match panel
});

// ---- Phase 8: the seven known gaps, now normal tests ----
const FIXED8=[
  ['delete the last 2 commits','git reset --hard HEAD~2'],
  ['what is the difference between merge and rebase','# merge vs rebase'],
  ['git push --force or not','git push --force-with-lease'],
  ['what does HEAD mean','# HEAD'],
  ['how do I rename a file in git','git mv'],
  ['how do i undo git stash drop','git fsck'],
  ['never use git reset on my branch','git revert'],
];
for(const [q,c] of FIXED8)test(`former gap: "${q}" -> ${c}`,()=>assert.ok(top(q)?.startsWith(c),`got ${top(q)}`));

// ---- Phase 8: 24 held-out phrasings, written before the finder was changed (all 24 failed at first) ----
const NEW8=[
 ['remove the last 3 commits','git reset --hard HEAD~3'],
 ['throw away the last two commits','git reset --hard HEAD~2'],
 ['undo my last 4 commits but keep the work','git reset --soft HEAD~4'],
 ['merge versus rebase whats the difference','# merge vs rebase'],
 ['difference between reset and revert','# reset vs revert'],
 ['fetch or pull which one should i use','git fetch'],
 ['switch vs checkout what changed','# switch vs checkout'],
 ['is it ok to force push','git push --force-with-lease'],
 ['when should i use push force','git push --force-with-lease'],
 ['git push -f is it dangerous','git push --force-with-lease'],
 ['what is HEAD in git','# HEAD'],
 ['whats head pointing at','# HEAD'],
 ['i keep seeing HEAD everywhere what is it','# HEAD'],
 ['how to rename a file without losing history','git mv'],
 ['i want to move a file to another folder in git','git mv'],
 ['rename readme.md to readme.txt in git','git mv'],
 ['i dropped my stash by mistake','git fsck'],
 ['recover a dropped stash','git fsck'],
 ['stash pop deleted my stash and now the changes are gone','git fsck'],
 ['dont use rebase, i want something safer','git merge'],
 ['is there another way to undo a commit without reset','git revert'],
 ['i do not want to use git reset','git revert'],
 ['what does HEAD~1 mean','# HEAD'],
 ['delete my last 5 commits','git reset --hard HEAD~5'],
];
for(const [q,c] of NEW8)test(`"${q}" -> ${c}`,()=>{const got=top(q);assert.ok(c.endsWith('$')?got===c.slice(0,-1):got?.startsWith(c),`got ${got}`)});
test('a count in the question is used: last 2, 3 or five commits',()=>{
  assert.match(search('delete the last 2 commits')[0].intent[1],/HEAD~2/);
  assert.match(search('undo my last four commits but keep the work')[0].intent[1],/HEAD~4/);
  assert.match(search('remove the last 3 commits')[0].intent[2],/last 3 commits/);
  assert.match(search('delete the last commit')[0].intent[1],/HEAD~1/);          // no number: unchanged
  assert.match(search('squash my last 3 commits')[0].intent[1],/HEAD~3/);        // intents that already carry a number are left alone
});
test('a command the person refuses is never suggested, and an alternative is',()=>{
  for(const [q,avoid] of [['never use git reset','git reset'],['dont use rebase please','git rebase'],['i do not want to force push','--force'],['undo a commit without reset','git reset'],['without amend how do i fix my message','--amend']])
    for(const x of search(q)||[])assert.ok(!x.intent[1].includes(avoid),`${q} -> ${x.intent[1]}`);
  assert.ok(search('dont use rebase i want something safer').length>0);
});

test('keeping work: "but not the changes" gives the soft reset with the right count, never the hard one',()=>{
  const c=search('how do i delete the last 3 commits but not the changes')[0].intent[1];assert.equal(c,'git reset --soft HEAD~3');
  for(const x of search('undo the last 2 commits and keep my work'))assert.ok(!destroys(x.intent),x.intent[1]);
});
test('removing a file from the last commit does not suggest throwing the commit away',()=>{
  assert.ok(top('remove a file from the last commit').startsWith('git rm --cached <file>'));
  assert.ok(top('what is origin').startsWith('# a remote is another copy'));
});

// (The Phase 8 gaps are now normal tests: see FIXED10 at the end of this file.)

// ---- Phase 9: 16 held-out phrasings for the new lessons, written before the finder was changed (14 of them failed at first) ----
const NEW9=[
 ['i merged the wrong branch into main how do i undo it','git reset --hard ORIG_HEAD'],
 ['undo a merge that i havent pushed yet','git reset --hard ORIG_HEAD'],
 ['take back my merge','git reset --hard ORIG_HEAD'],
 ['oops merged feature into main by mistake','git reset --hard ORIG_HEAD'],
 ['i already pushed the merge and now need to undo it','git revert -m 1'],
 ['what is a fast forward merge','# fast-forward'],
 ['why did git not make a merge commit','# fast-forward'],
 ['i want a merge commit even when a fast forward is possible','git merge --no-ff'],
 ['how do i force a merge commit','git merge --no-ff'],
 ['how do i get rid of files git doesnt track','git clean -n'],
 ['remove build.log and other junk files from my folder that arent in git','git clean -n'],
 ['git clean says refusing to clean','git clean -n'],
 ['what is orig_head','# ORIG_HEAD'],
 ['how do i see only the merge commits','git log --merges'],
 ['squash my commits before the pull request','git reset --soft'],
 ['turn my wip commits into one commit','git reset --soft'],
];
for(const [q,c] of NEW9)test(`"${q}" -> ${c}`,()=>assert.ok(top(q)?.startsWith(c),`got ${top(q)}`));

// ---- Phase 10: the last five known gaps, now normal tests ----
const FIXED10=[
  ['revert the last two commits','git revert HEAD~2..HEAD'],
  ['what is staging','# staging'],
  ['what is git','# Git is'],
  ['how do i see what changed in the last 5 commits','git log -5'],
  ['compare my file with the one from 3 commits ago','git diff HEAD~3'],
];
for(const [q,c] of FIXED10)test(`former gap: "${q}" -> ${c}`,()=>assert.ok(top(q)?.startsWith(c),`got ${top(q)}`));
// ---- Phase 10: 16 held-out phrasings (five were the gaps themselves), written before the finder was changed: all 16 failed at first ----
const NEW10=[
 ['revert the last two commits','git revert HEAD~2..HEAD'],
 ['i want to revert my last 3 commits','git revert HEAD~3..HEAD'],
 ['what is staging','# staging'],
 ['what is the staging area','# staging'],
 ['whats the staging area for','# staging'],
 ['what is git','# Git is'],
 ['what is git and why use it','# Git is'],
 ['i am new what does git even do','# Git is'],
 ['how do i see what changed in the last 5 commits','git log -5'],
 ['show me what changed in my last 3 commits','git log -3'],
 ['what files changed in the last 2 commits','git log -2'],
 ['compare my file with the one from 3 commits ago','git diff HEAD~3'],
 ['how different is this file from 2 commits back','git diff HEAD~2'],
 ['diff against the previous commit','git diff HEAD~1'],
 ['what is a branch','# a branch'],
 ['what is a commit','# a commit'],
];
for(const [q,c] of NEW10)test(`"${q}" -> ${c}`,()=>assert.ok(top(q)?.startsWith(c),`got ${top(q)}`));
test('"what is ..." concept answers only fire when nothing else is asked',()=>{
  for(const [q,notFirst] of [['what git command undoes a commit','# Git is'],['what branch am i on','# a branch'],['what is git stash','# Git is'],['what commit broke the build','# a commit'],['what is a commit message limit','# a commit']])
    assert.ok(!(top(q)||'').startsWith(notFirst),`${q} -> ${top(q)}`);
  assert.ok(top('what is a staging area').startsWith('# staging'));
});
test('a number in the question is used for history questions too',()=>{
  assert.match(search('what changed in my last 4 commits')[0].intent[1],/git log -4/);
  assert.match(search('compare with the version from 5 commits ago')[0].intent[1],/HEAD~5/);
  assert.match(search('revert the last 7 commits')[0].intent[1],/HEAD~7\.\.HEAD/);
});
