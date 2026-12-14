// Everyday Git, part two: merge conflicts, .gitignore, recovering with the reflog, tags and releases.
import {N,E,P,X,TIP} from '../engine/scene-items.js';
const J=(n,s,t)=>[n,s,t];
const abc=c=>[N('','A',60,150),N('','B',120,150),N('','C',180,150,c||''),E('','A','B'),E('','B','C')];
const HI=['your folder','Git offers to track'];

export const everyday=[
{id:'merge-conflicts',file:'resolve_conflict.sh',cmd:'git merge (conflict)',title:'Merge Conflicts',
 lines:['git merge feature','# CONFLICT in app.txt','cat app.txt','# edit the file: keep the lines you want','git add app.txt','git commit -m "Merge feature"'],
 steps:[
 {l:-1,c:'both branches changed the same line of app.txt',h:['main','feature'],m:'\u25cf',b:[['title: shop (main)'],['title: shop (feature)']]},
 {l:0,c:'Git cannot decide which version wins, so it stops and asks you',t:'git merge feature',p:[J('app.txt','bad','conflict: both changed line 1')]},
 {l:1,c:'a conflict is only a message: nothing is lost, the merge is paused',t:'git merge feature',p:[J('app.txt','bad','needs your decision'),J('merge','run','paused until you fix it')]},
 {l:2,c:'cat shows markers: the top half is your side, the bottom half is theirs',h:['app.txt','what the markers mean'],m:' ',b:[['<<<<<<< HEAD','title: shop (main)','=======','title: shop (feature)','>>>>>>> feature'],['top: your branch','bottom: their branch','delete the marker lines']]},
 {l:3,c:'edit the file so it has exactly the lines you want and no markers',h:['app.txt (edited)','markers'],e:['','markers gone'],m:' ',b:[['title: shop (main)','title: shop (feature)'],[]]},
 {l:4,c:'git add tells Git: this file is resolved',t:'git add app.txt',p:[J('app.txt','ok','marked as resolved')]},
 {l:5,c:'commit finishes the merge. The merge commit has two parents',t:'git commit',p:[J('app.txt','ok','resolved'),J('merge commit','ok','joins main and feature')]}],
 when:'Whenever two branches changed the same lines and Git cannot choose for you.',mist:'Committing with the marker lines still in the file. Search for <<<<<<< before you commit.',
 q:['In a conflicted file, what is between <<<<<<< HEAD and =======?',['The other branch\'s version','Your current branch\'s version','The original before either change'],1,'The top half (after <<<<<<< HEAD) is your current branch. The bottom half, up to >>>>>>>, is the branch you are merging in.']},
{id:'gitignore',file:'gitignore.sh',cmd:'.gitignore / git rm --cached',title:'.gitignore',
 lines:['echo "debug.log" >> .gitignore','echo ".env" >> .gitignore','git status','git add .','git commit -m "Add .gitignore"','git rm --cached .env   # if it was committed before'],
 steps:[
 {l:-1,c:'without .gitignore, Git offers every file in the folder',h:HI,m:'\u25cf',b:[['app.py','.env','debug.log'],['app.py','.env','debug.log']]},
 {l:0,c:'a .gitignore rule hides a file: debug.log disappears from the list',h:HI,m:'\u25cf',b:[['app.py','.env','debug.log','.gitignore'],['app.py','.env','.gitignore']]},
 {l:1,c:'a second rule hides .env, the file with your password',h:HI,m:'\u25cf',b:[['app.py','.env','debug.log','.gitignore'],['app.py','.gitignore']]},
 {l:2,c:'git status no longer mentions the ignored files',h:HI,m:'\u25cf',b:[['app.py','.env','debug.log','.gitignore'],['app.py','.gitignore']]},
 {l:3,c:'git add . skips ignored files, so the secret is never staged',h:['your folder','staged'],m:'\u25cf',b:[['app.py','.env','debug.log','.gitignore'],['app.py','.gitignore']]},
 {l:4,c:'only the safe files are committed',h:['staged','repository'],e:['nothing staged','empty'],m:'\u25cf',b:[[],['app.py','.gitignore']]},
 {l:5,c:'if a file was committed BEFORE you ignored it, .gitignore is not enough: stop tracking it',t:'a file Git already tracks',p:[J('.env','bad','still tracked: .gitignore does not help'),J('git rm --cached','ok','stops tracking, keeps the file')]}],
 when:'Before your first commit in any project: logs, passwords, build folders and editor files.',mist:'Adding a rule for a file Git already tracks. .gitignore only hides untracked files; use git rm --cached to stop tracking one.',
 q:['You added .env to .gitignore but Git still shows changes to it. Why?',['.gitignore is broken','It was already tracked, and .gitignore only affects untracked files','Git ignores the .gitignore file'],1,'A rule only hides files Git is not tracking yet. For one that is already tracked, run git rm --cached .env and commit.']},
{id:'reflog-recovery',file:'reflog_recovery.sh',cmd:'git reflog',title:'Recover with the Reflog',vb:'20 60 220 160',
 lines:['git reset --hard HEAD~1   # oops','git reflog','git branch rescue HEAD@{1}','git reset --hard HEAD@{1}   # or move main back'],
 steps:[
 {l:-1,c:'main has three commits and you are on C',s:[...abc(),...TIP('','main','mn',180,150,1,0)]},
 {l:0,c:'oops: reset --hard moved main back, and C looks gone ("dropped")',s:[N('','A',60,150),N('','B',120,150),N('','C',180,150,'d'),E('','A','B'),E('','B','C'),X('dr','dropped',180,126,'red'),...TIP('','main','mn',120,150,1,0)]},
 {l:1,c:'git reflog is Git\u2019s diary of where HEAD has been. C is still in it',h:['git reflog','what it says'],m:' ',b:[['HEAD@{0}: reset: moving to HEAD~1','HEAD@{1}: commit: add C','HEAD@{2}: commit: add B'],['the newest move','HEAD was here before the mistake','older']]},
 {l:2,c:'git branch rescue HEAD@{1} gives C a branch, so it cannot be lost again',s:[...abc(),...TIP('','main','mn',120,150,1,0),...TIP('','rescue','ft',180,150,0,1)]},
 {l:3,c:'or git reset --hard HEAD@{1} puts main straight back on C',s:[...abc(),...TIP('','main','mn',180,150,1,0)]}],
 when:'After a reset, rebase, amend or branch deletion that seems to have destroyed commits. Act soon: reflog entries expire.',mist:'Panicking and running more commands. Do not run git gc, and make a rescue branch before experimenting.',
 q:['After git reset --hard HEAD~1 you want the lost commit back. Where do you look?',['git log','git reflog','git status'],1,'git log only shows commits reachable from your branch. git reflog remembers every place HEAD has been, including the commit you just left.']},
{id:'tags-releases',file:'tags_releases.sh',cmd:'git tag / releases',title:'Tags & Releases',vb:'20 60 220 160',
 lines:['git tag v1.0','git tag','git push origin v1.0','# GitHub: Releases > Draft a new release','# choose tag v1.0 and publish'],
 steps:[
 {l:-1,c:'main is at C. You want a permanent name for this version',s:[...abc(),...TIP('','main','mn',180,150,1,0)]},
 {l:0,c:'git tag v1.0 puts a name on this exact commit. Tags never move',s:[...abc(),...TIP('','main','mn',180,150,1,0),P('','v1.0','v1.0','tg',158,196)]},
 {l:1,c:'git tag lists your tags',h:['git tag','what it means'],m:'\u25cf',b:[['v1.0'],['one name for one commit']]},
 {l:2,c:'tags are not pushed with your branches: push the tag on purpose',h:['your computer','GitHub'],m:'\u25cf',b:[['v1.0'],['v1.0']]},
 {l:3,c:'on GitHub, a release starts from a tag',t:'GitHub \u2192 Releases',p:[J('Release v1.0','run','choose the tag, write the notes')]},
 {l:4,c:'published: people can download exactly what v1.0 was',t:'GitHub \u2192 Releases',p:[J('Release v1.0','ok','published from tag v1.0')]}],
 when:'Whenever you ship a version people should be able to name, find and download.',mist:'Assuming git push uploads tags. It does not: push each tag by name, or all of them with git push --tags.',
 q:['Does a plain git push upload your tags?',['Yes, always','No, tags are pushed separately','Only annotated tags'],1,'Tags stay local until you push them: git push origin v1.0, or git push --tags for all of them.']},
];
