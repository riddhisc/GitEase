// Later additions to the mini engine: git config, simulated commit signing, git bisect and git lfs.
// commands.js hands in its shared helpers, so this file never imports it back (no circular import).
import {short,headHash,headTree,treeOf,ancestors,isAncestor,resolve,subject,logHead} from './repo.js';

const sortedKeys=o=>Object.keys(o).sort();

const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export const GOOD_SIG='Good signature from "You <you@example.com>" [ultimate]';

export function makeExtras({ok,fail,parse,blockers,applyTree,isIgnored}){
  // ---- git config <key> [value] | --list | --unset <key> ; --global and --local are accepted and treated alike ----
  function config(r,argv){
    const {pos,flags}=parse(argv.filter(a=>a!=='--global'&&a!=='--local'));
    if(flags['--list']||flags['-l'])return ok(Object.keys(r.config).sort().map(k=>k+'='+r.config[k]),'Settings are stored per repository here. In real Git, --global stores them for all your repositories.');
    if(flags['--unset']){const k=pos[0];if(!k||!own(r.config,k))return fail('','There is no such setting to remove.');delete r.config[k];return ok([]);}
    const k=pos[0];
    if(!k)return fail('usage: git config <key> [<value>]','Give a setting name, for example `git config user.name "Your Name"`, or `git config --list` to see them all.');
    if(!/^[a-z][a-z0-9-]*\.[a-z0-9.-]+$/i.test(k))return fail('error: key does not contain a section: '+k,'Setting names look like user.name or commit.gpgsign: a section, a dot, then the name.');
    if(pos.length>1){r.config[k.toLowerCase()]=pos.slice(1).join(' ');return ok([]);}
    return own(r.config,k.toLowerCase())?ok([r.config[k.toLowerCase()]]):fail('','That setting is not set. `git config --list` shows the ones that are.');
  }

  // ---- signing (simulated): the sandbox has no real GPG or SSH keys, so it only records that a commit was signed ----
  const wantsSigning=(r,flags)=>!flags['--no-gpg-sign']&&(flags['-S']||flags['--gpg-sign']||r.config['commit.gpgsign']==='true');
  const signingProblem=(r,flags)=>wantsSigning(r,flags)&&!r.config['user.signingkey']
    ?fail('error: gpg failed to sign the data\nfatal: failed to write commit object','Git wants to sign this commit but does not know which key to use. Set one with `git config user.signingkey <KEY-ID>` (the sandbox accepts any text), then commit again.'):null;
  const signNote=(r,h,flags)=>{if(wantsSigning(r,flags)){r.commits[h].signed=true;return 'Signed. (Simulated: real signing needs a GPG or SSH key, and GitHub shows a Verified badge once your public key is added.)'}};
  function verifyCommit(r,argv){
    const spec=argv.find(a=>!a.startsWith('-'))||'HEAD',h=resolve(r,spec);
    if(!h)return fail("fatal: bad revision '"+spec+"'",'That commit does not exist. See `git log --oneline`.');
    return r.commits[h].signed?ok(['gpg: Signature made for commit '+short(h),'gpg: '+GOOD_SIG],'A good signature means the commit really was made by the owner of the key.'):fail('error: '+short(h)+': no signature found','This commit was not signed. Sign new commits with `git commit -S` or `git config commit.gpgsign true`.');
  }

  // ---- git bisect: binary search for the first bad commit. You do the testing; `bisect run` is not available ----
  const heads=r=>r.head.branch?{branch:r.head.branch}:{detached:headHash(r)};
  function candidates(r){
    const B=r.bisect,bad=ancestors(r,B.bad),good=new Set();B.good.forEach(g=>ancestors(r,g,good));
    return [...bad].filter(h=>!good.has(h)).sort((a,b)=>r.commits[a].n-r.commits[b].n);   // oldest first, the bad commit last
  }
  function step(r){
    const B=r.bisect,c=candidates(r);
    if(c.length===1){B.found=c[0];const x=r.commits[c[0]];
      return ok([c[0]+' is the first bad commit','commit '+c[0],'','    '+x.msg.split('\n').join('\n    ')],'That is your culprit. Type `git bisect reset` to go back to where you started, then fix or revert it.');}
    const test=c.slice(0,-1),pick=test[Math.floor((test.length-1)/2)],bl=blockers(r,treeOf(r,pick));
    if(bl.length)return fail('error: Your local changes to the following files would be overwritten by checkout:\n\t'+bl.join('\n\t'),'Commit or stash your changes first, then continue the bisect.');
    applyTree(r,headTree(r),treeOf(r,pick));r.head={detached:pick};logHead(r,'checkout: moving to '+short(pick));
    const left=Math.floor((c.length-1)/2),steps=Math.ceil(Math.log2(c.length));
    return ok(['Bisecting: '+left+' revision'+(left===1?'':'s')+' left to test after this (roughly '+steps+' step'+(steps===1?'':'s')+')','['+pick+'] '+subject(r,pick)],'Git moved your folder to a commit in the middle. Test it (for example `cat price.txt`), then say `git bisect good` or `git bisect bad`.');
  }
  function bisect(r,argv){
    const sub=argv[0],rest=argv.slice(1);
    if(r.pending)return fail('error: finish the merge, rebase or cherry-pick first','Bisecting needs a calm repository. Finish or abort what is in progress.');
    if(!sub)return fail('usage: git bisect start | bad | good | reset','Start with `git bisect start`.');
    if(sub==='start'){
      if(!headHash(r))return fail('fatal: you do not have any commits yet','Make some commits first.');
      if(r.bisect)return fail('error: You already are bisecting.','Finish with `git bisect reset` before starting again.');
      r.bisect={orig:heads(r),bad:null,good:[],found:null,log:[]};
      return ok(['status: waiting for both good and bad commits'],'Now tell Git one commit that is bad (usually HEAD) and one older commit that was good.');
    }
    if(sub==='run')return fail('error: `git bisect run` needs to run a test script, which the sandbox cannot do.','Test each commit yourself, for example with `cat price.txt`, then answer `git bisect good` or `git bisect bad`.');
    if(sub==='reset'){
      if(!r.bisect)return fail('We are not bisecting.','Nothing to reset. `git bisect start` begins a bisect.');
      const o=r.bisect.orig,h=o.branch?r.heads[o.branch]:o.detached;r.bisect=null;
      if(!h)return ok(['Bisect finished.']);
      const bl=blockers(r,treeOf(r,h));if(bl.length){r.bisect=null;}   // never trap anyone in a bisect
      applyTree(r,headTree(r),treeOf(r,h));r.head=o.branch&&r.heads[o.branch]?{branch:o.branch}:{detached:h};logHead(r,'checkout: moving back to '+(o.branch||short(h)));
      return ok(['Previous HEAD position restored.',o.branch?"Switched back to branch '"+o.branch+"'":'HEAD is now at '+short(h)],'Your folder is back where it was before the hunt.');
    }
    if(sub==='log'){if(!r.bisect)return fail('We are not bisecting.','Nothing to show yet.');return ok(r.bisect.log.length?r.bisect.log:['(no answers yet)']);}
    if(sub!=='good'&&sub!=='bad')return fail("error: unknown bisect command '"+sub+"'",'The sandbox knows: start, good, bad, log and reset.');
    const B=r.bisect;
    if(!B)return fail('We are not bisecting.','Begin with `git bisect start`.');
    if(B.found)return fail('error: the bisect is finished: '+short(B.found)+' is the first bad commit.','Type `git bisect reset` to go back.');
    const spec=rest[0]||'HEAD',h=resolve(r,spec);
    if(!h)return fail("error: Bad rev input: "+spec,'That commit does not exist. See `git log --oneline`.');
    if(sub==='bad')B.bad=h;else B.good.push(h);
    B.log.push('git bisect '+sub+' '+h);
    if(B.bad&&B.good.length){
      for(const g of B.good)if(g===B.bad||!isAncestor(r,g,B.bad)){if(sub==='bad')B.bad=null;else B.good.pop();B.log.pop();return fail('error: the good commit must be an older ancestor of the bad commit','Pick a good commit that comes BEFORE the bad one in the history.');}
      return step(r);
    }
    return ok([B.bad?'status: waiting for a good commit':'status: waiting for a bad commit'],B.bad?'Now name an older commit that was good, for example `git bisect good HEAD~7`.':'Now name the bad commit, usually the one you are on: `git bisect bad`.');
  }

  // ---- git lfs (simulated): install, track, untrack, ls-files. Tracking is a rule line in .gitattributes ----
  const RULE=p=>p+' filter=lfs diff=lfs merge=lfs -text';
  const patterns=text=>(text||'').split('\n').filter(l=>/ filter=lfs/.test(l)).map(l=>l.split(/\s+/)[0]);
  const matches=(pat,file)=>new RegExp('^(?:.*/)?'+pat.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]*')+'$').test(file);
  function lfs(r,argv){
    const sub=argv[0],rest=argv.slice(1);
    if(!sub)return fail('Git LFS: usage: git lfs install | track | untrack | ls-files','LFS keeps big files outside your normal history. Start with `git lfs install`.');
    if(sub==='install'){r.lfs=true;return ok(['Updated Git hooks.','Git LFS initialized.'],'Done once per computer. Now tell it which files to handle with `git lfs track "*.psd"`.');}
    if(sub==='track'){
      const pats=rest.filter(a=>!a.startsWith('-'));
      if(!pats.length){const L=patterns(r.work['.gitattributes']);return ok(['Listing tracked patterns',...L.map(p=>'    '+p+' (.gitattributes)'),'Listing excluded patterns']);}
      const lines=(r.work['.gitattributes']||'').split('\n').filter(Boolean),out=[];
      for(const p of pats){if(patterns(r.work['.gitattributes']).includes(p)||lines.some(l=>l.startsWith(p+' '))){out.push('"'+p+'" already supported');continue}lines.push(RULE(p));out.push('Tracking "'+p+'"')}
      r.work['.gitattributes']=lines.join('\n')+'\n';
      return ok(out,'That wrote a rule into .gitattributes. Commit .gitattributes together with the big file.'+(r.lfs?'':' (You have not run `git lfs install` yet.)'));
    }
    if(sub==='untrack'){
      const pats=rest.filter(a=>!a.startsWith('-'));if(!pats.length)return fail('Git LFS: untrack needs a pattern','For example `git lfs untrack "*.psd"`.');
      const keep=(r.work['.gitattributes']||'').split('\n').filter(l=>l&&!pats.some(p=>l.startsWith(p+' ')));
      if(keep.length)r.work['.gitattributes']=keep.join('\n')+'\n';else delete r.work['.gitattributes'];
      return ok(pats.map(p=>'Untracking "'+p+'"'));
    }
    if(sub==='ls-files'){
      const pats=patterns(headTree(r)['.gitattributes']),files=Object.keys(headTree(r)).filter(f=>pats.some(p=>matches(p,f))).sort();
      return ok(files.map(f=>fnvShort(headTree(r)[f])+' * '+f),files.length?'These committed files are stored with LFS. The `*` means the real file is stored in LFS, not as plain Git data.':'No committed file matches a tracked pattern yet. Track a pattern, then add and commit the file.');
    }
    return fail("Git LFS: '"+sub+"' is not supported by the sandbox",'The sandbox knows: install, track, untrack and ls-files.');
  }
  // ---- git clean: delete untracked files. -n lists them, -f deletes, -d includes folders, -x includes ignored files ----
  function clean(r,argv){
    const {pos,flags}=parse(argv),dry=flags['-n']||flags['--dry-run'],force=flags['-f']||flags['--force'];
    if(!dry&&!force)return fail('fatal: clean.requireForce defaults to true and neither -i, -n, nor -f given; refusing to clean','git clean deletes files for good, so Git makes you say so. Use -n to preview, -f to delete.');
    const all=sortedKeys(r.work).filter(p=>r.index[p]===undefined&&(flags['-x']||!isIgnored(r,p))&&(!pos.length||pos.some(x=>p===x||p.startsWith(x.replace(/\/$/,'')+'/'))));
    const files=all.filter(p=>flags['-d']||!p.includes('/')),skipped=all.length-files.length;
    if(!dry)files.forEach(p=>delete r.work[p]);
    return ok(files.map(p=>(dry?'Would remove ':'Removing ')+p),files.length?(dry?'Nothing was deleted. Run `git clean -f` to delete these for real: untracked files are in no commit, so there is no undo.':'Those files are gone for good. They were never in a commit.'):(skipped?'Only files inside folders are left. Add -d to include folders.':'There are no untracked files to remove.'));
  }
  return {clean,config,wantsSigning,signingProblem,signNote,verifyCommit,bisect,lfs};
}
function fnvShort(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
