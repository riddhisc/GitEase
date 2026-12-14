// Lesson player: loads a lesson, steps through it, plays it on a timer, and runs the quick check.
import {$,hl,copy} from './dom.js';
import {LESSONS} from '../lessons/index.js';
import {renderScene,resetScene} from '../engine/render.js';
import {markDone,refreshProgress} from './progress.js';

let cur,idx=0,timer=null,playing=false;
export const current=()=>cur;

function buildDots(){$('dots').innerHTML=cur.steps.map((_,j)=>`<button aria-label="Go to step ${j+1}"></button>`).join('');document.querySelectorAll('#dots button').forEach((d,j)=>d.onclick=()=>{stop();show(j)})}

function buildQuiz(){const q=cur.q;$('qq').textContent=q[0];$('qf').textContent='';$('qf').className='';$('qo').textContent='';
 q[1].forEach((t,i)=>{const b=document.createElement('button');b.className='btn';b.textContent=t;b.onclick=()=>{const ok=i==q[2];[...$('qo').children].forEach(x=>x.classList.remove('good','bad'));b.classList.add(ok?'good':'bad');$('qf').textContent=(ok?'Correct. ':'Not quite. ')+q[3];$('qf').className=ok?'ok':'bad';if(ok)markDone(cur.id)};$('qo').append(b)})}

// Go to step i: highlight its script line, set the caption, draw its scene.
export function show(i){idx=Math.max(0,Math.min(cur.steps.length-1,i));const s=cur.steps[idx];
 document.querySelectorAll('#dots button').forEach((d,j)=>{d.classList.toggle('on',j<=idx);d.classList.toggle('cur',j==idx)});
 document.querySelectorAll('.ln').forEach((e,j)=>e.classList.toggle('on',j==s.l));
 $('cap').textContent=s.c;
 renderScene(s)}
export function stop(){clearTimeout(timer);playing=false;$('pl').textContent='\u25b6 Play'}
function tick(){if(!playing)return;if(idx>=cur.steps.length-1){if(document.body.classList.contains('reel')){timer=setTimeout(()=>{show(0);tick()},2200)}else stop();return}
 timer=setTimeout(()=>{show(idx+1);tick()},1700/+$('sp').value)}
export function play(){if(playing){stop();return}if(idx>=cur.steps.length-1)show(0);playing=true;$('pl').textContent='\u23f8 Pause';tick()}
export const next=()=>{stop();show(idx+1)};
export const prev=()=>{stop();show(idx-1)};
export const restart=()=>{stop();show(0);play()};

// Load a lesson by id (falls back to the first) and start it unless the user prefers reduced motion.
export function load(id){stop();cur=LESSONS.find(l=>l.id==id)||LESSONS[0];resetScene();
 $('file').textContent=cur.file;$('cmd').textContent=cur.cmd;$('title').textContent=cur.n+'. '+cur.title;
 $('code').innerHTML=cur.lines.map((s,i)=>`<div class="ln"><b>${i+1}</b><span>${hl(s)}</span></div>`).join('');
 $('when').textContent=cur.when;$('mist').textContent=cur.mist;buildDots();buildQuiz();refreshProgress();$('svg').setAttribute('viewBox',cur.vb||'0 0 300 300');
 $('trywrap').hidden=!cur.sandbox;
 document.querySelectorAll('#gd details').forEach(d=>d.open=d.dataset.l==cur.id);
 document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.id==cur.id));
 show(0);if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setTimeout(()=>{if(!playing&&idx==0)play()},500)}

export function bindPlayerControls(){
 $('pl').onclick=play;$('fw').onclick=next;$('bk').onclick=prev;$('rs').onclick=restart;
 $('cp').onclick=()=>{copy(cur.lines.join('\n'));$('cp').textContent='Copied \u2713';setTimeout(()=>$('cp').textContent='Copy commands',1500)};
}
