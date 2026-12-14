// Quick-check questions: every type is well formed, and "predict the graph" options are real, distinct engine results.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS} from '../lessons/index.js';
import {EXTRA} from '../lessons/quizzes.js';
import {predictOptions,seededShuffle,shuffledSteps,signature} from '../lessons/predict.js';

const isStr=v=>typeof v==='string'&&v.length>0;
const all=LESSONS.flatMap(l=>l.quiz.map((q,i)=>({l,q,i})));

test('every lesson has a first multiple-choice question, and extras only name real lessons',()=>{
  for(const l of LESSONS){assert.ok(l.quiz.length>=1,l.id);assert.equal(l.quiz[0].type,'choice')}
  for(const id of Object.keys(EXTRA))assert.ok(LESSONS.some(l=>l.id===id),`extra questions for unknown lesson ${id}`);
});
test('all question types are complete and answerable',()=>{
  for(const {l,q,i} of all){
    const at=`${l.id}#${i+1}`;assert.ok(['choice','order','spot','predict'].includes(q.type),at);assert.ok(isStr(q.q)&&isStr(q.why),at);
    if(q.type==='choice'){assert.ok(q.opts.length>=2&&Number.isInteger(q.ok)&&q.ok>=0&&q.ok<q.opts.length,at)}
    if(q.type==='order'){assert.ok(q.steps.length>=3&&new Set(q.steps).size===q.steps.length,at);const s=shuffledSteps(q);assert.deepEqual([...s].sort(),[...q.steps].sort());assert.notDeepEqual(s,q.steps,`${at}: shuffle must not give the answer away`)}
    if(q.type==='spot'){assert.ok(q.lines.length>=3&&Number.isInteger(q.bad)&&q.bad>=0&&q.bad<q.lines.length,at)}
  }
});
test('there are richer questions of every kind',()=>{
  const kinds=new Set(all.map(x=>x.q.type));for(const k of ['choice','order','spot','predict'])assert.ok(kinds.has(k),k);
});
for(const {l,q,i} of all.filter(x=>x.q.type==='predict')){
  test(`predict "${l.id}#${i+1}": options come from the engine, run cleanly and look different`,()=>{
    const p=predictOptions(q);
    assert.ok(p.options.length>=3);assert.ok(p.answer>=0&&p.options[p.answer].correct&&p.options[p.answer].cmd===q.ask);
    for(const o of p.options)assert.equal(o.err,undefined,`${o.cmd} -> ${o.err}`);
    assert.equal(new Set(p.options.map(o=>signature(o.graph))).size,p.options.length,'two options draw the same graph');
    assert.notEqual(signature(p.before),signature(p.options[p.answer].graph),'the command must change the picture');
  });
}
test('seededShuffle is deterministic and a permutation',()=>{
  const a=[1,2,3,4,5,6];assert.deepEqual(seededShuffle(a,'x'),seededShuffle(a,'x'));assert.deepEqual([...seededShuffle(a,'x')].sort(),a);assert.notDeepEqual(seededShuffle(a,'x'),seededShuffle(a,'y'));
});
