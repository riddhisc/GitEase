// Top navigation between the five sections.
import {$} from './dom.js';
import {t} from './i18n.js';
import {stop,current} from './player.js';
import {hashFor} from '../lessons/routes.js';
const VIEWS=[['learn','Learn','🎓'],['sandbox','Sandbox','⌨️'],['finder','Finder','🔎'],['commands','Commands','📖'],['examples','Examples','🧪'],['cheat','Cheat sheet','📋']];

export function renderNav(){
 $('nav').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}"><i>${v[2]}</i><span>${t(v[1])}</span></button>`).join('');
 $('nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.v,h=v==='learn'&&current()?hashFor.lesson(current().id):hashFor.view(v);location.hash===h?dispatchEvent(new Event('hashchange')):location.hash=h};
}

// Show one section and hide the others; leaving Learn pauses the lesson.
export function view(v){document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!='v-'+v);document.querySelectorAll('#nav button').forEach(b=>(b.dataset.v==v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')));if(v!='learn')stop();scrollTo(0,0)}
