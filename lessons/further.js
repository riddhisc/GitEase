// Going further: finding a bug with git bisect, signing commits, and storing big files with Git LFS.
// Same simple two-box format as the Workflow tools lessons.
const DOT='\u25cf';

export const further=[
{id:'bisect',file:'find_the_bug.sh',cmd:'git bisect',title:'Find the Commit That Broke It',
 lines:['git bisect start','git bisect bad','git bisect good HEAD~7','# test it, then answer: git bisect good  or  git bisect bad','# ...repeat until Git names the culprit','git bisect reset'],
 steps:[
 {l:-1,c:'prices show NaN, but they worked eight commits ago. Which commit broke them?',h:['history','you'],e:['','no idea yet'],m:DOT,b:[['8 commits'],['bug: NaN']]},
 {l:0,c:'start tells Git you are hunting for a bug',h:['history','you'],m:DOT,b:[['8 commits'],['hunting']]},
 {l:1,c:'bad: the commit you are on has the bug',h:['suspects','you'],m:DOT,b:[['newest = bad'],['hunting']]},
 {l:2,c:'good: name an old commit where it still worked. The culprit is somewhere in between',h:['suspects','you'],m:DOT,b:[['oldest = good','newest = bad','7 suspects between'],['hunting']]},
 {l:3,c:'Git jumps to the middle. You test it and answer. Each answer throws away half the suspects: 8, 4, 2, 1',h:['suspects left','you'],m:DOT,b:[['4','2','1'],['test, then good or bad']]},
 {l:4,c:'with one suspect left, Git names the first bad commit',h:['result','you'],m:DOT,b:[['first bad: round prices'],['found it']]},
 {l:5,c:'reset ends the hunt and puts your folder back where it was',h:['history','you'],m:DOT,b:[['back on main'],['now revert that commit']]}],
 when:'When something that used to work is broken and you do not know which of many commits did it. About ten tests find the culprit among a thousand commits.',
 mist:'Forgetting to run git bisect reset. You stay on an old commit, not on your branch.',
 q:['About how many tests does git bisect need to find one bad commit among 1000?',['About 1000, one per commit','About 10, because each answer halves the suspects','About 100'],1,'Each answer removes half the suspects: 1000, 500, 250 and so on, so about 10 steps are enough (2 to the power 10 is 1024).']},
{id:'signing-commits',file:'signed_commits.sh',cmd:'git commit -S',title:'Sign Your Commits',
 lines:['gpg --full-generate-key   # or make an SSH key','git config user.signingkey <KEY-ID>','git config commit.gpgsign true','git commit -m "add login"','git log --show-signature','# GitHub: add your public key to your account'],
 steps:[
 {l:-1,c:'a commit\u2019s name and email are just text. Anyone can set yours',h:['commit says','really made by'],e:['','nobody can tell'],m:DOT,b:[['Author: you'],['? (anyone could)']]},
 {l:0,c:'you make a key pair: a private key that stays with you and a public key you can share',h:['private key','public key'],m:DOT,b:[['stays on your computer'],['safe to share']]},
 {l:1,c:'tell Git which key to sign with',h:['git setting','value'],m:DOT,b:[['user.signingkey'],['your key id']]},
 {l:2,c:'switch on automatic signing, so you never forget',h:['git setting','value'],m:DOT,b:[['user.signingkey','commit.gpgsign'],['your key id','true']]},
 {l:3,c:'every new commit now carries a signature made with your private key',h:['commit','signature'],m:DOT,b:[['add login'],['signed']]},
 {l:4,c:'log --show-signature checks the signature and reports a good one',h:['commit','check'],m:DOT,b:[['add login'],['Good signature']]},
 {l:5,c:'GitHub knows your public key, so it can show a Verified badge on your commits',h:['on GitHub','shows'],m:DOT,b:[['add login'],['Verified']]}],
 when:'When others must be sure a commit really came from you: open source projects, company repositories that require signed commits.',
 mist:'Thinking a signature hides your code or checks that it is correct. It only proves who made the commit.',
 q:['What does a Verified badge on a commit tell you?',['The tests passed','The commit was signed with a key linked to the author\u2019s account','The commit has no bugs'],1,'A signature proves who made the commit (the holder of the key). It says nothing about whether the code is good.']},
{id:'git-lfs',file:'big_files.sh',cmd:'git lfs',title:'Big Files with Git LFS',
 lines:['git lfs install','git lfs track "*.psd"','git add .gitattributes design.psd','git commit -m "Add design with LFS"','git push','git lfs ls-files'],
 steps:[
 {l:-1,c:'a normal Git history keeps every version of every file for ever. Big binary files make it slow and huge',h:['your repo','size'],e:['','small'],m:DOT,b:[['design.psd (300 MB)'],['huge']]},
 {l:0,c:'install sets up Git LFS once on your computer',h:['your computer','LFS'],m:DOT,b:[['hooks installed'],['ready']]},
 {l:1,c:'track writes a rule into .gitattributes: files matching *.psd go to LFS',h:['.gitattributes','rule'],m:DOT,b:[['*.psd filter=lfs'],['all .psd files']]},
 {l:2,c:'add stages the rule and the big file. Always commit .gitattributes with it',h:['staged','kind'],m:DOT,b:[['.gitattributes','design.psd'],['rule','big file']]},
 {l:3,c:'Git keeps only a tiny pointer text file in your history. The real file goes to LFS storage',h:['in Git history','in LFS storage'],m:DOT,b:[['design.psd = pointer (few lines)'],['design.psd (300 MB)']]},
 {l:4,c:'push sends the pointer to GitHub, and the big file to GitHub\u2019s LFS storage',h:['GitHub repo','GitHub LFS'],m:DOT,b:[['pointer'],['300 MB file']]},
 {l:5,c:'ls-files shows which committed files LFS is handling',h:['git lfs ls-files','means'],m:DOT,b:[['* design.psd'],['stored in LFS']]}],
 when:'When your project has large binary files such as designs, videos or datasets. GitHub refuses single files over 100 MB.',
 mist:'Running git lfs track after the big file was already committed. History still holds the full file, and it needs git lfs migrate to fix.',
 q:['What does Git keep in the repository for a file stored with LFS?',['The whole file, as usual','A small pointer file that says where the real one is','Nothing at all'],1,'The history holds a tiny pointer. The real file lives in LFS storage and is downloaded when you check it out.']},
];
