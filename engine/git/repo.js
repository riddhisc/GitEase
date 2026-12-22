// Repository model for the mini Git engine: plain data plus small helpers. No DOM.
// A tree is a flat {path: content} snapshot; a commit stores a full tree, which is fine for a teaching sandbox.
export const createRepo=()=>({
  inited:false,          // has `git init` run?
  work:{},index:{},      // working folder and staging area, both {path: content}
  commits:{},            // hash -> {hash,parents,msg,tree,n}
  heads:{},tags:{},      // branch/tag name -> hash
  head:{branch:'main'},  // {branch} or {detached:hash}
  stash:[],reflog:[],    // reflog entries: {hash,msg}, newest first
  pending:null,          // a merge/cherry-pick/revert/rebase waiting for you to finish it
  remotes:{},remoteRefs:{},upstream:{},   // simulated remotes: name -> {url,heads}; "origin/main" -> hash; branch -> "origin/branch"
  config:{},bisect:null,lfs:false,   // git config settings; a bisect in progress; has `git lfs install` been run?
  n:0,origHead:null
});
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')};
export const short=h=>h.slice(0,7);

// Create a commit object (does not move any branch). Hashes are deterministic, so tests and presets are stable.
export function addCommit(r,parents,msg,tree){
  r.n++;const body=parents.join(',')+'|'+msg+'|'+JSON.stringify(Object.keys(tree).sort().map(k=>[k,tree[k]]))+'|'+r.n;
  let h=(fnv(body)+fnv(body+'#')).slice(0,7);while(r.commits[h])h=fnv(h+r.n).slice(0,7);
  r.commits[h]={hash:h,parents,msg,tree:{...tree},n:r.n};return h;
}
export const headHash=r=>r.pending&&r.pending.kind==='rebase'?r.pending.cur:(r.head.branch?(r.heads[r.head.branch]||null):r.head.detached);
export const treeOf=(r,h)=>h&&r.commits[h]?r.commits[h].tree:{};
export const headTree=r=>treeOf(r,headHash(r));
export function setHead(r,h){if(r.head.branch)r.heads[r.head.branch]=h;else r.head.detached=h}
export const logHead=(r,msg)=>r.reflog.unshift({hash:headHash(r),msg});
export function ancestors(r,h,set=new Set()){const st=[h];while(st.length){const x=st.pop();if(!x||set.has(x))continue;set.add(x);st.push(...r.commits[x].parents)}return set}
export const isAncestor=(r,a,b)=>ancestors(r,b).has(a);
export function mergeBase(r,a,b){const A=ancestors(r,a),B=ancestors(r,b);let best=null;for(const x of A)if(B.has(x)&&(!best||r.commits[x].n>r.commits[best].n))best=x;return best}
export const subject=(r,h)=>r.commits[h].msg.split('\n')[0];

// Turn a name into a commit hash: HEAD, HEAD~2, main, main^, v1.0, origin/main, HEAD@{1}, a hash prefix.
export function resolve(r,spec){
  const rl=/^HEAD@\{(\d+)\}$/.exec(spec);if(rl)return (r.reflog[+rl[1]]||{}).hash||null;
  const m=/^(.*?)((?:~\d+|\^\d*)*)$/.exec(spec);const base=m[1];let h=null;
  if(base==='HEAD'||base==='@')h=headHash(r);else if(base==='ORIG_HEAD')h=r.origHead;
  else if(r.heads[base])h=r.heads[base];else if(r.tags[base])h=r.tags[base];else if(r.remoteRefs[base])h=r.remoteRefs[base];
  else if(/^[0-9a-f]{3,}$/.test(base)){const c=Object.keys(r.commits).filter(x=>x.startsWith(base));if(c.length===1)h=c[0]}
  if(!h)return null;
  for(const s of m[2].match(/~\d+|\^\d*/g)||[]){
    if(s[0]==='~'){for(let i=+s.slice(1);i>0&&h;i--)h=r.commits[h].parents[0]||null}
    else{const k=s.length>1?+s.slice(1):1;if(k>0)h=r.commits[h].parents[k-1]||null}
    if(!h)return null;
  }
  return h;
}

// Simulate a teammate pushing a commit to a remote branch (used by presets; the local repo does not know yet until fetch).
export function teammatePush(r,remote,branch,file,content,msg){
  const rm=r.remotes[remote],parent=rm.heads[branch],tree={...treeOf(r,parent),[file]:content};
  rm.heads[branch]=addCommit(r,parent?[parent]:[],msg,tree);
}

// Is this untracked file hidden by .gitignore? Supports names, *.ext style wildcards, folder/ patterns, # comments and a leading /.
// (Files Git already tracks are never ignored; callers check that.)
export function isIgnored(r,p){
  const g=r.work['.gitignore'];if(g===undefined)return false;
  for(let l of g.split('\n')){
    l=l.trim();if(!l||l[0]==='#'||l[0]==='!')continue;
    const dir=l.endsWith('/'),anchored=l.startsWith('/'),pat=l.replace(/^\//,'').replace(/\/$/,'');
    const re=new RegExp('^'+(anchored?'':'(?:.*/)?')+pat.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]*').replace(/\?/g,'[^/]')+(dir?'/.*':'(?:/.*)?')+'$');
    if(re.test(p))return true;
  }
  return false;
}
