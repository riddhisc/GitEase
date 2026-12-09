// Light/dark theme: follows the system setting the first time, then remembers the toggle (localStorage "ge-theme").
import {$} from './dom.js';

export function initTheme(){
 let t;try{t=localStorage.getItem('ge-theme')}catch(e){}if(!t)t=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
 const ap=()=>{document.documentElement.dataset.theme=t;$('th').textContent=t=='dark'?'\u2600':'\u263e'};ap();
 $('th').onclick=()=>{t=t=='dark'?'light':'dark';ap();try{localStorage.setItem('ge-theme',t)}catch(e){}}
}
