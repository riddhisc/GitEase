// The first-visit card. Must run before the lesson player, which saves "last lesson" as soon as it starts.
import {$} from './dom.js';
import {onboardState} from '../lessons/onboarding.js';

export function initOnboard(){
  const save=v=>{try{localStorage.setItem('ge-onboard',v)}catch(e){}};
  const state=onboardState(k=>{try{return localStorage.getItem(k)}catch(e){return null}});
  save(state);
  $('onboard').hidden=state!=='show';
  $('onboard-close').onclick=()=>{save('done');$('onboard').hidden=true;$('main').focus()};
}
