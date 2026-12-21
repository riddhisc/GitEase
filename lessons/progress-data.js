// Progress data: badges, and safe export / import of a progress file. Pure functions with no DOM, so they can be tested directly.
// A state is {lessons:[ids passed], challenges:[ids solved], misses:[{l,i}], finder:[questions], theme, lang, last, rescued}.
import {cleanMisses} from '../finder/misses.js';

export const MAX_IMPORT=200000;                       // a real progress file is a few KB; refuse anything huge
export const emptyState=()=>({lessons:[],challenges:[],misses:[],finder:[],theme:null,lang:null,last:null,rescued:false});

const has=(s,...ids)=>ids.every(i=>s.lessons.includes(i));
export const BADGES=[
  {id:'first-steps',icon:'\u{1F331}',title:'First steps',desc:'Pass "Your First Repository".',ok:s=>has(s,'first-repo')},
  {id:'branch-boss',icon:'\u{1F33F}',title:'Branch boss',desc:'Pass Branching, Merge vs Rebase and Merge Conflicts.',ok:s=>has(s,'branching','merge-vs-rebase','merge-conflicts')},
  {id:'undo-expert',icon:'\u21A9\uFE0F',title:'Undo expert',desc:'Pass Reset vs Revert and Recover with the Reflog.',ok:s=>has(s,'reset-vs-revert','reflog-recovery')},
  {id:'pipeline-pilot',icon:'\u{1F680}',title:'Pipeline pilot',desc:'Pass CI, The Workflow File and Deploy with GitHub Pages.',ok:s=>has(s,'ci-checks','workflow-file','pages-deploy')},
  {id:'safety-first',icon:'\u{1F6E1}\uFE0F',title:'Safety first',desc:'Pass .gitignore, Branch Protection and Secrets in Workflows.',ok:s=>has(s,'gitignore','branch-protection','secrets-in-workflows')},
  {id:'sandbox-starter',icon:'\u2328\uFE0F',title:'Sandbox starter',desc:'Solve your first Sandbox challenge.',ok:s=>s.challenges.length>=1},
  {id:'sandbox-pro',icon:'\u{1F9EA}',title:'Sandbox pro',desc:'Solve 7 Sandbox challenges.',ok:s=>s.challenges.length>=7},
  {id:'sandbox-master',icon:'\u{1F3C6}',title:'Sandbox master',desc:'Solve every Sandbox challenge.',ok:(s,c)=>c.challengeCount>0&&s.challenges.length>=c.challengeCount},
  {id:'rescue-ranger',icon:'\u{1F198}',title:'Rescue ranger',desc:'Walk through the "I messed up" wizard to a fix.',ok:s=>s.rescued},
  {id:'git-ready',icon:'\u{1F393}',title:'Git ready',desc:'Pass every lesson.',ok:(s,c)=>c.lessonCount>0&&s.lessons.length>=c.lessonCount},
];
// ctx = {lessonCount, challengeCount}. Returns the ids of the badges earned.
export const earned=(s,ctx)=>BADGES.filter(b=>b.ok(s,ctx)).map(b=>b.id);

// ---- export / import ----
export function serialize(state,now=new Date()){
  const {lessons,challenges,misses,finder,theme,lang,last,rescued}=state;
  return JSON.stringify({app:'gitease',version:1,exported:now.toISOString(),lessons,challenges,misses,finder,theme,lang,last,rescued},null,2);
}
// known = {lessons:Set, challenges:Set, quizLen:{lessonId: number of questions}}
// -> {ok:true, state, dropped} (dropped = entries ignored because they are unknown or malformed) | {ok:false, error}
export function parseImport(text,known){
  const fail=error=>({ok:false,error});
  if(typeof text!=='string'||!text.trim())return fail('The file is empty.');
  if(text.length>MAX_IMPORT)return fail('The file is too big to be a GitEase progress file.');
  let j;try{j=JSON.parse(text)}catch(e){return fail('That file is not valid JSON.')}
  if(!j||typeof j!=='object'||Array.isArray(j)||j.app!=='gitease')return fail('That does not look like a GitEase progress file.');
  if(j.version!==1)return fail('This progress file comes from a different version of GitEase and cannot be read.');
  let dropped=0;
  const ids=(arr,set)=>{if(!Array.isArray(arr))return [];const u=[...new Set(arr.filter(x=>typeof x==='string'))],keep=u.filter(x=>set.has(x));dropped+=u.length-keep.length;return keep};
  const state={lessons:ids(j.lessons,known.lessons),challenges:ids(j.challenges,known.challenges),misses:[],finder:cleanMisses(j.finder),
    theme:j.theme==='light'||j.theme==='dark'?j.theme:null,lang:j.lang==='en'||j.lang==='hi'?j.lang:null,last:typeof j.last==='string'&&known.lessons.has(j.last)?j.last:null,rescued:j.rescued===true};
  if(Array.isArray(j.misses))for(const m of j.misses.slice(0,200)){
    const okm=m&&typeof m==='object'&&typeof m.l==='string'&&Object.hasOwn(known.quizLen,m.l)&&Number.isInteger(m.i)&&m.i>=0&&m.i<known.quizLen[m.l];
    if(okm&&!state.misses.some(x=>x.l===m.l&&x.i===m.i))state.misses.push({l:m.l,i:m.i});else dropped++;
  }
  return {ok:true,state,dropped};
}
