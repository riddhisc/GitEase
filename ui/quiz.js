// Quick checks: four question kinds (choice, order the commands, spot the mistake, predict the graph),
// a per-lesson flow, and a review queue of questions you missed (kept in this browser).
import {$} from './dom.js';
import {t,L10} from './i18n.js';
import {LESSONS} from '../lessons/index.js';
import {predictOptions,shuffledSteps} from '../lessons/predict.js';
import {makeDrawer} from '../engine/render.js';
import {markDone} from './progress.js';

// ---- missed-question queue: [{l: lesson id, i: question index}] saved under "ge-miss" ----
let misses=[];try{misses=JSON.parse(localStorage.getItem('ge-miss')||'[]')}catch(e){}
// Saved entries can outlive a lesson or question (or be hand-edited), so drop any that no longer point at one.
misses=(Array.isArray(misses)?misses:[]).filter(m=>m&&LESSONS.some(l=>l.id===m.l&&l.quiz[m.i]));
export function refreshReview(){$('review-btn').hidden=!misses.length;$('review-n').textContent=misses.length}
const saveMisses=()=>{try{localStorage.setItem('ge-miss',JSON.stringify(misses))}catch(e){}refreshReview()};
export function addMiss(l,i){if(!misses.some(m=>m.l===l&&m.i===i)){misses.push({l,i});saveMisses()}}
export function clearMiss(l,i){const n=misses.length;misses=misses.filter(m=>!(m.l===l&&m.i===i));if(misses.length!==n)saveMisses()}
export const missCount=()=>misses.length;

// ---- renderers: each fills `host` and calls done(ok, message) every time the learner answers ----
const NS='http://www.w3.org/2000/svg';
function btn(text,cls){const b=document.createElement('button');b.className='btn'+(cls?' '+cls:'');b.textContent=text;return b}
function renderChoice(q,host,done){
  q.opts.forEach((t,i)=>{const b=btn(t);b.onclick=()=>{const ok=i===q.ok;[...host.children].forEach(x=>x.classList.remove('good','bad'));b.classList.add(ok?'good':'bad');done(ok)};host.append(b)});
}
function renderOrder(q,host,done){
  const pool=shuffledSteps(q);let picked=[],tries=0;
  const list=document.createElement('ol'),chips=document.createElement('div'),bar=document.createElement('div'),check=btn(t('Check order')),reset=btn(t('Start again'));
  list.className='ordpick';chips.className='ordchips';bar.className='ordbar';bar.append(check,reset);host.append(list,chips,bar);
  const draw=()=>{
    list.textContent='';picked.forEach((s,i)=>{const li=document.createElement('li'),b=btn(s,'chip');b.title=t('Click to take it out');b.onclick=()=>{picked.splice(i,1);draw()};li.append(b);list.append(li)});
    chips.textContent='';pool.filter(s=>!picked.includes(s)).forEach(s=>{const b=btn(s,'chip');b.onclick=()=>{picked.push(s);draw()};chips.append(b)});
    check.disabled=picked.length!==pool.length;
  };
  check.onclick=()=>{
    const right=picked.filter((s,i)=>s===q.steps[i]).length,ok=right===q.steps.length;tries++;
    if(!ok&&tries>=2){picked=[...q.steps];draw()}
    done(ok,ok?'':right+' of '+q.steps.length+' are in the right place.'+(tries>=2?' Here is the correct order.':' Click a step to take it out and try again.'));
  };
  reset.onclick=()=>{picked=[];draw()};draw();
}
function renderSpot(q,host,done){
  let tries=0;const box=document.createElement('div');box.className='spot';
  q.lines.forEach((l,i)=>{const b=document.createElement('button');b.className='spotline';b.textContent=l;b.onclick=()=>{
    tries++;const ok=i===q.bad;b.classList.add(ok?'good':'bad');if(!ok&&tries>=2)box.children[q.bad].classList.add('good');
    done(ok,ok?'':(tries>=2?'The mistake is highlighted.':'Not that line. Try another.'))};box.append(b)});
  host.append(box);
}
function thumb(g,label){
  const w=document.createElement('div'),svg=document.createElementNS(NS,'svg'),gg=document.createElementNS(NS,'g');w.className='thumb';
  svg.setAttribute('viewBox',g.vb);svg.setAttribute('role','img');svg.setAttribute('aria-label',label);svg.append(gg);w.append(svg);makeDrawer(gg).draw(g.items);return w;
}
function renderPredict(q,host,done){
  const p=predictOptions(q),before=document.createElement('div'),ask=document.createElement('p'),opts=document.createElement('div');
  before.className='predbefore';const lab=document.createElement('strong');lab.textContent=t('Now:');before.append(lab,thumb(p.before,'The history right now'));
  ask.className='predask';ask.append(t('Then you run: '));const code=document.createElement('code');code.textContent=q.ask;ask.append(code);opts.className='predopts';
  p.options.forEach((o,i)=>{
    const b=document.createElement('button');b.className='predopt';b.append(t('Option ')+'ABCD'[i],thumb(o.graph,'Option '+'ABCD'[i]));
    b.onclick=()=>{const ok=i===p.answer;opts.querySelectorAll('.predopt').forEach(x=>x.classList.remove('good','bad'));b.classList.add(ok?'good':'bad');done(ok,ok?'':'Look at where the branch labels and the commits ended up.')};opts.append(b);
  });
  host.append(before,ask,opts);
}
const RENDER={choice:renderChoice,order:renderOrder,spot:renderSpot,predict:renderPredict};
export function renderQuestion(q,host,done){host.textContent='';RENDER[q.type](q,host,done)}
const verdict=(q,ok,msg)=>ok?t('Correct. ')+q.why:t('Not quite. ')+(q.type==='choice'?q.why:msg||'');

// ---- the quick check on a lesson page ----
let st=null;
export function startLessonQuiz(lesson){st={lesson,i:0,solved:new Set()};showQuestion()}
function nextIndex(){const n=st.lesson.quiz.length;for(let k=1;k<=n;k++){const j=(st.i+k)%n;if(!st.solved.has(j))return j}return -1}
function showQuestion(){
  const {lesson,i}=st,q=L10(lesson).question(i),n=lesson.quiz.length;
  $('qn').textContent=n>1?t('({i} of {n})',{i:i+1,n}):'';$('qq').textContent=q.q;$('qf').textContent='';$('qf').className='';$('qnext').hidden=true;
  renderQuestion(q,$('qo'),(ok,msg)=>{
    $('qf').className=ok?'ok':'bad';$('qf').textContent=verdict(q,ok,msg);
    if(!ok){addMiss(lesson.id,i);return}
    st.solved.add(i);clearMiss(lesson.id,i);
    if(st.solved.size===n)markDone(lesson.id);else $('qnext').hidden=false;
  });
}
// ---- the review dialog ----
let rvCur=null;
function showReview(){
  const d=$('review'),host=$('rv-o');$('rv-f').textContent='';$('rv-next').hidden=true;
  if(!misses.length){$('rv-info').textContent='';$('rv-lesson').textContent=t('All caught up');$('rv-q').textContent=t('You have no missed questions. Nice work.');host.textContent='';$('rv-skip').hidden=true;return}
  $('rv-skip').hidden=false;rvCur=misses[0];const l=LESSONS.find(x=>x.id===rvCur.l),q=L10(l).question(rvCur.i);
  $('rv-info').textContent=t('{n} left to review',{n:misses.length});$('rv-lesson').textContent=L10(l).title;$('rv-q').textContent=q.q;
  renderQuestion(q,host,(ok,msg)=>{
    $('rv-f').className=ok?'ok':'bad';$('rv-f').textContent=verdict(q,ok,msg);
    if(ok){clearMiss(rvCur.l,rvCur.i);$('rv-next').hidden=false;$('rv-next').textContent=misses.length?t('Next \u2192'):t('Done')}
  });
}
export function initReview(){
  refreshReview();
  $('review-btn').onclick=()=>{showReview();$('review').showModal()};
  $('rv-close').onclick=()=>$('review').close();
  $('rv-skip').onclick=()=>{misses.push(misses.shift());saveMisses();showReview()};
  $('rv-next').onclick=()=>{misses.length?showReview():$('review').close()};
  $('review').addEventListener('click',e=>{if(e.target===$('review'))$('review').close()});
  $('qnext').onclick=()=>{const j=nextIndex();if(j>=0){st.i=j;showQuestion()}};
}
