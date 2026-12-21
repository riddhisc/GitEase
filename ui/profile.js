// Progress dialog: where you left off, badges, and backing up or restoring your progress as a file.
import {$} from './dom.js';
import {t,L10,badgeText} from './i18n.js';
import {LESSONS} from '../lessons/index.js';
import {CHALLENGES} from '../lessons/challenges.js';
import {BADGES,earned,serialize,parseImport} from '../lessons/progress-data.js';
import {readState,writeState,clearState,rawGet,rawSet} from './store.js';
import {lastLesson} from './router.js';

const ctx={lessonCount:LESSONS.length,challengeCount:CHALLENGES.length};
const known={lessons:new Set(LESSONS.map(l=>l.id)),challenges:new Set(CHALLENGES.map(c=>c.id)),quizLen:Object.fromEntries(LESSONS.map(l=>[l.id,l.quiz.length]))};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};

// ---- toast when a new badge is earned ----
let toastT;
function toast(text){const t=$('toast');t.textContent=text;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},6000)}
export function checkBadges(){
  const now=earned(readState(),ctx);let seen=null;try{seen=JSON.parse(rawGet('ge-badges'))}catch(e){}
  if(!Array.isArray(seen)){rawSet('ge-badges',now);return}                     // first run: remember what you already have, no toast
  const fresh=now.filter(id=>!seen.includes(id));
  if(fresh.length){rawSet('ge-badges',now);toast(t('New badge: ')+fresh.map(id=>badgeText(BADGES.find(b=>b.id===id)).title).join(', ')+' \u{1F389}')}
}

// ---- the dialog ----
function render(){
  const body=$('pf-body'),st=readState(),got=new Set(earned(st,ctx));body.textContent='';
  const last=LESSONS.find(l=>l.id===lastLesson());
  if(last){const b=el('button','btn pri',t('Continue: ')+L10(last).title);b.onclick=()=>{$('profile').close();location.hash='#'+last.id};body.append(el('p','',t('Pick up where you left off.')),b)}
  body.append(el('p','pfsum',t('{a} of {b} lessons passed \u00b7 {c} of {d} challenges solved \u00b7 {e} of {f} badges',{a:st.lessons.length,b:LESSONS.length,c:st.challenges.length,d:CHALLENGES.length,e:got.size,f:BADGES.length})));
  const grid=el('ul','badges');
  for(const b of BADGES){const li=el('li','badge '+(got.has(b.id)?'earned':'locked')),i=el('span','bicon',got.has(b.id)?b.icon:'\u{1F512}'),name=el('strong','',badgeText(b).title),d=el('span','',badgeText(b).desc);i.setAttribute('aria-hidden','true');li.append(i,name,d,el('span','sr',got.has(b.id)?t(' (earned)'):t(' (locked)')));grid.append(li)}
  body.append(grid,el('h3','',t('Back up or move your progress')),el('p','pfnote',t('Your progress is stored only in this browser. Save it to a file to keep a copy or open it on another device.')));
  const row=el('div','pfrow'),exp=el('button','btn',t('Download my progress')),imp=el('button','btn',t('Load progress from a file')),clr=el('button','btn',t('Clear all progress')),file=el('input');
  file.type='file';file.accept='application/json,.json';file.hidden=true;file.setAttribute('aria-label',t('Choose a GitEase progress file'));
  exp.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([serialize(readState())],{type:'application/json'}));a.download='gitease-progress.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  imp.onclick=()=>file.click();
  const msg=el('p','pfmsg');msg.setAttribute('role','status');
  file.onchange=async()=>{
    const f=file.files[0];file.value='';if(!f)return;msg.textContent='';
    const res=parseImport(await f.text(),known);
    if(!res.ok){msg.textContent=t(res.error);return}
    const s=res.state;msg.textContent=t('This file has {a} lessons, {b} challenges and {c} questions to review.',{a:s.lessons.length,b:s.challenges.length,c:s.misses.length})+' '+(res.dropped?t('({n} unknown entries were ignored.)',{n:res.dropped})+' ':'')+t('Loading it replaces the progress in this browser.');
    const yes=el('button','btn pri',t('Replace my progress')),no=el('button','btn',t('Cancel'));
    yes.onclick=()=>{writeState(s);rawSet('ge-badges',earned(s,ctx));location.reload()};no.onclick=()=>{msg.textContent=''};msg.append(' ',yes,' ',no);
  };
  clr.onclick=()=>{if(confirm(t('Clear all progress, missed questions and saved settings in this browser?'))){clearState();location.reload()}};
  row.append(exp,imp,clr,file);body.append(row,msg);
}
export function initProfile(){
  checkBadges();
  $('prog').onclick=()=>{render();$('profile').showModal()};
  $('pf-close').onclick=()=>$('profile').close();
  $('profile').addEventListener('click',e=>{if(e.target===$('profile'))$('profile').close()});
}
