// The git commands of the mini engine. Each command takes (repo, argv) and returns
//   {out:[lines], err?:string, why?:string, info?:string}
// err = what real Git prints for a failure, why = a plain-English explanation, info = a friendly note on success.
import {short,addCommit,headHash,treeOf,headTree,setHead,logHead,ancestors,isAncestor,mergeBase,resolve,subject,isIgnored} from './repo.js';
import {mergeTrees,unified} from './text.js';
import {makeExtras,GOOD_SIG} from './extras.js';

const ok=(out=[],info)=>({out:[].concat(out),info});
const fail=(err,why)=>({out:[],err,why});
const sorted=o=>Object.keys(o).sort();
const union=(...os)=>[...new Set(os.flatMap(o=>Object.keys(o)))].sort();
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
export const SUBCOMMANDS=['init','status','add','rm','commit','log','diff','show','branch','switch','checkout','merge','rebase','stash','reset','revert','cherry-pick','restore','reflog','tag','remote','push','fetch','pull','config','bisect','lfs','verify-commit','clean'];

// ---- argument parsing: flags (with optional values), positional words, and paths after "--" ----
function parse(argv,vals=[]){
  const pos=[],paths=[],flags={};let rest=false;
  for(let i=0;i<argv.length;i++){
    const t=argv[i];
    if(rest){paths.push(t);continue}
    if(t==='--'){rest=true;flags['--']=true;continue}
    if(t.startsWith('--')){const eq=t.indexOf('=');if(eq>0)flags[t.slice(0,eq)]=t.slice(eq+1);else flags[t]=vals.includes(t)&&i+1<argv.length?argv[++i]:true}
    else if(/^-\d+$/.test(t))flags['-n']=t.slice(1);
    else if(/^-[A-Za-z]+$/.test(t)){const cs=t.slice(1).split('');cs.forEach((c,ci)=>{const k='-'+c;if(vals.includes(k)&&ci===cs.length-1&&i+1<argv.length)flags[k]=argv[++i];else flags[k]=true})}
    else pos.push(t);
  }
  return {pos,paths,flags};
}

// ---- helpers shared by several commands ----
const notRepo=()=>fail('fatal: not a git repository (or any of the parent directories): .git','There is no repository in this folder yet. Run `git init` to create one.');
const subj=(r,h)=>subject(r,h);
function hardSet(r,tree){for(const p of union(tree,r.index)){if(tree[p]===undefined)delete r.work[p];else r.work[p]=tree[p]}r.index={...tree}}
function applyTree(r,from,to){for(const p of union(from,to)){if(from[p]===to[p])continue;if(to[p]===undefined){delete r.work[p];delete r.index[p]}else{r.work[p]=to[p];r.index[p]=to[p]}}}
function dirtyPaths(r){const ht=headTree(r),s=new Set();for(const p of union(ht,r.index))if(ht[p]!==r.index[p])s.add(p);for(const p of Object.keys(r.index))if(r.work[p]!==r.index[p])s.add(p);return [...s].sort()}
function blockers(r,target){
  const ht=headTree(r),out=[];
  for(const p of union(ht,target)){
    if(ht[p]===target[p])continue;
    const local=r.index[p]!==ht[p]||(p in r.index&&r.work[p]!==r.index[p]);
    const clash=!(p in r.index)&&r.work[p]!==undefined&&target[p]!==undefined;
    if(local||clash)out.push(p);
  }
  return out;
}
function makeCommit(r,msg,parents,tree,logMsg){const h=addCommit(r,parents,msg,tree);setHead(r,h);logHead(r,logMsg||('commit: '+msg.split('\n')[0]));return h}
function changedCount(a,b){return union(a,b).filter(p=>a[p]!==b[p]).length}
function statusData(r){
  const ht=headTree(r),idx=r.index,w=r.work,unm=new Set((r.pending&&r.pending.conflicts)||[]),staged=[],unstaged=[],untracked=[];
  for(const p of union(ht,idx)){if(unm.has(p))continue;const a=ht[p],b=idx[p];if(a===undefined)staged.push(['A',p]);else if(b===undefined)staged.push(['D',p]);else if(a!==b)staged.push(['M',p])}
  for(const p of sorted(idx)){if(unm.has(p))continue;if(w[p]===undefined)unstaged.push(['D',p]);else if(w[p]!==idx[p])unstaged.push(['M',p])}
  for(const p of sorted(w))if(idx[p]===undefined&&!isIgnored(r,p))untracked.push(p);
  return {staged,unstaged,untracked,unmerged:[...unm]};
}
// Counts for the sandbox status line.
export const summarize=r=>{const s=statusData(r);return {staged:s.staged.length,unstaged:s.unstaged.length,untracked:s.untracked.length,unmerged:s.unmerged.length}};
function decorations(r){
  const d={},add=(h,t)=>{if(h)(d[h]=d[h]||[]).push(t)};
  const hh=headHash(r);if(r.head.branch)add(hh,'HEAD -> '+r.head.branch);else add(hh,'HEAD');
  for(const b of sorted(r.heads))if(!(r.head.branch===b))add(r.heads[b],b);
  for(const t of sorted(r.tags))add(r.tags[t],'tag: '+t);
  for(const n of sorted(r.remoteRefs))add(r.remoteRefs[n],n);
  return Object.fromEntries(Object.entries(d).map(([h,v])=>[h,v.join(', ')]));
}
function startPending(r,kind,msg,parents,oursTree,mt,extra={}){
  const snap={work:{...r.work},index:{...r.index}};
  for(const p of union(mt.tree,oursTree,r.index)){if(mt.tree[p]===undefined)delete r.work[p];else r.work[p]=mt.tree[p]}
  const idx={...mt.tree};for(const p of mt.conflicts){if(oursTree[p]===undefined)delete idx[p];else idx[p]=oursTree[p]}
  r.index=idx;r.pending={kind,msg,parents,conflicts:[...mt.conflicts],snap,...extra};
}
const conflictLines=(mt)=>mt.conflicts.map(p=>'CONFLICT (content): Merge conflict in '+p);
const WHY_CONFLICT='Both sides changed the same lines. Open each conflicted file, keep the lines you want and delete the <<<<<<<, ======= and >>>>>>> marker lines, then run `git add <file>` and finish with ';

// ---- init, status, add, commit ----
function init(r){
  if(r.inited)return ok(['Reinitialized existing Git repository in /project/.git/']);
  r.inited=true;return ok(['Initialized empty Git repository in /project/.git/'],'A repository is a folder Git keeps track of. Your first branch is called main.');
}
function status(r,argv){
  const {flags}=parse(argv),s=statusData(r),L=[],label={A:'new file:   ',M:'modified:   ',D:'deleted:    '};
  if(flags['-s']||flags['--short']){
    for(const [c,p] of s.staged)L.push(c+'  '+p);for(const [c,p] of s.unstaged)L.push(' '+c+' '+p);for(const p of s.unmerged)L.push('UU '+p);for(const p of s.untracked)L.push('?? '+p);return ok(L);
  }
  const hh=headHash(r);
  L.push(r.head.branch?'On branch '+r.head.branch:'HEAD detached at '+short(hh));
  const up=r.head.branch&&r.upstream[r.head.branch];
  if(up&&r.remoteRefs[up]&&hh){
    const a=[...ancestors(r,hh)].filter(x=>!ancestors(r,r.remoteRefs[up]).has(x)).length,b=[...ancestors(r,r.remoteRefs[up])].filter(x=>!ancestors(r,hh).has(x)).length;
    if(!a&&!b)L.push("Your branch is up to date with '"+up+"'.");
    else if(a&&!b)L.push("Your branch is ahead of '"+up+"' by "+plural(a,'commit')+'.');
    else if(!a&&b)L.push("Your branch is behind '"+up+"' by "+plural(b,'commit')+'.');
    else L.push('Your branch and \''+up+'\' have diverged.');
  }
  if(r.pending&&r.pending.kind==='rebase')L.push('rebase in progress; onto '+short(r.pending.onto),"You are currently rebasing branch '"+r.pending.branch+"'.");
  else if(r.pending)L.push('You are in the middle of a '+r.pending.kind+'.');
  if(!hh)L.push('','No commits yet');
  if(s.unmerged.length)L.push('','Unmerged paths:','  (fix conflicts and run "git add <file>")',...s.unmerged.map(p=>'\tboth modified:   '+p));
  if(s.staged.length)L.push('','Changes to be committed:','  (use "git restore --staged <file>..." to unstage)',...s.staged.map(([c,p])=>'\t'+label[c]+p));
  if(s.unstaged.length)L.push('','Changes not staged for commit:','  (use "git add <file>..." to update what will be committed)','  (use "git restore <file>..." to discard changes in working directory)',...s.unstaged.map(([c,p])=>'\t'+label[c]+p));
  if(s.untracked.length)L.push('','Untracked files:','  (use "git add <file>..." to include in what will be committed)',...s.untracked.map(p=>'\t'+p));
  if(!s.staged.length&&!s.unstaged.length&&!s.unmerged.length)L.push('',s.untracked.length?'nothing added to commit but untracked files present (use "git add" to track)':(hh?'nothing to commit, working tree clean':'nothing to commit (create/copy files and use "git add" to track)'));
  return ok(L);
}
function add(r,argv){
  const {pos,paths,flags}=parse(argv),targets=[...pos,...paths];
  if(flags['-A']||flags['--all']||targets.includes('.')||(flags['-u']&&!targets.length)){
    for(const p of union(r.work,r.index)){if(flags['-u']&&r.index[p]===undefined)continue;if(r.index[p]===undefined&&isIgnored(r,p)&&!flags['-f'])continue;if(r.work[p]===undefined)delete r.index[p];else r.index[p]=r.work[p]}
    if(r.pending&&r.pending.conflicts)r.pending.conflicts=[];
    return ok([]);
  }
  if(!targets.length)return fail('Nothing specified, nothing added.','Tell Git what to stage, for example `git add notes.txt`, or `git add .` for everything.');
  for(const p of targets){
    if(r.index[p]===undefined&&r.work[p]!==undefined&&isIgnored(r,p)&&!flags['-f'])return fail('The following paths are ignored by one of your .gitignore files:\n'+p+'\nhint: Use -f if you really want to add it.','Git skips files listed in .gitignore on purpose. If you do want this one tracked, use `git add -f '+p+'`.');
    if(r.work[p]!==undefined)r.index[p]=r.work[p];
    else if(r.index[p]!==undefined)delete r.index[p];
    else return fail("fatal: pathspec '"+p+"' did not match any files",'No file with that name exists. Check the spelling with `ls`.');
    if(r.pending&&r.pending.conflicts)r.pending.conflicts=r.pending.conflicts.filter(x=>x!==p);
  }
  return ok([]);
}
// git rm: stop tracking files (and delete them from the folder unless --cached).
function gitRm(r,argv){
  const {pos,paths,flags}=parse(argv),files=[...pos,...paths];
  if(!files.length)return fail('fatal: No pathspec was given. Which files should I remove?','Say which file, for example `git rm --cached .env` to stop tracking it but keep it on disk.');
  for(const p of files)if(r.index[p]===undefined)return fail("fatal: pathspec '"+p+"' did not match any files",'Git is not tracking that file, so there is nothing to remove. Check `git status`.');
  for(const p of files){delete r.index[p];if(!flags['--cached'])delete r.work[p]}
  return ok(files.map(p=>"rm '"+p+"'"),flags['--cached']?'The file is no longer tracked but is still in your folder. Commit to record the change, and add it to .gitignore so it does not come back.':'The file is deleted from your folder and from the next commit.');
}
function commit(r,argv){
  const {flags}=parse(argv,['-m','--message','--gpg-sign']),msg=flags['-m']||flags['--message'];
  const sp=X.signingProblem(r,flags);if(sp)return sp;
  if(r.pending&&r.pending.kind==='rebase')return fail('error: You are in the middle of a rebase.','Finish it with `git rebase --continue` (or cancel with `git rebase --abort`).');
  if(flags['-a'])for(const p of Object.keys(r.index)){if(r.work[p]===undefined)delete r.index[p];else r.index[p]=r.work[p]}
  if(r.pending){
    if(r.pending.conflicts.length)return fail('error: Committing is not possible because you have unmerged files.',WHY_CONFLICT+'`git commit`.');
    const pd=r.pending,m=msg&&msg!==true?msg:pd.msg,h=makeCommit(r,m,pd.parents,{...r.index},pd.kind==='merge'?'commit (merge): '+m.split('\n')[0]:'commit: '+m.split('\n')[0]);
    r.pending=null;return ok(['['+(r.head.branch||'detached HEAD')+' '+short(h)+'] '+m.split('\n')[0]],'The '+pd.kind+' is finished.');
  }
  const hh=headHash(r),ht=headTree(r);
  if(flags['--amend']){
    if(!hh)return fail('fatal: You have nothing to amend.','Make a first commit before amending.');
    const old=r.commits[hh],m=msg&&msg!==true?msg:old.msg,nh=addCommit(r,old.parents,m,{...r.index});setHead(r,nh);logHead(r,'commit (amend): '+m.split('\n')[0]);
    const sn=X.signNote(r,nh,flags);
    return ok(['['+(r.head.branch||'detached HEAD')+' '+short(nh)+'] '+m.split('\n')[0]],(sn?sn+' ':'')+'--amend replaced your last commit with a new one. Only do this before you push it.');
  }
  const n=changedCount(ht,r.index);
  if(!n&&!flags['--allow-empty']){
    const s=statusData(r);
    return fail(s.untracked.length&&!s.unstaged.length?'nothing added to commit but untracked files present (use "git add" to track)':'nothing to commit, working tree clean',s.unstaged.length?'You changed files but did not stage them. Run `git add <file>` first (or use `git commit -am "message"` for files Git already tracks).':'There is nothing staged. Run `git add <file>` to choose what goes into the commit.');
  }
  if(!msg||msg===true)return fail('Aborting commit due to empty commit message.','This sandbox has no text editor, so give the message on the command line: git commit -m "your message".');
  const h=makeCommit(r,msg,hh?[hh]:[],{...r.index}),sn=X.signNote(r,h,flags);
  return ok(['['+(r.head.branch||'detached HEAD')+(hh?' ':' (root-commit) ')+short(h)+'] '+msg,' '+plural(n,'file')+' changed'],sn);
}

// ---- log, diff, show, reflog ----
function log(r,argv){
  const {pos,flags}=parse(argv,['-n','--max-count']);let starts;
  if(flags['--all'])starts=[...Object.values(r.heads),...Object.values(r.tags),...Object.values(r.remoteRefs),headHash(r)].filter(Boolean);
  else{
    const t=pos[0]?resolve(r,pos[0]):headHash(r);
    if(pos[0]&&!t)return fail("fatal: ambiguous argument '"+pos[0]+"': unknown revision or path not in the working tree.",'That branch, tag or commit does not exist. Check `git branch` or `git log --oneline`.');
    if(!t)return fail("fatal: your current branch '"+r.head.branch+"' does not have any commits yet",'Make your first commit with `git add .` then `git commit -m "message"`.');
    starts=[t];
  }
  const set=new Set();starts.forEach(s=>ancestors(r,s,set));
  let list=[...set].sort((a,b)=>r.commits[b].n-r.commits[a].n);const n=+(flags['-n']||flags['--max-count']||0);if(n)list=list.slice(0,n);
  const dec=decorations(r),L=[];
  for(const h of list){
    const d=dec[h]?' ('+dec[h]+')':'',g=flags['--graph']?'* ':'';
    if(flags['--oneline'])L.push(g+short(h)+d+' '+subj(r,h));
    else L.push('commit '+h+d,...(flags['--show-signature']&&r.commits[h].signed?['gpg: Signature made for commit '+short(h),'gpg: '+GOOD_SIG]:[]),'Author: You <you@example.com>','Date:   commit #'+r.commits[h].n,'','    '+r.commits[h].msg.split('\n').join('\n    '),'');
  }
  return ok(L);
}
function diffCmd(r,argv){
  const {pos,flags}=parse(argv),staged=flags['--staged']||flags['--cached'],L=[];
  const a=staged?headTree(r):r.index,b=staged?r.index:null;
  for(const p of union(a,b||r.work)){
    if(!staged&&r.index[p]===undefined)continue;
    L.push(...unified(p,a[p],staged?b[p]:r.work[p]));
  }
  return ok(L);
}
function show(r,argv){
  const h=resolve(r,argv[0]||'HEAD');if(!h)return fail("fatal: bad revision '"+(argv[0]||'HEAD')+"'",'That commit does not exist. Find one with `git log --oneline`.');
  const c=r.commits[h],pt=treeOf(r,c.parents[0]),L=['commit '+h,'Author: You <you@example.com>','','    '+c.msg,''];
  for(const p of union(pt,c.tree))L.push(...unified(p,pt[p],c.tree[p]));
  return ok(L);
}
function reflog(r){
  if(!r.reflog.length)return fail("fatal: your current branch does not have any commits yet",'The reflog fills up as you commit, switch and reset.');
  return ok(r.reflog.map((e,i)=>short(e.hash)+' HEAD@{'+i+'}: '+e.msg),'The reflog is Git\'s diary of where HEAD has been. It can rescue commits that look lost.');
}

// ---- branch, switch, checkout ----
function branch(r,argv){
  const {pos,flags}=parse(argv);
  if(flags['-d']||flags['-D']||flags['--delete']){
    const force=!!flags['-D'];
    for(const n of pos){
      if(!r.heads[n])return fail("error: branch '"+n+"' not found",'Check the name with `git branch`.');
      if(r.head.branch===n)return fail("error: Cannot delete branch '"+n+"' checked out",'You are standing on that branch. Switch to another one first.');
      if(!force&&!isAncestor(r,r.heads[n],headHash(r)))return fail("error: the branch '"+n+"' is not fully merged",'It has commits that are not in your current branch, so deleting it would lose them. Merge it first, or use -D if you really want to throw it away.');
      const h=r.heads[n];delete r.heads[n];delete r.upstream[n];return ok(['Deleted branch '+n+' (was '+short(h)+').'],'The commits still exist for a while: `git reflog` can find them.');
    }
    return fail('fatal: branch name required','Say which branch to delete, for example `git branch -d feature`.');
  }
  if(flags['-m']||flags['-M']){
    const [a,b]=pos.length===2?pos:[r.head.branch,pos[0]];
    if(!a||!b)return fail('fatal: branch name required','Use git branch -m <new-name>.');
    if(!r.heads[a])return fail("error: refname "+a+" not found",'Check the name with `git branch`.');
    if(r.heads[b])return fail("fatal: a branch named '"+b+"' already exists",'Pick a name that is not used yet.');
    r.heads[b]=r.heads[a];delete r.heads[a];if(r.head.branch===a)r.head={branch:b};return ok([]);
  }
  if(pos.length){
    const [n,start]=pos;
    if(r.heads[n])return fail("fatal: a branch named '"+n+"' already exists",'Pick a different name, or switch to the existing branch with `git switch '+n+'`.');
    const h=start?resolve(r,start):headHash(r);
    if(!h)return fail("fatal: not a valid object name: '"+(start||r.head.branch)+"'",'A branch points at a commit, so make a first commit before creating branches.');
    r.heads[n]=h;return ok([]);
  }
  const L=[];
  if(!r.head.branch&&headHash(r))L.push('* (HEAD detached at '+short(headHash(r))+')');
  for(const n of sorted(r.heads))L.push((r.head.branch===n?'* ':'  ')+n);
  if(flags['-a']||flags['-r'])for(const n of sorted(r.remoteRefs))L.push('  remotes/'+n);
  return ok(L);
}
function restoreFiles(r,paths,{staged=false,worktree=true,source=null}){
  const files=paths.includes('.')?union(r.work,r.index,headTree(r)):paths,src=source?treeOf(r,source):null;
  for(const p of files){
    const known=r.work[p]!==undefined||r.index[p]!==undefined||headTree(r)[p]!==undefined||(src&&src[p]!==undefined);
    if(!known)return fail("error: pathspec '"+p+"' did not match any file(s) known to git",'Check the file name with `ls` or `git status`.');
  }
  for(const p of files){
    if(staged){const v=(src||headTree(r))[p];if(v===undefined)delete r.index[p];else r.index[p]=v}
    if(worktree){const v=src?src[p]:r.index[p];if(v===undefined)delete r.work[p];else r.work[p]=v;if(src&&!staged){/* working tree only */}}
  }
  return ok([]);
}
function switchCmd(r,argv,co){
  const {pos,paths,flags}=parse(argv,['-c','-b','-B','-C']),name=flags['-c']||flags['-b']||flags['-B']||flags['-C'];
  if(co&&(flags['--']||pos[0]==='.'))return restoreFiles(r,pos[0]==='.'?['.']:paths,{});
  if(r.pending&&r.pending.conflicts&&r.pending.conflicts.length)return fail('error: you need to resolve your current index first','Finish or abort the '+r.pending.kind+' before switching branches.');
  const from=r.head.branch||short(headHash(r)||'');
  if(name&&name!==true){
    if(r.heads[name])return fail("fatal: a branch named '"+name+"' already exists",'Use `git switch '+name+'` to go to it, or pick another name.');
    const start=pos[0]?resolve(r,pos[0]):headHash(r);
    if(pos[0]&&!start)return fail("fatal: invalid reference: "+pos[0],'That branch, tag or commit does not exist.');
    if(start){const bl=blockers(r,treeOf(r,start));if(bl.length)return fail('error: Your local changes to the following files would be overwritten by checkout:\n\t'+bl.join('\n\t'),'Commit or stash your changes first.');applyTree(r,headTree(r),treeOf(r,start));r.heads[name]=start}
    r.head={branch:name};if(start)logHead(r,'checkout: moving from '+from+' to '+name);
    return ok(["Switched to a new branch '"+name+"'"],'A branch is just a movable label on a commit. Your new commits will go on '+name+', not on '+from+'.');
  }
  const target=pos[0];if(!target)return fail('fatal: missing branch or commit argument','Say where to go, for example `git switch main`.');
  let h=r.heads[target],detach=false;
  if(!h||flags['--detach']){
    const x=resolve(r,target);
    if(!x)return fail(co?"error: pathspec '"+target+"' did not match any file(s) known to git":"fatal: invalid reference: "+target,'No branch, tag or commit with that name. See your branches with `git branch`.');
    if(!co&&!flags['--detach'])return fail('fatal: a branch is expected, got commit \''+target+"'",'`git switch` only goes to branches. Add --detach to look at an old commit, or create a branch with -c.');
    h=x;detach=true;
  }
  if(!detach&&r.head.branch===target)return ok(["Already on '"+target+"'"]);
  const bl=blockers(r,treeOf(r,h));
  if(bl.length)return fail('error: Your local changes to the following files would be overwritten by checkout:\n\t'+bl.join('\n\t')+'\nPlease commit your changes or stash them before you switch branches.','Switching would overwrite changes you have not saved. Commit them (`git commit`) or park them (`git stash`) first.');
  applyTree(r,headTree(r),treeOf(r,h));
  r.head=detach?{detached:h}:{branch:target};logHead(r,'checkout: moving from '+from+' to '+target);
  return detach?ok(["Note: switching to '"+target+"'.",'','You are in \'detached HEAD\' state: commits you make here belong to no branch.','HEAD is now at '+short(h)+' '+subj(r,h)],'Detached HEAD means you are looking at an old commit. To keep new work, make a branch with `git switch -c <name>`.'):ok(["Switched to branch '"+target+"'"]);
}

// ---- merge ----
function mergeCmd(r,argv,label){
  const {pos,flags}=parse(argv,['-m']);
  if(flags['--abort']){
    if(!r.pending||r.pending.kind!=='merge')return fail('fatal: There is no merge to abort (MERGE_HEAD missing).','No merge is in progress, so there is nothing to cancel.');
    r.work=r.pending.snap.work;r.index=r.pending.snap.index;r.pending=null;return ok([],'The merge was cancelled and your files are back as they were before it.');
  }
  if(r.pending)return fail('error: You have not concluded your '+r.pending.kind+'.','Finish it (fix conflicts, `git add`, `git commit`) or cancel it with `--abort`.');
  if(!pos.length)return fail('fatal: No commit specified and merge.defaultToUpstream not set.','Say what to merge, for example `git merge feature`.');
  const name=pos[0],target=resolve(r,name),hh=headHash(r);
  if(!target)return fail('merge: '+name+' - not something we can merge','No branch or commit with that name. Check `git branch`.');
  if(!hh)return fail('fatal: You do not have a valid HEAD to merge into.','Make a commit first.');
  if(dirtyPaths(r).length)return fail('error: Your local changes would be overwritten by merge.','Commit or stash your changes first, then merge.');
  if(isAncestor(r,target,hh))return ok(['Already up to date.']);
  r.origHead=hh;   // ORIG_HEAD: where this branch was before the merge, so `git reset --hard ORIG_HEAD` undoes it
  const msg=(flags['-m']&&flags['-m']!==true)?flags['-m']:(r.remoteRefs[name]?"Merge remote-tracking branch '"+name+"'":"Merge branch '"+name+"'");
  if(isAncestor(r,hh,target)&&!flags['--no-ff']){
    const from=treeOf(r,hh),to=treeOf(r,target);applyTree(r,from,to);setHead(r,target);logHead(r,'merge '+name+': Fast-forward');
    return ok(['Updating '+short(hh)+'..'+short(target),'Fast-forward',' '+plural(changedCount(from,to),'file')+' changed'],'Fast-forward: your branch had nothing new, so Git just moved the label forward. No merge commit was needed.');
  }
  const base=mergeBase(r,hh,target),mt=mergeTrees(treeOf(r,base),headTree(r),treeOf(r,target),['HEAD',name]);
  if(mt.conflicts.length){
    startPending(r,'merge',msg,[hh,target],headTree(r),mt);
    return {out:[...conflictLines(mt),'Automatic merge failed; fix conflicts and then commit the result.'],info:WHY_CONFLICT+'`git commit`.',conflict:true};
  }
  for(const p of union(mt.tree,headTree(r))){if(mt.tree[p]===undefined){delete r.work[p];delete r.index[p]}else{r.work[p]=mt.tree[p];r.index[p]=mt.tree[p]}}
  const h=makeCommit(r,msg,[hh,target],mt.tree,'merge '+name+': Merge made by the \'ort\' strategy.');
  return ok(["Merge made by the 'ort' strategy."],'Both branches had new work, so Git joined them with a merge commit ('+short(h)+') that has two parents.');
}

// ---- cherry-pick and revert ----
function pickLike(r,kind,argv){
  const {pos,flags}=parse(argv,['-m']);
  if(flags['--abort']){
    if(!r.pending||r.pending.kind!==kind)return fail('error: no '+kind+' in progress','There is nothing to abort.');
    r.work=r.pending.snap.work;r.index=r.pending.snap.index;r.pending=null;return ok([],'The '+kind+' was cancelled.');
  }
  if(flags['--continue'])return commit(r,[]);
  if(r.pending)return fail('error: '+kind+' failed: you have an unfinished '+r.pending.kind+'.','Finish or abort it first.');
  if(!pos.length)return fail('error: no commit specified','Say which commit, for example `git '+kind+' abc1234`. Find hashes with `git log --oneline`.');
  if(dirtyPaths(r).length)return fail('error: your local changes would be overwritten by '+kind+'.','Commit or stash your changes first.');
  const L=[];
  for(const spec of pos){
    const h=resolve(r,spec),hh=headHash(r);
    if(!h)return fail("fatal: bad revision '"+spec+"'",'That commit does not exist. Find one with `git log --oneline --all`.');
    const c=r.commits[h];
    if(c.parents.length>1)return fail('error: commit '+h+' is a merge but no -m option was given.','Merge commits have two parents, so Git needs to know which side to follow. This sandbox does not support that; pick a normal commit.');
    const pt=treeOf(r,c.parents[0]);
    const mt=kind==='cherry-pick'?mergeTrees(pt,headTree(r),c.tree,['HEAD',short(h)]):mergeTrees(c.tree,headTree(r),pt,['HEAD','parent of '+short(h)]);
    const msg=kind==='cherry-pick'?c.msg:'Revert "'+c.msg.split('\n')[0]+'"\n\nThis reverts commit '+h+'.';
    if(mt.conflicts.length){
      startPending(r,kind,msg,[hh],headTree(r),mt);
      return {out:[...L,...conflictLines(mt),'error: could not '+(kind==='revert'?'revert ':'apply ')+short(h)+'... '+subj(r,h)],info:WHY_CONFLICT+'`git commit`.',conflict:true};
    }
    if(changedCount(headTree(r),mt.tree)===0)return fail('The previous '+kind+' is now empty.','Those changes are already in your branch, so there is nothing to '+(kind==='revert'?'undo':'copy')+'.');
    applyTree(r,headTree(r),mt.tree);
    const nh=makeCommit(r,msg,[hh],mt.tree,kind+': '+msg.split('\n')[0]);
    L.push('['+(r.head.branch||'detached HEAD')+' '+short(nh)+'] '+msg.split('\n')[0]);
  }
  return ok(L,kind==='cherry-pick'?'Cherry-pick copies a commit onto your current branch as a new commit with a new hash.':'Revert adds a new commit that undoes the old one, so history is never rewritten. Safe for shared branches.');
}

// ---- stash ----
function stash(r,argv){
  const {pos,flags}=parse(argv),sub=pos[0]&&!/^\d+$/.test(pos[0])?pos[0]:'push',idx=+(pos.find(x=>/^stash@\{\d+\}$/.test(x))?.match(/\d+/)||pos.find(x=>/^\d+$/.test(x))||0);
  if(sub==='list')return ok(r.stash.map((s,i)=>'stash@{'+i+'}: '+s.msg));
  if(sub==='clear'){r.stash=[];return ok([])}
  if(sub==='drop'||sub==='pop'||sub==='apply'){
    const s=r.stash[idx];if(!s)return fail('error: stash@{'+idx+'} is not a valid reference','There is nothing stashed. `git stash list` shows what is parked.');
    if(sub==='drop'){r.stash.splice(idx,1);return ok(['Dropped stash@{'+idx+'}'])}
    const cur={};for(const p of Object.keys(r.index))if(r.work[p]!==undefined)cur[p]=r.work[p];
    const mt=mergeTrees(treeOf(r,s.base),cur,s.work,['Updated upstream','Stashed changes']);
    for(const p of union(mt.tree,cur)){if(mt.tree[p]===undefined)delete r.work[p];else r.work[p]=mt.tree[p]}
    if(mt.conflicts.length)return {out:[...conflictLines(mt),'The stash entry is kept in case you need it again.'],info:'The stash clashes with changes you already have. Fix the markers in the files; the stash stays until you drop it.',conflict:true};
    if(sub==='pop')r.stash.splice(idx,1);
    return ok(['Applied stash@{'+idx+'}'+(sub==='pop'?' and dropped it':'')],'Your parked changes are back in your working folder.');
  }
  if(!headHash(r))return fail('You do not have the initial commit yet','A stash is saved on top of a commit. Make your first commit with `git add .` then `git commit -m "message"`, and stash after that.');
  const wt={};for(const p of Object.keys(r.index))if(r.work[p]!==undefined)wt[p]=r.work[p];
  const untracked=flags['-u']||flags['--include-untracked']?Object.fromEntries(Object.entries(r.work).filter(([p])=>r.index[p]===undefined&&!isIgnored(r,p))):{};
  if(!dirtyPaths(r).length&&!Object.keys(untracked).length)return fail('No local changes to save','Nothing to stash: your tracked files match the last commit. (New untracked files need `git stash -u`.)');
  const hh=headTree(r),base=headHash(r),msg='WIP on '+(r.head.branch||'(no branch)')+': '+short(base)+' '+subj(r,base);
  r.stash.unshift({msg,base,work:{...wt,...untracked},index:{...r.index}});
  hardSet(r,hh);for(const p of Object.keys(untracked))delete r.work[p];
  return ok(['Saved working directory and index state '+msg],'Your changes are parked on the stash and your folder matches the last commit again. Bring them back with `git stash pop`.');
}

// ---- reset, restore ----
function reset(r,argv){
  const {pos,paths,flags}=parse(argv),mode=flags['--hard']?'hard':flags['--soft']?'soft':'mixed',hh=headHash(r);
  const first=pos[0];
  if(paths.length||(first&&!resolve(r,first)&&(r.index[first]!==undefined||r.work[first]!==undefined||headTree(r)[first]!==undefined))){
    const files=paths.length?paths:pos.filter(x=>x!=='HEAD');const ht=headTree(r);
    for(const p of files){if(ht[p]===undefined)delete r.index[p];else r.index[p]=ht[p]}
    return ok(['Unstaged changes after reset:',...files.map(p=>'M\t'+p)],'The files are unstaged but your edits are still in the folder.');
  }
  const t=first?resolve(r,first):hh;
  if(!t)return fail("fatal: ambiguous argument '"+first+"': unknown revision or path not in the working tree.",'That commit or branch does not exist.');
  if(!hh)return fail("fatal: Failed to resolve 'HEAD' as a valid ref.",'There are no commits to reset yet.');
  r.origHead=hh;setHead(r,t);logHead(r,'reset: moving to '+(first||'HEAD'));
  if(mode==='hard'){r.pending=null;hardSet(r,treeOf(r,t));return ok(['HEAD is now at '+short(t)+' '+subj(r,t)],'--hard moved the branch AND threw away uncommitted edits. The commits you left behind are not gone yet: `git reflog` can still find them.')}
  if(mode==='mixed')r.index={...treeOf(r,t)};
  return ok([],mode==='soft'?'--soft moved the branch back but kept your changes staged, ready to commit again.':'--mixed moved the branch back and unstaged the changes; your files are untouched.');
}
function restore(r,argv){
  const {pos,paths,flags}=parse(argv,['-s','--source']),files=[...pos,...paths],src=flags['--source']||flags['-s'];
  if(!files.length)return fail('fatal: you must specify path(s) to restore','Say which file, for example `git restore notes.txt` (or `.` for everything).');
  let source=null;if(src&&src!==true){source=resolve(r,src);if(!source)return fail("fatal: could not resolve "+src,'That commit does not exist.')}
  const staged=!!(flags['--staged']||flags['-S']),worktree=flags['--worktree']||flags['-W']||!staged;
  return restoreFiles(r,files,{staged,worktree:!!worktree,source});
}

// ---- tag ----
function tag(r,argv){
  const {pos,flags}=parse(argv,['-m']);
  if(flags['-d']){if(!r.tags[pos[0]])return fail("error: tag '"+pos[0]+"' not found.",'Check the name with `git tag`.');delete r.tags[pos[0]];return ok(['Deleted tag '+pos[0]])}
  if(!pos.length)return ok(sorted(r.tags));
  const h=pos[1]?resolve(r,pos[1]):headHash(r);
  if(!h)return fail('fatal: Failed to resolve HEAD as a valid ref.','Make a commit before tagging.');
  if(r.tags[pos[0]])return fail("fatal: tag '"+pos[0]+"' already exists",'Tags do not move. Delete it with `git tag -d '+pos[0]+'` or pick a new name.');
  r.tags[pos[0]]=h;return ok([],'A tag is a permanent name for a commit, such as a release.');
}

// ---- rebase ----
function rebaseLoop(r,st){
  while(st.todo.length){
    const c=r.commits[st.todo[0]],mt=mergeTrees(treeOf(r,c.parents[0]),treeOf(r,st.cur),c.tree,['HEAD',short(c.hash)+' '+subject(r,c.hash)]);
    if(mt.conflicts.length){
      startPending(r,'rebase',c.msg,[st.cur],treeOf(r,st.cur),mt,{cur:st.cur,todo:[...st.todo],branch:st.branch,onto:st.onto,origHead:st.origHead,applying:c.hash});
      return {out:[...conflictLines(mt),'error: could not apply '+short(c.hash)+'... '+subject(r,c.hash),'Resolve all conflicts manually, mark them as resolved with "git add", then run "git rebase --continue".'],info:'Git is replaying your commits one by one and stopped at one that clashes. '+WHY_CONFLICT+'`git rebase --continue`.',conflict:true};
    }
    st.cur=addCommit(r,[st.cur],c.msg,mt.tree);st.todo.shift();
  }
  r.pending=null;r.heads[st.branch]=st.cur;hardSet(r,treeOf(r,st.cur));
  logHead(r,'rebase (finish): refs/heads/'+st.branch+' onto '+short(st.onto));
  return ok(['Successfully rebased and updated refs/heads/'+st.branch+'.'],'Rebase copied your commits on top of '+short(st.onto)+', so history is one straight line. The copies have new hashes, so never rebase commits others already use.');
}
function rebase(r,argv){
  const {pos,flags}=parse(argv);
  if(flags['-i']||flags['--interactive'])return fail('hint: interactive rebase needs a text editor','This sandbox does not support `rebase -i`. Plain `git rebase <branch>` works.');
  if(flags['--abort']){
    if(!r.pending||r.pending.kind!=='rebase')return fail('fatal: No rebase in progress?','There is nothing to abort.');
    const st=r.pending;r.pending=null;hardSet(r,treeOf(r,st.origHead));return ok([],'The rebase was cancelled and your branch is as it was before.');
  }
  if(flags['--continue']){
    const st=r.pending;if(!st||st.kind!=='rebase')return fail('fatal: No rebase in progress?','There is nothing to continue.');
    if(st.conflicts.length)return fail('error: Committing is not possible because you have unmerged files.','Fix the files, run `git add <file>` for each, then `git rebase --continue`.');
    const nc=addCommit(r,[st.cur],st.msg,{...r.index});r.pending=null;
    return rebaseLoop(r,{cur:nc,todo:st.todo.slice(1),branch:st.branch,onto:st.onto,origHead:st.origHead});
  }
  if(r.pending)return fail('fatal: It seems that there is already a rebase or merge in progress.','Finish or abort it first.');
  if(!r.head.branch)return fail('fatal: Cannot rebase: You are not on a branch.','Switch to the branch you want to move first.');
  const up=resolve(r,pos[0]||'');if(!pos.length||!up)return fail(pos.length?"fatal: invalid upstream '"+pos[0]+"'":'fatal: Please specify which branch you want to rebase against.','Say what to rebase onto, for example `git rebase main`.');
  const hh=headHash(r);
  if(dirtyPaths(r).length)return fail('error: cannot rebase: You have unstaged changes.','Commit or stash your changes first.');
  if(isAncestor(r,up,hh))return ok(['Current branch '+r.head.branch+' is up to date.']);
  r.origHead=hh;
  if(isAncestor(r,hh,up)){setHead(r,up);hardSet(r,treeOf(r,up));logHead(r,'rebase (finish): fast-forward');return ok(['Successfully rebased and updated refs/heads/'+r.head.branch+'.'])}
  const upSet=ancestors(r,up),todo=[...ancestors(r,hh)].filter(x=>!upSet.has(x)&&r.commits[x].parents.length<2).sort((a,b)=>r.commits[a].n-r.commits[b].n);
  return rebaseLoop(r,{cur:up,todo,branch:r.head.branch,onto:up,origHead:hh});
}

// ---- simulated remote: remote, push, fetch, pull ----
function remote(r,argv){
  const {pos,flags}=parse(argv);
  if(pos[0]==='add'){
    if(!pos[1]||!pos[2])return fail('usage: git remote add <name> <url>','Give the remote a name (usually origin) and its address.');
    if(r.remotes[pos[1]])return fail('error: remote '+pos[1]+' already exists.','Use a different name or remove it with `git remote remove '+pos[1]+'`.');
    r.remotes[pos[1]]={url:pos[2],heads:{}};return ok([],'A remote is another copy of your repository, usually on GitHub. This one is simulated.');
  }
  if(pos[0]==='remove'||pos[0]==='rm'){delete r.remotes[pos[1]];return ok([])}
  if(flags['-v'])return ok(sorted(r.remotes).flatMap(n=>[n+'\t'+r.remotes[n].url+' (fetch)',n+'\t'+r.remotes[n].url+' (push)']));
  return ok(sorted(r.remotes));
}
function push(r,argv){
  const {pos,flags}=parse(argv),force=flags['-f']||flags['--force'],setUp=flags['-u']||flags['--set-upstream'],cur=r.head.branch;
  let rem=pos[0],br=pos[1];
  if(!rem&&flags['--tags'])rem=(cur&&r.upstream[cur]&&r.upstream[cur].split('/')[0])||'origin';
  if(!rem){
    if(!cur)return fail('fatal: You are not currently on a branch.','Switch to a branch before pushing.');
    if(!r.upstream[cur])return fail('fatal: The current branch '+cur+' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin '+cur,'Git does not know which remote branch '+cur+' belongs to. Run the command it suggests once; after that a plain `git push` works.');
    [rem,br]=[r.upstream[cur].split('/')[0],r.upstream[cur].split('/').slice(1).join('/')];
  }
  br=br||cur;
  if(!r.remotes[rem])return fail("fatal: '"+rem+"' does not appear to be a git repository",'There is no remote with that name. Add one with `git remote add origin <url>`.');
  const tagNames=flags['--tags']?Object.keys(r.tags):(br&&r.tags[br]&&!r.heads[br]?[br]:null);
  if(tagNames){
    const rm=r.remotes[rem];rm.tags=rm.tags||{};const L=['To '+rm.url];
    for(const t of tagNames)if(rm.tags[t]!==r.tags[t]){L.push(' * [new tag]         '+t+' -> '+t);rm.tags[t]=r.tags[t]}
    return ok(L.length>1?L:['Everything up-to-date'],'Tags are not pushed automatically. Pushing one makes the release name visible on GitHub.');
  }
  const lh=r.heads[br];
  if(!lh)return fail('error: src refspec '+br+' does not match any','There is no local branch with that name, or it has no commits yet. Check `git branch`: your branch may be called master, not main.');
  const rm=r.remotes[rem],rh=rm.heads[br];
  if(rh===lh)return ok(['Everything up-to-date']);
  if(rh&&!isAncestor(r,rh,lh)&&!force)return fail(' ! [rejected]        '+br+' -> '+br+' (fetch first)\nerror: failed to push some refs to \''+rm.url+"'",'The remote has commits you do not have yet. Run `git pull` first, then push again. Do not force-push a shared branch: it overwrites other people\'s work.');
  rm.heads[br]=lh;r.remoteRefs[rem+'/'+br]=lh;if(setUp)r.upstream[br]=rem+'/'+br;
  return ok(['To '+rm.url,'   '+(rh?short(rh)+'..'+short(lh):'* [new branch]')+'      '+br+' -> '+br,...(setUp?["branch '"+br+"' set up to track '"+rem+'/'+br+"'."]:[])],'Push uploads your commits so teammates can see them.');
}
function fetchAll(r,name){
  const L=[];for(const rem of name?[name]:sorted(r.remotes)){
    if(!r.remotes[rem])return fail("fatal: '"+rem+"' does not appear to be a git repository",'There is no remote with that name.');
    for(const b of sorted(r.remotes[rem].heads)){const ref=rem+'/'+b,h=r.remotes[rem].heads[b];if(r.remoteRefs[ref]!==h){L.push(' '+(r.remoteRefs[ref]?short(r.remoteRefs[ref])+'..'+short(h):'* [new branch]')+'      '+b+' -> '+ref);r.remoteRefs[ref]=h}}
  }
  return ok(L.length?['From '+r.remotes[name||sorted(r.remotes)[0]].url,...L]:[],'Fetch downloads new commits but does not change your branch.');
}
function fetch(r,argv){if(!Object.keys(r.remotes).length)return fail("fatal: no remote repository specified",'Add one first with `git remote add origin <url>`.');return fetchAll(r,argv[0])}
function pull(r,argv){
  const cur=r.head.branch;if(!cur)return fail('You are not currently on a branch.','Switch to a branch before pulling.');
  let ref=argv.length>=2?argv[0]+'/'+argv[1]:r.upstream[cur];
  if(!ref)return fail('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.','Git does not know which remote branch to pull. Try `git pull origin '+cur+'`, or set it once with `git push -u origin '+cur+'`.');
  const f=fetchAll(r,ref.split('/')[0]);if(f.err)return f;
  if(!r.remoteRefs[ref])return fail("fatal: couldn't find remote ref "+ref.split('/').slice(1).join('/'),'The remote has no branch with that name.');
  const m=mergeCmd(r,[ref]);return {...m,out:[...f.out,...m.out]};
}

function helpCmd(){return ok(['Supported git commands:','  '+SUBCOMMANDS.join(', ')],'Type a command, or press Tab to complete it.')}
const TABLE={init,status,add,rm:gitRm,commit,log,diff:diffCmd,show,branch,switch:(r,a)=>switchCmd(r,a,false),checkout:(r,a)=>switchCmd(r,a,true),merge:mergeCmd,rebase,stash,reset,revert:(r,a)=>pickLike(r,'revert',a),'cherry-pick':(r,a)=>pickLike(r,'cherry-pick',a),restore,reflog,tag,remote,push,fetch,pull,help:helpCmd,clean:(r,a)=>X.clean(r,a),config:(r,a)=>X.config(r,a),bisect:(r,a)=>X.bisect(r,a),lfs:(r,a)=>X.lfs(r,a),'verify-commit':(r,a)=>X.verifyCommit(r,a)};
const X=makeExtras({ok,fail,parse,blockers,applyTree,isIgnored});
const UNSUPPORTED=['blame','submodule','worktree','gc','prune','clone','mv','grep','archive','am','apply','format-patch','notes'];

// Run one git command: git(repo, ['commit','-m','msg']).
export function git(r,argv){
  const [cmd,...rest]=argv;
  if(!cmd||cmd==='--help'||cmd==='-h')return helpCmd();
  if(cmd==='--version')return ok(['git version 2.x (GitEase sandbox)']);
  const f=TABLE[cmd];
  if(!f){
    if(UNSUPPORTED.includes(cmd))return fail("git: '"+cmd+"' is a real Git command, but this sandbox does not support it.",'GitEase covers: '+SUBCOMMANDS.join(', ')+'.');
    return fail("git: '"+cmd+"' is not a git command. See 'git --help'.",'Check the spelling. Commands the sandbox knows: '+SUBCOMMANDS.join(', ')+'.');
  }
  if(cmd!=='init'&&cmd!=='help'&&!r.inited)return notRepo();
  return f(r,rest);
}
