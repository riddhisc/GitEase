// Keyboard shortcuts: Space plays or pauses, the arrow keys step.
import {$} from './dom.js';
import {play,next,prev} from './player.js';

export function initKeys(){
 addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||(e.key===' '&&e.target.closest&&e.target.closest('button,a,summary'))||$('v-learn').hidden||document.querySelector('dialog[open]'))return;
  if(e.key==' '){e.preventDefault();play()}else if(e.key=='ArrowRight'){next()}else if(e.key=='ArrowLeft'){prev()}});
}
