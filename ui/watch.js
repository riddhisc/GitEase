// "Watch full screen": stretches the lesson over the whole window, loops it, and hides the controls when idle.
import {$} from './dom.js';
import {t} from './i18n.js';
import {show,stop,play} from './player.js';

let idleT;function wake(){const b=document.body;b.classList.remove('idle');clearTimeout(idleT);if(b.classList.contains('reel'))idleT=setTimeout(()=>b.classList.add('idle'),3000)}

export function initWatch(){
 $('rl').onclick=()=>{const r=document.body.classList.toggle('reel');$('rl').textContent=r?t('Exit full screen'):t('Watch full screen');
  try{if(r&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});else if(!r&&document.fullscreenElement)document.exitFullscreen()}catch(e){}
  show(0);wake();if(r){stop();play()}else document.body.classList.remove('idle')};
 addEventListener('keydown',e=>{if(e.key=='Escape'&&document.body.classList.contains('reel'))$('rl').click()});
 ['pointermove','keydown','touchstart','click'].forEach(ev=>addEventListener(ev,wake));
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('reel'))$('rl').click()});
}
