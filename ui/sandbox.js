// Sandbox section: a terminal wired to the mini Git engine, a live commit graph, and challenge mode.
import {$,copy} from './dom.js';
import {t} from './i18n.js';
import {run,completions} from '../engine/git/shell.js';
import {summarize} from '../engine/git/commands.js';
import {buildGraph} from '../engine/git/graph.js';
import {headHash,short} from '../engine/git/repo.js';
import {makeDrawer} from '../engine/render.js';
import {buildPreset,PRESET_LABELS} from '../lessons/presets.js';
import {CHALLENGES,LEVELS} from '../lessons/challenges.js';
import {view} from './nav.js';
import {checkBadges} from './profile.js';
import {hashFor} from '../lessons/routes.js';

const RK={'Safe':'Safe','Rewrites history':'Rew','Destructive':'Des'};   // safety label -> badge class
const drawer=makeDrawer($('sb-lay'));
let repo,scen='free:basic',hist=[],hi=0,hintN=0;
let DONE=new Set();try{DONE=new Set(JSON.parse(localStorage.getItem('ge-ch')||'[]'))}catch(e){}   // solved challenges, kept in this browser
const out=()=>$('sb-out');

// ---- terminal output ----
function line(cls,text){const d=document.createElement('div');d.className=cls;d.textContent=text;out().append(d);return d}
function showResult(cmdline,res){
  const c=line('cmd','');c.innerHTML='<b>$</b>';c.append(document.createTextNode(cmdline));
  for(const l of res.out)line('o',l);
  if(res.err)line('e',res.err);
  if(res.why)line('why','What this means: '+res.why);
  if(res.info)line('info',res.info);
  if(res.risk){const s=document.createElement('span');s.className='bd '+RK[res.risk];s.textContent=res.risk;out().append(s)}
  out().scrollTop=out().scrollHeight;
}

// ---- graph and status line ----
function refresh(){
  const g=buildGraph(repo),s=summarize(repo);
  $('sb-svg').setAttribute('viewBox',g.vb);drawer.draw(g.items);
  $('sb-state').textContent=(repo.inited?'branch: '+(repo.head.branch||'(detached at '+short(headHash(repo)||'')+')'):'not a repository yet')+'   staged '+s.staged+' \u00b7 changed '+s.unstaged+' \u00b7 untracked '+s.untracked+(s.unmerged?' \u00b7 conflicts '+s.unmerged:'')+(repo.stash.length?' \u00b7 stash '+repo.stash.length:'')+(repo.pending?' \u00b7 '+repo.pending.kind+' in progress':'');
}

// ---- scenarios (free play and challenges) ----
function buildPicker(){
  const sel=$('sb-pick');sel.textContent='';
  const group=l=>{const g=document.createElement('optgroup');g.label=l;sel.append(g);return g};
  const opt=(g,v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;g.append(o)};
  let g=group('Free play');for(const [k,v] of Object.entries(PRESET_LABELS))opt(g,'free:'+k,v);
  for(const lv of LEVELS){g=group('Challenges: '+lv);for(const c of CHALLENGES.filter(c=>c.level===lv))opt(g,'ch:'+c.id,(DONE.has(c.id)?'\u2713 ':'')+c.title)}
  sel.value=scen;
}
const currentChallenge=()=>scen.startsWith('ch:')?CHALLENGES.find(c=>c.id===scen.slice(3)):null;
function loadScenario(id){
  scen=id;const ch=currentChallenge(),key=id.slice(id.indexOf(':')+1);
  repo=buildPreset(ch?ch.preset:key);hintN=0;
  out().textContent='';$('sb-hints').textContent='';$('sb-result').textContent='';
  $('sb-actions').hidden=!ch;$('sb-hint').disabled=false;$('sb-hint').textContent=t('Show a hint');$('sb-pick').value=id;
  $('sb-goal').textContent=ch?t('Goal: ')+ch.goal:t('Free play: ')+(PRESET_LABELS[key]||'')+t('. Try any command, or type help.');
  drawer.reset();line('o',t('Type a command and press Enter. Tab completes, the up arrow repeats.'));refresh();
}
function checkRepo(){
  const ch=currentChallenge(),box=$('sb-result'),missing=ch.check(repo);box.textContent='';
  const p=document.createElement('p');
  if(!missing.length){p.className='ok';p.textContent=t('\u2713 Challenge complete. Nice work!');box.append(p);DONE.add(ch.id);try{localStorage.setItem('ge-ch',JSON.stringify([...DONE]))}catch(e){}buildPicker();checkBadges();return}
  p.className='bad';p.textContent=t('Not yet. Still to do:');const ul=document.createElement('ul');missing.forEach(m=>{const li=document.createElement('li');li.textContent=m;ul.append(li)});box.append(p,ul);
}
function nextHint(){
  const ch=currentChallenge();if(!ch||hintN>=ch.hints.length)return;
  const li=document.createElement('li');li.textContent=ch.hints[hintN++];$('sb-hints').append(li);
  $('sb-hint').textContent=hintN<ch.hints.length?t('Show another hint ({i} of {n})',{i:hintN,n:ch.hints.length}):t('No more hints');$('sb-hint').disabled=hintN>=ch.hints.length;
}

// ---- input: Enter runs, arrows repeat, Tab completes ----
const common=a=>a.reduce((p,x)=>{let i=0;while(i<p.length&&p[i]===x[i])i++;return p.slice(0,i)});
function complete(){
  const inp=$('sb-in'),c=completions(repo,inp.value);if(!c.matches.length)return;
  const head=inp.value.slice(0,inp.value.length-c.prefix.length);
  if(c.matches.length===1)inp.value=head+c.matches[0]+' ';
  else{inp.value=head+common(c.matches);line('o',c.matches.join('   '));out().scrollTop=out().scrollHeight}
}
function execute(v){
  const res=run(repo,v);
  if(res.clear)out().textContent='';else showResult(v,res);
  refresh();
}
export function initSandbox(){
  buildPicker();loadScenario(scen);
  $('sb-pick').onchange=()=>{const h=hashFor.scenario($('sb-pick').value);location.hash===h?loadScenario($('sb-pick').value):location.hash=h};
  $('sb-link').onclick=()=>{copy(location.origin+location.pathname+hashFor.scenario(scen));$('sb-link').textContent=t('Copied \u2713');setTimeout(()=>$('sb-link').textContent=t('Copy link'),1500)};
  $('sb-reset').onclick=()=>loadScenario(scen);
  $('sb-check').onclick=checkRepo;$('sb-hint').onclick=nextHint;
  $('sb-in').addEventListener('keydown',e=>{
    const inp=e.target;
    if(e.key==='Enter'){const v=inp.value;inp.value='';if(v.trim()){hist.push(v);hi=hist.length;execute(v)}}
    else if(e.key==='ArrowUp'){e.preventDefault();if(hi>0){hi--;inp.value=hist[hi]}}
    else if(e.key==='ArrowDown'){e.preventDefault();hi=Math.min(hist.length,hi+1);inp.value=hist[hi]||''}
    else if(e.key==='Tab'){e.preventDefault();complete()}
    else if(e.key==='l'&&e.ctrlKey){e.preventDefault();out().textContent=''}
  });
}

// Open the Sandbox with a starting repo (used by the "Try this in the Sandbox" button on lessons).
export function openSandbox(preset,fromRoute){
  const id=preset.includes(':')?preset:'free:'+preset;
  view('sandbox');loadScenario(id);if(!fromRoute)history.replaceState(null,'',hashFor.scenario(id));$('sb-in').focus();
}
