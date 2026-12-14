// Helpers for the richer quick-checks. Pure, no DOM.
// "Predict the graph" questions are computed by the real Sandbox engine, so the right answer is always correct and the wrong
// answers are what really happens with a plausible wrong command.
import {buildPreset} from './presets.js';
import {run} from '../engine/git/shell.js';
import {buildGraph} from '../engine/git/graph.js';

const hashStr=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};

// Same input, same order every time (so tests are stable and a learner always sees the same question the same way).
export function seededShuffle(arr,seed){
  const a=[...arr];let s=hashStr(seed)||1;
  for(let i=a.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
// Shuffled commands for an "order" question; never returns the already-correct order.
export function shuffledSteps(q){
  let a=seededShuffle(q.steps,q.q);
  if(a.every((x,i)=>x===q.steps[i]))a=[...a.slice(1),a[0]];
  return a;
}
const graphAfter=(q,cmd)=>{const r=buildPreset(q.preset);for(const c of q.setup||[])run(r,c);let err;if(cmd){const x=run(r,cmd);err=x.err}return {graph:buildGraph(r),err}};

// -> {before, options:[{cmd,correct,graph}], answer} for a predict question.
export function predictOptions(q){
  const before=graphAfter(q,null).graph;
  const all=[q.ask,...q.decoys].map((cmd,i)=>{const g=graphAfter(q,cmd);return {cmd,correct:i===0,graph:g.graph,err:g.err}});
  const options=seededShuffle(all,q.q);
  return {before,options,answer:options.findIndex(o=>o.correct)};
}
export const signature=g=>JSON.stringify(g.items.map(i=>[i.t,i.k,i.x,i.y,i.c,i.txt]));
