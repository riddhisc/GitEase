// Which lessons the learner has passed (quick check answered correctly). Stored in localStorage under "ge".
import {$} from './dom.js';
import {t} from './i18n.js';
import {LESSONS} from '../lessons/index.js';
import {checkBadges} from './profile.js';
let DONE=new Set();try{DONE=new Set(JSON.parse(localStorage.getItem('ge')||'[]'))}catch(e){}

// Update the progress pill and tick finished lessons in the sidebar.
export function refreshProgress(){$('prog').textContent=t('{n} of {m} checked',{n:DONE.size,m:LESSONS.length});$('prog').style.setProperty('--p',(DONE.size/LESSONS.length*100)+'%');document.querySelectorAll('#tabs button[data-id]').forEach(b=>b.classList.toggle('done',DONE.has(b.dataset.id)))}
export function markDone(id){DONE.add(id);try{localStorage.setItem('ge',JSON.stringify([...DONE]))}catch(e){}refreshProgress();checkBadges()}
