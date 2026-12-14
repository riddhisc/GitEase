// Which lessons the learner has passed (quick check answered correctly). Stored in localStorage under "ge".
import {$} from './dom.js';
import {LESSONS} from '../lessons/index.js';
let DONE=new Set();try{DONE=new Set(JSON.parse(localStorage.getItem('ge')||'[]'))}catch(e){}

// Update the progress pill and tick finished lessons in the sidebar.
export function refreshProgress(){$('prog').textContent=DONE.size+' of '+LESSONS.length+' checked';$('prog').style.setProperty('--p',(DONE.size/LESSONS.length*100)+'%');document.querySelectorAll('#tabs button[data-id]').forEach(b=>b.classList.toggle('done',DONE.has(b.dataset.id)))}
export function markDone(id){DONE.add(id);try{localStorage.setItem('ge',JSON.stringify([...DONE]))}catch(e){}refreshProgress()}
