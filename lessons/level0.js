// Level 0: the very first lesson, for someone who has never used Git.
// The three cards are the three places a file can be: your working folder, the staging area, the repository.
const J=(n,s,t)=>[n,s,t],T='where your file is now';
const area=(w,s,r)=>[J('working folder',...w),J('staging area',...s),J('repository',...r)];

export const level0=[
{id:'first-repo',file:'first_repo.sh',cmd:'git init / add / commit',title:'Your First Repository',
 lines:['git init','echo "hello" > hello.txt','git status','git add hello.txt','git commit -m "first commit"','git log --oneline'],
 steps:[
 {l:-1,c:'a folder is just a folder until Git starts watching it',t:T,p:area(['run','empty'],['wait','nothing staged'],['wait','not created yet'])},
 {l:0,c:'git init turns the folder into a repository',t:T,p:area(['run','empty'],['wait','nothing staged'],['ok','created, no commits yet'])},
 {l:1,c:'you create a file. Git has not noticed it yet',t:T,p:area(['run','hello.txt (new)'],['wait','nothing staged'],['ok','no commits yet'])},
 {l:2,c:'git status says hello.txt is untracked: Git sees it but is not saving it',t:T,p:area(['run','hello.txt (untracked)'],['wait','nothing staged'],['ok','no commits yet'])},
 {l:3,c:'git add moves it to the staging area: "include this in my next save"',t:T,p:area(['ok','hello.txt'],['run','hello.txt (staged)'],['ok','no commits yet'])},
 {l:4,c:'git commit saves a snapshot of everything staged into the repository',t:T,p:area(['ok','hello.txt'],['ok','empty again'],['run','commit: first commit'])},
 {l:5,c:'git log lists your snapshots, newest first',t:T,p:area(['ok','hello.txt'],['ok','empty'],['ok','1 commit: first commit'])}],
 when:'The first time you put a project under version control, and every time you save a step of your work.',mist:'Forgetting git add. A commit only saves what is staged, so an unstaged change is left out.',
 q:['Which command saves a snapshot into the repository?',['git add','git commit','git status'],1,'git add only puts a file on the "include this" list (the staging area). git commit saves what is staged.']},
];
