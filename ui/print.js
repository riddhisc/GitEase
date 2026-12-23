// Printing: open every collapsed section so nothing is missing from the paper, and list a lesson's steps.
import {$} from './dom.js';
import {LESSONS} from '../lessons/index.js';
import {L10} from './i18n.js';

let reopen=[];
function steps(id){
  const l=LESSONS.find(x=>x.id===id),box=$('printsteps');
  if(!l||!box)return;
  const t=L10(l);box.replaceChildren();
  const h=document.createElement('h3'),ol=document.createElement('ol');h.textContent='Steps';
  l.steps.forEach((s,i)=>{const li=document.createElement('li');li.textContent=t.cap(i);ol.append(li)});box.lang=document.documentElement.lang||'en';
  box.append(h,ol);
}
export function initPrint(){
  document.addEventListener('lesson-loaded',e=>steps(e.detail));
  window.addEventListener('beforeprint',()=>{reopen=[...document.querySelectorAll('details:not([open])')];reopen.forEach(d=>d.open=true)});
  window.addEventListener('afterprint',()=>{reopen.forEach(d=>d.open=false);reopen=[]});
}
