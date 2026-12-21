// Lesson sidebar: collapsible groups, numbered lesson buttons, and routing by #hash.
import {$,esc} from './dom.js';
import {L10,groupName} from './i18n.js';
import {LESSONS} from '../lessons/index.js';

const open=new Set();                                   // groups currently expanded (desktop); phones show every lesson in a row
function applyOpen(){document.querySelectorAll('#tabs .grp').forEach(b=>{const o=open.has(b.dataset.g);b.setAttribute('aria-expanded',String(o));b.classList.toggle('closed',!o)})}

export function renderTabs(){
  let html='',last=null;
  for(const l of LESSONS){
    if(l.group!==last){if(last!==null)html+='</div>';last=l.group;html+=`<button class="grp" data-g="${esc(l.group)}" aria-expanded="false"><span>${esc(groupName(l.group))}</span><span class="chev" aria-hidden="true"></span></button><div class="grpbody">`}
    html+=`<button data-id="${l.id}"><span class="no">${l.n}</span><span class="tt"><b>${L10(l).title}</b><small>${L10(l).sub}</small></span></button>`;
  }
  $('tabs').innerHTML=html+'</div>';applyOpen();
}

export function bindTabs(){
  $('tabs').onclick=e=>{
    const g=e.target.closest('.grp');if(g){open.has(g.dataset.g)?open.delete(g.dataset.g):open.add(g.dataset.g);applyOpen();return}
    const b=e.target.closest('button[data-id]');if(b){const h='#'+b.dataset.id;location.hash===h?dispatchEvent(new Event('hashchange')):location.hash=h}};
  document.addEventListener('lesson-loaded',e=>{const l=LESSONS.find(x=>x.id===e.detail);if(l){open.add(l.group);applyOpen()}});   // the lesson you are on is never hidden
}
