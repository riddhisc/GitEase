// Fuzz test: thousands of random 10-command sessions from a fixed seed (so any failure repeats exactly).
// The Sandbox must answer every line with output or a friendly error. It must never throw.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRepo} from '../engine/git/repo.js';
import {run} from '../engine/git/shell.js';
import {buildGraph} from '../engine/git/graph.js';
import {summarize} from '../engine/git/commands.js';
import {buildPreset,PRESET_LABELS} from '../lessons/presets.js';

const SEED=20261221,SESSIONS=5000,LENGTH=10;
const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

const CMDS=['init','status','add','rm','commit','log','diff','show','branch','switch','checkout','merge','rebase','stash','reset','revert','cherry-pick','restore','reflog','tag','remote','push','fetch','pull','config','bisect','lfs','verify-commit','clean','help','nonsense','constructor','toString','__proto__',''];
const WORDS=['a.txt','b.txt','notes.txt','.gitignore','main','feature','v1','origin','url','HEAD','HEAD~1','HEAD~9','HEAD^2','HEAD@{0}','HEAD@{7}','ORIG_HEAD','origin/main','stash@{0}','stash@{5}','abc1234','.','..','--','-m','msg','-c','-b','-d','-D','-a','-A','-u','-f','-s','-n','3','-1','--all','--hard','--soft','--mixed','--amend','--abort','--continue','--staged','--cached','--source','--set-upstream','--force','--tags','--detach','--oneline','--graph','--no-ff','--allow-empty','--include-untracked','-i','list','pop','apply','drop','clear','push','add','remove','-fd','-fx','-nd','-n','start','good','bad','run','log','install','track','untrack','ls-files','user.signingkey','commit.gpgsign','true','--list','--unset','--global','-S','--no-gpg-sign','--show-signature','*.psd','.gitattributes','constructor','toString','__proto__','valueOf','hasOwnProperty'];
const SHELL=['ls','cat','echo','touch','rm','mv','clear','help','pwd'];

function line(r){
  const pick=a=>a[Math.floor(r()*a.length)],args=n=>Array.from({length:Math.floor(r()*n)},()=>pick(WORDS));
  const x=r();
  if(x<.6)return ['git',pick(CMDS),...args(4)].join(' ');
  if(x<.75)return 'echo '+pick(['hi','two words','"q','*.txt',''])+' '+pick(['>','>>'])+' '+(r()<.9?pick(WORDS):'');
  if(x<.85)return 'git commit -'+pick(['m','am'])+' '+pick(['one','"two words"','']);
  return [pick(SHELL),...args(3)].join(' ');
}
test(`${SESSIONS} random sessions of ${LENGTH} commands never throw`,()=>{
  const r=rng(SEED),presets=Object.keys(PRESET_LABELS),failures=new Map();
  for(let s=0;s<SESSIONS;s++){
    // A third start from an empty folder, a third from a fresh repo, a third from a practice repo (history, stashes, remotes).
    const repo=s%3===2?buildPreset(presets[s%presets.length]):createRepo();
    if(s%3===1)run(repo,'git init');
    const done=[];
    for(let i=0;i<LENGTH;i++){
      const l=line(r);done.push(l);
      try{run(repo,l);summarize(repo);buildGraph(repo)}
      catch(e){const k=e.message.replace(/\d+/g,'N');if(!failures.has(k))failures.set(k,`session ${s}: ${done.join(' ; ')} -> ${e.message}`);break}
    }
  }
  assert.deepEqual([...failures.values()],[]);
});
