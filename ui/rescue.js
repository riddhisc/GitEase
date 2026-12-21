// "I messed up" wizard: a dialog that asks a few questions and ends in the safest fix, the exact commands,
// a link to the matching lesson and a button that opens the matching practice repo in the Sandbox.
import {$,copy} from './dom.js';
import {t,L10,wizQuestion,wizFix,wizNote} from './i18n.js';
import {hashFor} from '../lessons/routes.js';
import {QUESTIONS,FIXES,START} from '../lessons/rescue.js';
import {LESSONS} from '../lessons/index.js';
import {view} from './nav.js';
import {openSandbox} from './sandbox.js';

const RK={'Safe':'Safe','Rewrites history':'Rew','Destructive':'Des'};   // safety label -> badge class
let path=[];                                                              // questions already answered, for Back
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};

function showQuestion(id){
  const body=$('rs-body'),q=QUESTIONS[id],w=wizQuestion(id);body.append(el('h3','',w.q||q.q));
  q.opts.forEach(([label,to],k)=>{const b=el('button','btn rsopt',(w.opts&&w.opts[k])||label);b.onclick=()=>{path.push(id);render(to)};body.append(b)});
}
function showFix(f,id){
  const w=wizFix(id);
  try{localStorage.setItem('ge-rescued','1')}catch(e){}
  const body=$('rs-body');body.append(el('h3','',w.title||f.title),el('p','',w.summary||f.summary));
  if(f.warn)body.append(el('p','rswarn',w.warn||f.warn));
  const ol=el('ol','rssteps');
  for(const [cmd,risk,note] of f.steps){
    const li=el('li'),code=el('code','',cmd),badge=el('span','bd '+RK[risk],t(risk));code.textContent=wizNote(cmd);li.append(code,badge,el('div','',wizNote(note)));
    if(/^(git|echo) /.test(cmd)){const c=el('button','btn',t('Copy'));c.onclick=()=>{copy(cmd);c.textContent=t('Copied \u2713');setTimeout(()=>c.textContent=t('Copy'),1500)};li.append(c)}
    ol.append(li);
  }
  body.append(ol);if(f.alt)body.append(el('p','rsalt',w.alt||f.alt));
  const links=el('div','rslinks');
  if(f.lesson){const l=LESSONS.find(x=>x.id===f.lesson),b=el('button','btn',t('See the lesson: ')+L10(l).title);b.onclick=()=>{$('rescue').close();view('learn');location.hash=l.id};links.append(b)}
  if(f.sandbox){const b=el('button','btn',t('Practice in the Sandbox'));b.onclick=()=>{$('rescue').close();openSandbox(f.sandbox)};links.append(b)}
  body.append(links);
}
function render(id){
  $('rs-body').textContent='';
  if(QUESTIONS[id])showQuestion(id);else showFix(FIXES[id],id);
  $('rs-back').hidden=!path.length;$('rs-restart').hidden=!path.length;
  const first=$('rs-body').querySelector('button');if(first)first.focus();
}
let before='';
export function openRescue(fromRoute){
  const d=$('rescue');if(d.open)return;before=fromRoute?'':location.hash;if(!fromRoute)history.replaceState(null,'',hashFor.rescue());
  path=[];d.showModal();render(START);
}
export function initRescue(){
  const d=$('rescue');
  $('rescue-btn').onclick=()=>openRescue(false);
  d.addEventListener('close',()=>{if(location.hash===hashFor.rescue())history.replaceState(null,'',location.pathname+location.search+before)});
  $('rs-close').onclick=()=>d.close();
  $('rs-back').onclick=()=>{render(path.pop())};
  $('rs-restart').onclick=()=>{path=[];render(START)};
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
}
