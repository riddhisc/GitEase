// Hash routing: turns the URL into the right screen, on load and whenever it changes.
import {parseRoute,commandSlug} from '../lessons/routes.js';
import {LESSONS} from '../lessons/index.js';
import {GUIDE} from '../lessons/guide.js';
import {CHALLENGES} from '../lessons/challenges.js';
import {PRESET_LABELS} from '../lessons/presets.js';
import {view} from './nav.js';
import {load,current} from './player.js';
import {openSandbox} from './sandbox.js';
import {openRescue} from './rescue.js';

const known={lessons:new Set(LESSONS.map(l=>l.id)),challenges:new Set(CHALLENGES.map(c=>c.id)),presets:new Set(Object.keys(PRESET_LABELS)),commands:new Set(GUIDE.map(g=>commandSlug(g[1])))};
// The lesson you were last on (saved by the player), or the first one.
export function lastLesson(){let id=null;try{id=localStorage.getItem('ge-last')}catch(e){}return known.lessons.has(id)?id:LESSONS[0].id}

function showLesson(id){view('learn');load(id)}
export function applyRoute(){
  const r=parseRoute(location.hash,known);
  switch(r.type){
    case 'lesson':showLesson(r.id);break;
    case 'challenge':openSandbox('ch:'+r.id,true);break;
    case 'preset':openSandbox('free:'+r.id,true);break;
    case 'command':{view('commands');const d=document.getElementById('cmd-'+r.slug);if(d){d.open=true;d.scrollIntoView({block:'start'})}break}
    case 'rescue':openRescue(true);break;
    case 'view':if(r.view==='learn'&&!current())showLesson(lastLesson());else view(r.view);break;
    default:{const id=lastLesson();showLesson(id);history.replaceState(null,'','#'+id)}   // no or unknown hash: continue where you left off
  }
}
export function initRouter(){addEventListener('hashchange',applyRoute);applyRoute()}
