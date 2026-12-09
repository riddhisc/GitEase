// Keyboard shortcuts: Space plays or pauses, the arrow keys step.
import {play,next,prev} from './player.js';

export function initKeys(){
 addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==' '){e.preventDefault();play()}else if(e.key=='ArrowRight'){next()}else if(e.key=='ArrowLeft'){prev()}});
}
