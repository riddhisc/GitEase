// Lesson sidebar: group headings, numbered lesson buttons, and routing by #hash.
import {$,esc} from './dom.js';
import {LESSONS} from '../lessons/index.js';
import {view} from './nav.js';
import {load} from './player.js';

export function renderTabs(){let last='';
 $('tabs').innerHTML=LESSONS.map(l=>{const g=l.group!==last?(last=l.group,`<div class="grp">${esc(l.group)}</div>`):'';
  return g+`<button data-id="${l.id}" role="tab"><span class="no">${l.n}</span><span class="tt"><b>${l.title}</b><small>${l.sub}</small></span></button>`}).join('')}

export function bindTabs(){
 $('tabs').onclick=e=>{const b=e.target.closest('button');if(b){view('learn');if(location.hash.slice(1)==b.dataset.id)load(b.dataset.id);else location.hash=b.dataset.id}};
 addEventListener('hashchange',()=>{view('learn');load(location.hash.slice(1))});
}
