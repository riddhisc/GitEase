// Offline support: registers the service worker and shows an update bar when a new version is ready.
import {$} from './dom.js';

export function initPwa(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;     // not available from file:// pages
  let asked=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(asked)location.reload()});   // reload only when the learner chose to update
  addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js').then(reg=>{
      const show=()=>{$('update').hidden=false};
      if(reg.waiting&&navigator.serviceWorker.controller)show();
      reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)show()})});
      $('update-btn').onclick=()=>{asked=true;const w=reg.waiting;if(w)w.postMessage('skip');else location.reload()};
    }).catch(()=>{});
  });
}
