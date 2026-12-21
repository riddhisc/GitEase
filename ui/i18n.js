// Language support. English is the source; Hindi (beta) is an overlay. Switching language reloads the page.
// t("English text") looks the text up; anything without a translation stays English, so nothing is ever blank.
import {HI} from '../i18n/hi.js';
import {HI_LESSONS,HI_WIZARD,HI_BADGES,HI_GROUPS} from '../i18n/hi-content.js';

let LANG='en';try{LANG=localStorage.getItem('ge-lang')==='hi'?'hi':'en'}catch(e){}
export const lang=()=>LANG;
export function t(s,vars){
  let o=(LANG==='hi'&&HI[s])||s;
  if(vars)for(const k in vars)o=o.split('{'+k+'}').join(vars[k]);
  return o;
}
// A lesson's text in the current language (title, subtitle, notes, captions, first quiz question), falling back to English.
export function L10(l){
  const o=LANG==='hi'?HI_LESSONS[l.id]:null;
  return {title:(o&&o.title)||l.title,sub:(o&&o.sub)||l.sub,when:(o&&o.when)||l.when,mist:(o&&o.mist)||l.mist,
    cap:i=>(o&&o.caps&&o.caps[i])||l.steps[i].c,
    question:i=>{const q=l.quiz[i];return o&&i===0&&o.q?{...q,q:o.q.q,opts:o.q.opts,why:o.q.why}:q}};
}
export const wizQuestion=id=>LANG==='hi'?(HI_WIZARD.questions[id]||{}):{};
export const wizFix=id=>LANG==='hi'?(HI_WIZARD.fixes[id]||{}):{};

export const wizNote=s=>(LANG==='hi'&&HI_WIZARD.notes[s])||s;
export const badgeText=b=>(LANG==='hi'&&HI_BADGES[b.id])||b;
export const groupName=g=>(LANG==='hi'&&HI_GROUPS[g])||g;

// Translate the static page text (text nodes and a few attributes) once, at start-up.
export function applyStatic(root=document.body){
  if(LANG!=='hi')return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);
  for(const n of nodes){const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(n.nodeValue);if(m[2]&&HI[m[2]])n.nodeValue=m[1]+HI[m[2]]+m[3]}
  for(const e of root.querySelectorAll('[aria-label],[placeholder],[title]'))for(const a of ['aria-label','placeholder','title']){const v=e.getAttribute(a);if(v&&HI[v])e.setAttribute(a,HI[v])}
}
export function initLang(){
  document.documentElement.lang=LANG==='hi'?'hi':'en';
  const sel=document.getElementById('lang');sel.value=LANG;
  sel.onchange=()=>{try{localStorage.setItem('ge-lang',sel.value)}catch(e){}location.reload()};
  applyStatic();
  if(LANG==='hi'){const f=document.querySelector('.foot');if(f){const p=document.createElement('span');p.textContent=' '+HI['Hindi is a beta translation and still needs review by a native reader. Commands and code stay in English.'];f.append(p)}}
}
