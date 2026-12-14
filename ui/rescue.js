// "I messed up" wizard: a dialog that asks a few questions and ends in the safest fix, the exact commands,
// a link to the matching lesson and a button that opens the matching practice repo in the Sandbox.
import {$,copy} from './dom.js';
import {QUESTIONS,FIXES,START} from '../lessons/rescue.js';
import {LESSONS} from '../lessons/index.js';
import {view} from './nav.js';
import {openSandbox} from './sandbox.js';

const RK={'Safe':'Safe','Rewrites history':'Rew','Destructive':'Des'};   // safety label -> badge class
let path=[];                                                              // questions already answered, for Back
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};

function showQuestion(id){
  const body=$('rs-body'),q=QUESTIONS[id];body.append(el('h3','',q.q));
  q.opts.forEach(([label,to])=>{const b=el('button','btn rsopt',label);b.onclick=()=>{path.push(id);render(to)};body.append(b)});
}
function showFix(f){
  const body=$('rs-body');body.append(el('h3','',f.title),el('p','',f.summary));
  if(f.warn)body.append(el('p','rswarn',f.warn));
  const ol=el('ol','rssteps');
  for(const [cmd,risk,note] of f.steps){
    const li=el('li'),code=el('code','',cmd),badge=el('span','bd '+RK[risk],risk);li.append(code,badge,el('div','',note));
    if(/^(git|echo) /.test(cmd)){const c=el('button','btn','Copy');c.onclick=()=>{copy(cmd);c.textContent='Copied \u2713';setTimeout(()=>c.textContent='Copy',1500)};li.append(c)}
    ol.append(li);
  }
  body.append(ol);if(f.alt)body.append(el('p','rsalt',f.alt));
  const links=el('div','rslinks');
  if(f.lesson){const l=LESSONS.find(x=>x.id===f.lesson),b=el('button','btn','See the lesson: '+l.title);b.onclick=()=>{$('rescue').close();view('learn');location.hash=l.id};links.append(b)}
  if(f.sandbox){const b=el('button','btn','Practice in the Sandbox');b.onclick=()=>{$('rescue').close();openSandbox(f.sandbox)};links.append(b)}
  body.append(links);
}
function render(id){
  $('rs-body').textContent='';
  if(QUESTIONS[id])showQuestion(id);else showFix(FIXES[id]);
  $('rs-back').hidden=!path.length;$('rs-restart').hidden=!path.length;
  const first=$('rs-body').querySelector('button');if(first)first.focus();
}
export function initRescue(){
  const d=$('rescue');
  $('rescue-btn').onclick=()=>{path=[];render(START);d.showModal()};
  $('rs-close').onclick=()=>d.close();
  $('rs-back').onclick=()=>{render(path.pop())};
  $('rs-restart').onclick=()=>{path=[];render(START)};
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
}
