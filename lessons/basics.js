// Git basics: lessons 1-5 (branching, merge vs rebase, stash, reset vs revert, cherry-pick).
// Each lesson is plain data; its steps are drawn by engine/render.js.
import {N,E,P,X,TIP,fk} from '../engine/scene-items.js';

// branching
const bA=[N('','A',60,170),N('','B',120,170),E('','A','B')];
const br=[
{l:-1,c:'HEAD is on main, at commit B',s:[...bA,...TIP('','main','mn',120,170,1,0)]},
{l:0,c:'feature is a new branch at B, and HEAD moves onto it',s:[...bA,...TIP('','main','mn',120,170,0,0),...TIP('','feature','ft',120,170,1,1)]},
{l:2,c:'git add . stages your changes, ready to be saved',s:[...bA,...TIP('','main','mn',120,170,0,0),...TIP('','feature','ft',120,170,1,1)]},
{l:3,c:'the next commit lands on feature',s:[...bA,N('','C',180,115,'g'),E('','B','C'),...TIP('','main','mn',120,170,0,0),...TIP('','feature','ft',180,115,1,1)]},
{l:3,c:'main and feature split after B',s:[...bA,N('','C',180,115),E('','B','C'),...TIP('','main','mn',120,170,0,0),...TIP('','feature','ft',180,115,1,1)]}];
// merge vs rebase
const mt=s=>{const m=104,f=52;return[X('mh','merge',10,16,'hd'),X('mt','keeps both lines',290,16,'tg'),...fk('m',0),...(s?[N('m','M',190,m,'g'),E('m','D','M'),E('m','E','M'),...TIP('m','main','mn',190,m,1,0)]:TIP('m','main','mn',130,m,1,0)),...TIP('m','feature','ft',180,f,0,1)]};
const rb=s=>{const m=254,f=202,h=[X('rh','rebase',10,166,'hd'),X('rt','one straight line',290,166,'tg')];
if(s==2)return[...h,...fk('r',150,'d'),N('r',"C'",180,m,'g'),N('r',"E'",230,m,'g'),E('r','D',"C'"),E('r',"C'","E'"),...TIP('r','main','mn',130,m,0,0),...TIP('r','feature','ft',230,m,1,1)];
return[...h,...fk('r',150),...TIP('r','main','mn',130,m,s==0,0),...TIP('r','feature','ft',180,f,s==1,1)]};
const mr=[
{l:-1,c:'main and feature split after B',s:[...mt(0),...rb(0)]},
{l:0,c:'we start on main',s:[...mt(0),...rb(0)]},
{l:1,c:'merge: a new commit M joins both lines',s:[...mt(1),...rb(0)]},
{l:3,c:'switch to feature so we can rebase it',s:[...mt(1),...rb(1)]},
{l:4,c:'rebase: C and E are copied onto D, one straight line',s:[...mt(1),...rb(2)]}];
// stash
const stash=[
{l:-1,c:'2 changed files, not committed yet',b:[['app.py','style.css'],[]]},
{l:0,c:'2 changed files, not committed yet',b:[['app.py','style.css'],[]]},
{l:1,c:'your changes are tucked away on the stash',b:[[],['app.py','style.css']]},
{l:2,c:'clean tree: free to switch branches',b:[[],['app.py','style.css']]},
{l:3,c:'pop brings your changes back and empties the stash',b:[['app.py','style.css'],[]]}];
// reset vs revert
const b3=(p,o,cc)=>{const m=o+104;return[N(p,'A',30,m),N(p,'B',80,m),N(p,'C',130,m,cc),E(p,'A','B'),E(p,'B','C')]};
const rs=s=>[X('rh','reset',10,16,'hd'),X('rt',s?'history: A B':'history: A B C',290,16,'tg'),...b3('r',0,s?'d':''),...(s?[X('dr','dropped',130,80,'red'),...TIP('r','main','mn',80,104,1,0)]:TIP('r','main','mn',130,104,1,0))];
const rv=s=>[X('vh','revert',10,166,'hd'),X('vt',s?'history: A B C N':'history: A B C',290,166,'tg'),...b3('v',150),...(s?[N('v','N',180,254,'g'),E('v','C','N'),...TIP('v','main','mn',180,254,1,0)]:TIP('v','main','mn',130,254,1,0))];
const rr=[
{l:-1,c:'C was a mistake: undo it',s:[...rs(0),...rv(0)]},
{l:0,c:'reset moves main back, so C is dropped',s:[...rs(1),...rv(0)]},
{l:2,c:'revert adds a new commit N that undoes C',s:[...rs(1),...rv(1)]}];
// cherry-pick
const cb=(o)=>fk('',o);
const cp=(st)=>{const m=144,f=92,a=[...cb(40)];
if(st>=1)a[3]=N('','C',130,f,st==1?'s':st>=2?'s':'');
const r=[...a];
if(st>=1)r.push(X('h','fdbe99e',100,f-26,'hs'));
if(st==3)r.push(N('',"C'",180,m,'g'),E('','D',"C'"),E('',"C","C'",1));
r.push(...TIP('','main','mn',st==3?180:130,m,st>=1,0),...TIP('','feature','ft',180,f,st<1,1));return r};
const ch=[
{l:-1,c:'you want C on main, not all of feature',s:cp(0)},
{l:0,c:'switch to main, where we want the copy',s:cp(1)},
{l:1,c:'find the commit you want: C is fdbe99e',s:cp(2)},
{l:2,c:"C’ is a copy of C, made on main.",s:cp(3)}];
export const basics=[
{id:'branching',n:1,file:'branching.sh',cmd:'git switch -c',title:'Branching',lines:['git switch -c feature','','git add .','git commit -m "add login"'],steps:br,
 when:'Before you start any new piece of work, so main stays safe and working.',mist:'Committing on main by accident. Check which branch you are on with git branch first.'},
{id:'merge-vs-rebase',n:2,file:'merge_rebase.sh',cmd:'merge / rebase',title:'Merge vs Rebase',lines:['git switch main','git merge feature','','git switch feature','git rebase main'],steps:mr,
 when:'Merge to combine finished work honestly. Rebase to tidy your own branch before sharing it.',mist:'Rebasing a branch other people use. It rewrites commits, so never rebase shared branches.'},
{id:'stash',n:3,file:'stash.sh',cmd:'git stash',title:'Stash',lines:['git status --short','git stash','git status --short','git stash pop'],steps:stash,
 when:'You have unsaved work but need to switch branches right now.',mist:'Forgetting the stash exists. Run git stash list now and then to check.'},
{id:'reset-vs-revert',n:4,file:'reset_revert.sh',cmd:'reset / revert',title:'Reset vs Revert',lines:['git reset --hard HEAD~1','','git revert HEAD'],steps:rr,
 when:'Reset to pretend a local commit never happened. Revert to undo a commit you already pushed.',mist:'Using reset --hard on shared history, or expecting it to be gone for ever. git reflog can usually bring it back.'},
{id:'cherry-pick',n:5,file:'cherry_pick.sh',cmd:'git cherry-pick',title:'Cherry-pick',lines:['git switch main','git log --oneline feature','git cherry-pick fdbe99e'],steps:ch,
 when:'You need one commit from another branch, not the whole branch.',mist:'Picking the same commit twice. Merging later can then show confusing duplicates.'}];

// Quick-check question per lesson: [question, options, index of correct option, explanation]
const QZ=[
['You run git switch -c feature and then commit. Where does the new commit go?',['main','feature','Both branches'],1,'HEAD moved to feature, so the commit lands there and main stays where it was.'],
['Which command gives you one straight line of history?',['git merge feature','git rebase main','git stash'],1,'Rebase copies your commits on top of main. Merge keeps both lines and adds a merge commit.'],
['After git stash, what does git status --short show?',['Your changed files','Nothing: the tree is clean','An error'],1,'Your changes are tucked away on the stash, so the working tree is clean.'],
['A bad commit is already pushed. Which undo is safe for teammates?',['git reset --hard HEAD~1','git revert HEAD','git stash'],1,'Revert adds a new commit that undoes the bad one. Reset rewrites history that others already have.'],
['What does git cherry-pick fdbe99e do?',['Moves the whole branch','Copies that one commit onto your current branch','Deletes that commit'],1,'It makes a copy of that commit, C\u2019, on the branch you are on.']];
basics.forEach((l,i)=>l.q=QZ[i]);
const VB=['20 60 220 160',null,null,null,'0 40 230 150'];basics.forEach((l,i)=>l.vb=VB[i]);
