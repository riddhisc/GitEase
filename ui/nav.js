// Top navigation between the five sections.
import {$} from './dom.js';
import {stop} from './player.js';
const VIEWS=[['learn','Learn','🎓'],['sandbox','Sandbox','⌨️'],['finder','Finder','🔎'],['commands','Commands','📖'],['examples','Examples','🧪'],['cheat','Cheat sheet','📋']];

export function renderNav(){
 $('nav').innerHTML=VIEWS.map(v=>`<button data-v="${v[0]}"><i>${v[2]}</i><span>${v[1]}</span></button>`).join('');
 $('nav').onclick=e=>{const b=e.target.closest('button');if(b)view(b.dataset.v)};
}

// Show one section and hide the others; leaving Learn pauses the lesson.
export function view(v){document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!='v-'+v);document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.v==v));if(v!='learn')stop();scrollTo(0,0)}
