// Finder screen: runs a search and draws the answer cards.
import {$} from './dom.js';
import {search} from '../finder/matcher.js';

const RK={'Safe':'Safe','Rewrites history':'Rew','Destructive':'Des'};  // safety label -> badge class

function card(box,e,label){const d=document.createElement('div');d.style.cssText='padding:10px 0;border-top:1px solid var(--bd)';d.dataset.risk=e[3];
 const h=document.createElement('h3');h.textContent=label;d.append(h);
 const pre=document.createElement('pre'),c=document.createElement('code');c.textContent=e[1];pre.append(c);d.append(pre);
 const s=document.createElement('span');s.className='bd '+RK[e[3]];s.textContent=e[3];d.append(s);
 [['In plain English',e[2]],['If you do it wrong',e[4],'w']].forEach(r=>{const x=document.createElement('div'),b=document.createElement('strong'),t=document.createElement('span');x.style.margin='6px 0';b.textContent=r[0]+': ';if(r[2])b.className=r[2];t.textContent=r[1];x.append(b,t);d.append(x)});box.append(d)}

function run(){const res=search($('q').value);if(res===null)return;
 const box=$('ans');box.hidden=false;box.textContent='';
 if(!res.length){box.textContent='I am not sure which command fits. Try words like \u201cundo\u201d, \u201clost\u201d, \u201cbranch\u201d, \u201cpush\u201d, \u201cstash\u201d or \u201cconflict\u201d, or tap one of the examples above.';return}
 res.forEach((x,n)=>card(box,x.intent,n?'Could also mean':'Best match'))}

export function initFinder(){
 $('go').onclick=run;$('q').addEventListener('keydown',e=>{if(e.key=='Enter')run()});
 $('chips').innerHTML=['I committed to the wrong branch','I want my old file back','I already pushed a bad commit','I lost commits after reset','I need to switch branch with unsaved work','I typed the wrong commit message','I need my old repo back','How do I delete a branch?','Push rejected, what now?','How do I undo git add?'].map(t=>`<button>${t}</button>`).join('');
 $('chips').onclick=e=>{const b=e.target.closest('button');if(b){$('q').value=b.textContent;run()}};
}
