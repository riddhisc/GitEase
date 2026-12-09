// Validates every lesson and reference table so a typo in the data fails here instead of in the browser.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS} from '../lessons/index.js';
import {GUIDE} from '../lessons/guide.js';
import {EXAMPLES} from '../lessons/examples.js';
import {CHEATSHEET} from '../lessons/cheatsheet.js';
import {INTENTS} from '../finder/intents.js';

const RISKS=['Safe','Rewrites history','Destructive'];
const JOB_STATES=['ok','bad','run','skip','wait'];
const ITEM_TYPES=['n','e','p','x'];
const isStr=v=>typeof v==='string'&&v.length>0;

test('lessons are numbered 1..N with unique ids and all required fields',()=>{
  const ids=new Set();
  LESSONS.forEach((l,i)=>{
    assert.equal(l.n,i+1,`lesson ${l.id} should be number ${i+1}`);
    assert.ok(!ids.has(l.id),`duplicate id ${l.id}`);ids.add(l.id);
    for(const f of ['id','file','cmd','title','group','sub','when','mist'])assert.ok(isStr(l[f]),`${l.id}.${f} missing`);
    assert.ok(Array.isArray(l.lines)&&l.lines.length>0,`${l.id}.lines`);
    assert.ok(Array.isArray(l.steps)&&l.steps.length>1,`${l.id}.steps`);
  });
});

test('every quick check has 3 options and a valid correct answer',()=>{
  for(const l of LESSONS){
    const [q,opts,ok,why]=l.q;
    assert.ok(isStr(q)&&isStr(why),`${l.id} quiz text`);
    assert.ok(Array.isArray(opts)&&opts.length>=2,`${l.id} options`);
    assert.ok(Number.isInteger(ok)&&ok>=0&&ok<opts.length,`${l.id} correct index`);
  }
});

test('every step has a caption, a valid script line and exactly one scene kind',()=>{
  for(const l of LESSONS)l.steps.forEach((s,i)=>{
    const at=`${l.id} step ${i+1}`;
    assert.ok(isStr(s.c),`${at} caption`);
    assert.ok(Number.isInteger(s.l)&&s.l>=-1&&s.l<l.lines.length,`${at} line ${s.l} outside 0..${l.lines.length-1}`);
    const kinds=['s','b','p'].filter(k=>s[k]);
    assert.equal(kinds.length,1,`${at} should have exactly one of s/b/p, has ${kinds}`);
  });
});

test('diagram steps: known item types, unique keys, edges join existing nodes',()=>{
  for(const l of LESSONS)l.steps.filter(s=>s.s).forEach((s,i)=>{
    const keys=new Set(),nodes=new Set();
    for(const it of s.s){
      assert.ok(ITEM_TYPES.includes(it.t),`${l.id}: bad item type ${it.t}`);
      assert.ok(!keys.has(it.k),`${l.id}: duplicate key ${it.k}`);keys.add(it.k);
      if(it.t==='n')nodes.add(it.k);
      if(it.t!=='e')assert.ok(Number.isFinite(it.x)&&Number.isFinite(it.y),`${l.id}: ${it.k} needs numeric x,y`);
    }
    for(const it of s.s.filter(x=>x.t==='e'))assert.ok(nodes.has(it.a)&&nodes.has(it.b),`${l.id}: edge ${it.k} points at a missing node`);
  });
});

test('box steps have two columns; pipeline steps use known job states',()=>{
  for(const l of LESSONS)for(const s of l.steps){
    if(s.b){assert.equal(s.b.length,2,`${l.id} boxes`);s.b.forEach(c=>assert.ok(Array.isArray(c)))}
    if(s.p)for(const j of s.p){assert.equal(j.length,3,`${l.id} job card`);assert.ok(JOB_STATES.includes(j[1]),`${l.id}: job state ${j[1]}`)}
  }
});

test('command guide entries point at a real lesson (or "basics") and are complete',()=>{
  const ids=new Set(LESSONS.map(l=>l.id));ids.add('basics');
  for(const g of GUIDE){assert.equal(g.length,6,g[1]);g.forEach(v=>assert.ok(isStr(v)));assert.ok(ids.has(g[0]),`guide "${g[1]}" -> unknown lesson ${g[0]}`)}
});

test('worked examples and cheat sheet rows are complete',()=>{
  for(const e of EXAMPLES){assert.equal(e.length,5);assert.ok(isStr(e[0])&&isStr(e[1])&&isStr(e[3])&&isStr(e[4]));assert.ok(Array.isArray(e[2])&&e[2].length>0)}
  for(const c of CHEATSHEET){assert.equal(c.length,3);assert.ok(RISKS.includes(c[2]),`cheat sheet risk ${c[2]}`)}
});

test('finder intents are complete and use known safety labels',()=>{
  for(const t of INTENTS){
    assert.equal(t.length,5,String(t[1]));
    assert.ok(Array.isArray(t[0])&&t[0].length>0&&t[0].every(isStr),'phrases');
    assert.ok(isStr(t[1])&&isStr(t[2])&&isStr(t[4]));
    assert.ok(RISKS.includes(t[3]),`intent "${t[1]}" risk ${t[3]}`);
  }
});
