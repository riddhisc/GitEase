// The rescue wizard: the tree is well formed, every piece of advice works in the Sandbox engine, and its safety labels are honest.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUESTIONS,FIXES,START} from '../lessons/rescue.js';
import {LESSONS} from '../lessons/index.js';
import {CHALLENGES} from '../lessons/challenges.js';
import {SCRIPTS} from '../lessons/presets.js';
import {buildPreset} from '../lessons/presets.js';
import {run,riskOf,tokenize} from '../engine/git/shell.js';

const RISKS=['Safe','Rewrites history','Destructive'];

test('tree: every option points at a real question or fix, and everything is reachable from the start',()=>{
  const seen=new Set(),walk=id=>{
    assert.ok(QUESTIONS[id]||FIXES[id],`dangling target "${id}"`);
    if(seen.has(id))return;seen.add(id);
    if(QUESTIONS[id]){assert.ok(QUESTIONS[id].opts.length>=2,id);for(const [label,to] of QUESTIONS[id].opts){assert.ok(label.length>3,id);walk(to)}}
  };
  walk(START);
  assert.deepEqual([...seen].sort(),[...Object.keys(QUESTIONS),...Object.keys(FIXES)].sort(),'unreachable questions or fixes');
  assert.ok(!Object.keys(QUESTIONS).some(k=>FIXES[k]),'a name is used for both a question and a fix');
});
test('fixes: complete, with valid safety labels and real lesson / sandbox targets',()=>{
  const lessons=new Set(LESSONS.map(l=>l.id)),ch=new Set(CHALLENGES.map(c=>c.id));
  for(const [id,f] of Object.entries(FIXES)){
    assert.ok(f.title&&f.summary&&f.steps.length,id);
    for(const [cmd,risk,note] of f.steps){assert.ok(cmd&&note,id);assert.ok(RISKS.includes(risk),`${id}: ${risk}`)}
    if(f.lesson)assert.ok(lessons.has(f.lesson),`${id}: unknown lesson ${f.lesson}`);
    if(f.sandbox){const [k,v]=f.sandbox.split(':');assert.ok(k==='ch'?ch.has(v):!!SCRIPTS[v],`${id}: bad sandbox target ${f.sandbox}`)}
    assert.ok(f.rehearse&&SCRIPTS[f.rehearse.preset]&&f.rehearse.cmds.length&&typeof f.rehearse.verify==='function',`${id}: needs a rehearsal`);
  }
});
test('safety labels shown in the wizard match what the engine says for the same command',()=>{
  for(const [id,f] of Object.entries(FIXES)){
    const r=buildPreset(f.rehearse.preset);
    for(const [cmd,risk] of f.steps){
      if(!/^(git|echo) /.test(cmd))continue;                                        // instructions like "(on the service) revoke the key"
      const toks=tokenize(cmd.replace(/<[^>]+>/g,'x')).map(t=>t.v);
      const argv=toks[0]==='git'?toks.slice(1):null,have=argv?riskOf(r,argv):(/>>/.test(cmd)?'Safe':'Destructive');
      assert.equal(risk,have,`${id}: "${cmd}" is labelled ${risk} but the engine says ${have}`);
    }
  }
});
for(const [id,f] of Object.entries(FIXES)){
  test(`rehearsal "${id}": the advice runs without errors and fixes the repo`,()=>{
    const r=buildPreset(f.rehearse.preset);
    assert.ok(!f.rehearse.verify(r),'the repo must be broken before the fix');
    for(const c of f.rehearse.cmds){const x=run(r,c);assert.equal(x.err,undefined,`${c} -> ${x.err}`)}
    assert.ok(f.rehearse.verify(r),'the repo should be fixed afterwards');
  });
}
