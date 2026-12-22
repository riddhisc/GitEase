// The sandbox "terminal": a few file commands (ls, cat, echo, touch, rm, mv) plus git, with a safety label per command.
// run(repo, line) -> {cmd, out, err?, why?, info?, risk, clear?, conflict?}
import {git,SUBCOMMANDS} from './commands.js';
import {resolve,headTree} from './repo.js';

const SHELL=['ls','cat','echo','touch','rm','mv','clear','help'];

// Split a line into words, honouring "quotes", and keep > and >> as their own tokens.
export function tokenize(line){
  const out=[];let cur='',q=null,has=false;
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(q){if(c===q)q=null;else cur+=c;has=true;continue}
    if(c==='"'||c==="'"){q=c;has=true;continue}
    if(/\s/.test(c)){if(has){out.push({v:cur});cur='';has=false}continue}
    if(c==='>'){if(has){out.push({v:cur});cur='';has=false}if(line[i+1]==='>'){out.push({v:'>>',op:true});i++}else out.push({v:'>',op:true});continue}
    cur+=c;has=true;
  }
  if(has)out.push({v:cur});return out;
}

// How risky is this command? Judged from the command itself, before it runs.
export function riskOf(r,argv){
  const [c,...a]=argv,has=f=>a.includes(f),pos=a.filter(x=>!x.startsWith('-'));
  switch(c){
    case 'reset':if(has('--hard'))return 'Destructive';if(has('--soft')||has('--mixed'))return 'Rewrites history';return pos.length&&!resolve(r,pos[0])?'Safe':'Rewrites history';
    case 'restore':return (has('--staged')||has('-S'))&&!has('--worktree')&&!has('-W')?'Safe':'Destructive';
    case 'checkout':return has('--')||pos[0]==='.'?'Destructive':'Safe';
    case 'branch':return has('-D')?'Destructive':'Safe';
    case 'rm':return has('--cached')?'Safe':'Destructive';
    case 'stash':return pos[0]==='drop'||pos[0]==='clear'?'Destructive':'Safe';
    case 'rebase':return has('--abort')?'Safe':'Rewrites history';
    case 'commit':return has('--amend')?'Rewrites history':'Safe';
    case 'clean':return a.some(x=>x==='--dry-run'||/^-[A-Za-z]*n[A-Za-z]*$/.test(x))||!a.some(x=>x==='--force'||/^-[A-Za-z]*f[A-Za-z]*$/.test(x))?'Safe':'Destructive';   // only a real, forced clean deletes
    case 'push':return has('--force')||has('-f')?'Destructive':'Safe';
    default:return 'Safe';
  }
}

// Would replacing this file throw away changes that are not in a commit? Untracked and clean files do not count.
function losesWork(r,file,text){
  const staged=r.index[file];
  return staged!==undefined&&r.work[file]!==text&&(r.work[file]!==staged||staged!==headTree(r)[file]);
}

const res=(cmd,o)=>({cmd,out:[],...o});

// Names such as "constructor" or "__proto__" are built into every JavaScript object, so the engine cannot
// store a file, branch, tag or remote under them. Commit messages and echoed text may say anything.
const reserved=w=>w.split(/\.\.|@\{|[~^:=\/]/).some(part=>part in {});
function reservedName(cmd,a,redirect){
  if(cmd==='echo')return redirect&&redirect.file&&reserved(redirect.file)?redirect.file:undefined;
  const takesMessage=cmd==='git'&&['commit','merge','tag','stash'].includes(a[0]);   // elsewhere -m is not followed by free text
  return a.find((w,i)=>!(takesMessage&&(/^(-[a-z]*m|--message)$/.test(a[i-1])||w.startsWith('--message=')))&&reserved(w));
}
export function run(repo,line){
  const toks=tokenize(line.trim());
  if(!toks.length)return res('',{risk:null});
  const ri=toks.findIndex(t=>t.op),redirect=ri>=0?{mode:toks[ri].v,file:toks[ri+1]&&toks[ri+1].v}:null;
  const argv=(ri>=0?toks.slice(0,ri):toks).map(t=>t.v),[cmd,...a]=argv,w=repo.work;
  const bad=reservedName(cmd,a,redirect);
  if(bad!==undefined)return res(cmd,{err:"error: the sandbox cannot use the name '"+bad+"'",why:'Real Git has no problem with it, but this practice sandbox reserves that word. Pick another name.',risk:'Safe'});
  switch(cmd){
    case 'git':{const risk=riskOf(repo,a);return {cmd,risk,...git(repo,a)}}
    case 'echo':{
      const text=a.join(' ');
      if(!redirect)return res(cmd,{out:[text],risk:'Safe'});
      if(!redirect.file)return res(cmd,{err:'syntax error: missing file name after '+redirect.mode,why:'Write the file name after the arrow, for example echo "hello" > notes.txt.',risk:'Safe'});
      const had=w[redirect.file]!==undefined;
      const risk=redirect.mode==='>'&&had&&losesWork(repo,redirect.file,text)?'Destructive':'Safe';
      w[redirect.file]=redirect.mode==='>>'&&had?w[redirect.file]+'\n'+text:text;
      return res(cmd,{risk,info:redirect.mode==='>'&&had?'> replaced everything that was in the file. Use >> to add a line instead.':undefined});
    }
    case 'cat':{
      if(!a.length)return res(cmd,{err:'cat: missing file name',why:'Say which file to show, for example cat notes.txt.',risk:'Safe'});
      const out=[];for(const f of a){if(w[f]===undefined)return res(cmd,{err:'cat: '+f+': No such file or directory',why:'That file does not exist here. List the files with ls.',risk:'Safe'});out.push(...w[f].split('\n'))}
      return res(cmd,{out,risk:'Safe'});
    }
    case 'ls':return res(cmd,{out:Object.keys(w).sort(),risk:'Safe'});
    case 'touch':for(const f of a)if(w[f]===undefined)w[f]='';return res(cmd,{risk:'Safe',...(a.length?{}:{err:'touch: missing file name',why:'Say which file to create, for example touch notes.txt.'})});
    case 'rm':{
      if(!a.length)return res(cmd,{err:'rm: missing file name',why:'Say which file to delete.',risk:'Destructive'});
      for(const f of a){if(w[f]===undefined)return res(cmd,{err:"rm: cannot remove '"+f+"': No such file or directory",why:'That file does not exist. List files with ls.',risk:'Destructive'});delete w[f]}
      return res(cmd,{risk:'Destructive',info:'The file is deleted from your folder. If Git tracked it, `git restore <file>` can bring it back.'});
    }
    case 'mv':{
      if(a.length!==2||w[a[0]]===undefined)return res(cmd,{err:'mv: usage: mv <from> <to>',why:'Give an existing file name and a new name.',risk:'Safe'});
      w[a[1]]=w[a[0]];delete w[a[0]];return res(cmd,{risk:'Safe'});
    }
    case 'clear':return res(cmd,{clear:true,risk:null});
    case 'help':return res(cmd,{out:['Files:   ls, cat <file>, touch <file>, echo "text" > <file>, echo "text" >> <file>, rm <file>, mv <a> <b>','Git:     '+SUBCOMMANDS.join(', '),'Other:   clear, help','Tip: press Tab to complete, and the up arrow to repeat a command.'],risk:null});
    default:return res(cmd,{err:cmd+': command not found',why:'The sandbox understands git and a few file commands. Type help to see them.',risk:null});
  }
}

// Tab completion: returns {prefix, matches} for the word being typed.
export function completions(repo,line){
  const toks=tokenize(line).map(t=>t.v),done=/\s$/.test(line),cur=done?'':(toks.pop()||''),prev=toks;
  const files=Object.keys(repo.work).sort(),refs=[...Object.keys(repo.heads),...Object.keys(repo.tags)].sort();
  let c=[];
  if(!prev.length)c=[...SHELL,'git'];
  else if(prev[0]==='git'&&prev.length===1)c=SUBCOMMANDS;
  else if(prev[0]==='git'){
    const sub=prev[1];
    if(['switch','checkout','merge','rebase','cherry-pick','revert','reset','log','show','tag','branch','diff','push','pull','fetch'].includes(sub))c.push(...refs);
    if(['add','restore','checkout','reset','diff','commit','rm'].includes(sub))c.push(...files);
    if(sub==='remote')c.push('add','remove','-v');
    if(sub==='stash')c.push('list','pop','apply','drop','clear','push');
  }else if(['cat','rm','touch','mv'].includes(prev[0]))c=files;
  return {prefix:cur,matches:[...new Set(c)].filter(x=>x.startsWith(cur))};
}
