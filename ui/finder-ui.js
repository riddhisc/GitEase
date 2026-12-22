// Finder screen: runs a search and draws the answer cards.
import {$,copy} from './dom.js';
import {t} from './i18n.js';
import {search} from '../finder/matcher.js';
import {addMiss,cleanMisses} from '../finder/misses.js';
import {suggest} from '../finder/suggest.js';

const RK={'Safe':'Safe','Rewrites history':'Rew','Destructive':'Des'};  // safety label -> badge class

function card(box,e,label,matched){const d=document.createElement('div');d.style.cssText='padding:10px 0;border-top:1px solid var(--bd)';d.dataset.risk=e[3];
 const h=document.createElement('h3');h.textContent=label;d.append(h);
 const pre=document.createElement('pre'),c=document.createElement('code');c.textContent=e[1];pre.append(c);d.append(pre);
 const s=document.createElement('span');s.className='bd '+RK[e[3]];s.textContent=t(e[3]);d.append(s);
 [[t('In plain English'),e[2]],[t('If you do it wrong'),e[4],'w'],...(matched&&matched.length?[[t('Matched your words'),matched.join(', ')]]:[])].forEach(r=>{const x=document.createElement('div'),b=document.createElement('strong'),t=document.createElement('span');x.style.margin='6px 0';b.textContent=r[0]+': ';if(r[2])b.className=r[2];t.textContent=r[1];x.append(b,t);d.append(x)});box.append(d)}

// ---- "Did this help?" and the list of questions the finder missed (stored in this browser only) ----
let fm=[];try{fm=cleanMisses(JSON.parse(localStorage.getItem('ge-fmiss')||'[]'))}catch(e){}
function drawMisses(){const d=$('fm'),ul=$('fm-list');d.hidden=!fm.length;$('fm-n').textContent=fm.length;ul.textContent='';fm.forEach(q=>{const li=document.createElement('li');li.textContent=q;ul.append(li)})}
function saveMiss(q){fm=addMiss(fm,q);try{localStorage.setItem('ge-fmiss',JSON.stringify(fm))}catch(e){}drawMisses()}
function helpRow(box,q){
  const row=document.createElement('div'),yes=document.createElement('button'),no=document.createElement('button');
  row.className='helprow';row.append(t('Did this help? '));yes.className=no.className='btn';yes.textContent=t('Yes');no.textContent=t('No');row.append(yes,no);box.append(row);
  yes.onclick=()=>{row.textContent=t('Thanks!')};
  no.onclick=()=>{saveMiss(q);row.textContent=t('Thanks. Your question was saved on this device so the finder can learn it.')};
}
// Nothing matched: offer three questions that do work, and let the person keep theirs. Nothing is saved unless they ask.
function noMatch(box,q){
  const msg=document.createElement('p'),ex=document.createElement('div'),rep=document.createElement('button'),note=document.createElement('p');
  msg.textContent=t('I am not sure which command fits. Try words like undo, lost, branch, push, stash or conflict, or tap one of the examples above.');
  ex.className='chips';suggest(q).forEach(s=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>{$('q').value=s;run()};ex.append(b)});
  rep.className='btn';rep.id='report';rep.textContent=t('Report this question');note.setAttribute('role','status');
  rep.onclick=()=>{saveMiss(q);rep.disabled=true;note.textContent=t('Added to the saved questions below. It stays on this device; nothing is sent.')};
  box.append(msg,ex,rep,note);
}
function run(){const q=$('q').value;if(!q.trim())return;const res=search(q)||[];
 const box=$('ans');box.hidden=false;box.textContent='';
 if(!res.length){noMatch(box,q);return}
 res.forEach((x,n)=>card(box,x.intent,x.part?t('Step '+x.part):t(n?'Could also mean':'Best match'),x.matched));helpRow(box,$('q').value)}

export function initFinder(){
 drawMisses();
 $('fm-copy').onclick=()=>{copy(fm.join('\n'));$('fm-copy').textContent=t('Copied \u2713');setTimeout(()=>$('fm-copy').textContent=t('Copy the list'),1500)};
 $('fm-clear').onclick=()=>{fm=[];try{localStorage.removeItem('ge-fmiss')}catch(e){}drawMisses()};
 $('go').onclick=run;$('q').addEventListener('keydown',e=>{if(e.key=='Enter')run()});
 $('chips').innerHTML=['I committed to the wrong branch','I want my old file back','I already pushed a bad commit','I lost commits after reset','I need to switch branch with unsaved work','I typed the wrong commit message','I need my old repo back','How do I delete a branch?','Push rejected, what now?','How do I undo git add?'].map(t=>`<button>${t}</button>`).join('');
 $('chips').onclick=e=>{const b=e.target.closest('button');if(b){$('q').value=b.textContent;run()}};
}
