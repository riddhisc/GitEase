// Scene renderer: draws one lesson step into the player as a commit diagram (SVG),
// a two-box view, or a job pipeline. Elements are keyed so they animate between steps.
import {$} from '../ui/dom.js';
const NS='http://www.w3.org/2000/svg',mk=(n)=>document.createElementNS(NS,n);
function build(it){const g=mk(it.t=='e'?'line':it.t=='x'?'text':'g');
 if(it.t=='n'){g.append(mk('circle'),mk('text'));g.firstChild.setAttribute('r',13);g.lastChild.setAttribute('y',4);g.lastChild.textContent=(it.l||it.id).replace("'",'’')}
 if(it.t=='p'){g.append(mk('rect'),mk('text'));g.lastChild.setAttribute('y',4)}
 return g}
function upd(el,it,nodes,on){let c='el '+it.t+' ';
 if(it.t=='n'){c+='nd '+it.c;el.style.transform=`translate(${it.x}px,${it.y}px)`}
 else if(it.t=='p'){const w=Math.max(30,it.txt.length*6.6+14),[r,t]=el.children;r.setAttribute('x',-w/2);r.setAttribute('y',-8);r.setAttribute('width',w);r.setAttribute('height',16);r.setAttribute('rx',8);t.textContent=it.txt;c+='pl '+it.c;el.style.transform=`translate(${it.x}px,${it.y}px)`}
 else if(it.t=='x'){c+='tx '+it.c;el.textContent=it.txt;el.style.transform=`translate(${it.x}px,${it.y}px)`}
 else{const a=nodes[it.a],b=nodes[it.b];c+='ed'+(it.d?' dash':'');if(a&&b){if(/\bd\b/.test(a.c+' '+b.c))c+=' dim';el.setAttribute('x1',a.x);el.setAttribute('y1',a.y);el.setAttribute('x2',b.x);el.setAttribute('y2',b.y)}else on=false}
 el.setAttribute('class',c+(on?' on':''))}
// A drawer keeps its own element map, so the lesson player and the sandbox graph animate independently.
export function makeDrawer(lay){
 const els={};
 return {
  draw(items){const nodes={},seen={};items.forEach(i=>{if(i.t=='n')nodes[i.k]=i});
   items.forEach(it=>{let el=els[it.k];if(!el){el=els[it.k]=build(it);upd(el,it,nodes,false);lay.appendChild(el);el.getBoundingClientRect()}upd(el,it,nodes,true);seen[it.k]=1});
   for(const k in els)if(!seen[k])els[k].classList.remove('on')},
  reset(){lay.textContent='';for(const k in els)delete els[k]}};
}
const lesson=makeDrawer($('lay')),draw=lesson.draw;
const escH=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function boxes(b,h,e,m){const st=!h;h=h||['working tree','stash'];e=e||['clean','empty'];const f=a=>a.map(x=>`<div class="f"><i>${m||'M'}</i>${escH(x)}</div>`).join('');
 $('bx').innerHTML=`<div class="box"><h3>${h[0]}</h3><div class="bc">${b[0].length?f(b[0]):`<span class="ok">${e[0]}</span>`}</div></div><div class="box"><h3>${h[1]}</h3><div class="bc">${b[1].length?(st?'<small>stash@{0}</small>':'')+f(b[1]):`<small>${e[1]}</small>`}</div></div>`}
function pipe(p,t){$('bx').innerHTML='<div class="pl2">'+(t?`<div class="trg">${escH(t)}</div>`:'')+p.map(j=>`<div class="jb ${j[1]}"><span class="ic">${{ok:'\u2713',bad:'\u2717',run:'\u25cf',skip:'\u2013',wait:'\u25cb'}[j[1]]}</span><b>${escH(j[0])}</b><small>${escH(j[2]||'')}</small></div>`).join('')+'</div>'}

// Clear the diagram (used when a new lesson loads).
export function resetScene(){lesson.reset()}

// Show a step's scene: step.b = boxes, step.p = pipeline, otherwise step.s = diagram items.
export function renderScene(s){
 if(s.b||s.p){$('svg').style.display='none';$('bx').style.display='flex';if(s.b)boxes(s.b,s.h,s.e,s.m);else pipe(s.p,s.t)}
 else{$('svg').style.display='';$('bx').style.display='none';$('bx').textContent='';draw(s.s)}}
