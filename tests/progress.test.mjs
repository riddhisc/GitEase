import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BADGES,earned,emptyState,serialize,parseImport,MAX_IMPORT} from '../lessons/progress-data.js';
import {LESSONS} from '../lessons/index.js';
import {CHALLENGES} from '../lessons/challenges.js';

const known={lessons:new Set(LESSONS.map(l=>l.id)),challenges:new Set(CHALLENGES.map(c=>c.id)),quizLen:Object.fromEntries(LESSONS.map(l=>[l.id,l.quiz.length]))};
const ctx={lessonCount:LESSONS.length,challengeCount:CHALLENGES.length};
const good=()=>({...emptyState(),lessons:['first-repo','branching'],challenges:['tag-release'],misses:[{l:'branching',i:1}],finder:['how do i x'],theme:'dark',lang:'hi',last:'branching',rescued:true});

test('badges: ids are unique, every badge names real lessons, and nothing is earned from nothing',()=>{
  assert.equal(new Set(BADGES.map(b=>b.id)).size,BADGES.length);assert.ok(BADGES.length>=8);
  assert.deepEqual(earned(emptyState(),ctx),[]);
  const ids=BADGES.flatMap(b=>(b.ok.toString().match(/'[a-z-]+'/g)||[]).map(x=>x.slice(1,-1))).filter(x=>!['first-repo'].includes(x)||true);
  for(const id of ids)assert.ok(known.lessons.has(id)||known.challenges.has(id),`badge refers to unknown lesson ${id}`);
});
test('badges are earned by the right progress',()=>{
  const s={...emptyState(),lessons:['first-repo']};assert.deepEqual(earned(s,ctx),['first-steps']);
  assert.ok(earned({...emptyState(),lessons:['branching','merge-vs-rebase','merge-conflicts']},ctx).includes('branch-boss'));
  assert.ok(!earned({...emptyState(),lessons:['branching','merge-vs-rebase']},ctx).includes('branch-boss'));
  const seven={...emptyState(),challenges:CHALLENGES.slice(0,7).map(c=>c.id)};assert.ok(earned(seven,ctx).includes('sandbox-pro')&&!earned(seven,ctx).includes('sandbox-master'));
  const everything={...emptyState(),lessons:LESSONS.map(l=>l.id),challenges:CHALLENGES.map(c=>c.id),rescued:true};assert.equal(earned(everything,ctx).length,BADGES.length);
});
test('export then import gives back the same progress',()=>{
  const r=parseImport(serialize(good(),new Date('2026-12-01T00:00:00Z')),known);assert.ok(r.ok);assert.deepEqual(r.state,good());assert.equal(r.dropped,0);
  assert.match(serialize(good(),new Date('2026-12-01T00:00:00Z')),/"exported": "2026-12-01T00:00:00.000Z"/);
});
test('import refuses things that are not a progress file, with a clear reason',()=>{
  const bad=[['',/empty/],['   ',/empty/],['not json',/not valid JSON/],['[]',/does not look/],['null',/does not look/],['{"app":"other","version":1}',/does not look/],['{"app":"gitease","version":2}',/different version/],['x'.repeat(MAX_IMPORT+1),/too big/]];
  for(const [t,re] of bad){const r=parseImport(t,known);assert.equal(r.ok,false,t.slice(0,20));assert.match(r.error,re)}
  assert.equal(parseImport(undefined,known).ok,false);assert.equal(parseImport(42,known).ok,false);
});
test('import ignores unknown ids and malformed entries instead of trusting them, and counts them',()=>{
  const j={app:'gitease',version:1,lessons:['first-repo','first-repo','nope',7,{a:1}],challenges:['tag-release','__proto__','constructor'],misses:[{l:'branching',i:0},{l:'branching',i:0},{l:'branching',i:99},{l:'__proto__',i:0},{l:'nope',i:0},'x',null,{l:'branching',i:'1'}],
    finder:['ok',5,''],theme:'purple',lang:'fr',last:'nope',rescued:'yes'};
  const r=parseImport(JSON.stringify(j),known);assert.ok(r.ok);
  assert.deepEqual(r.state.lessons,['first-repo']);assert.deepEqual(r.state.challenges,['tag-release']);assert.deepEqual(r.state.misses,[{l:'branching',i:0}]);
  assert.deepEqual(r.state.finder,['ok']);assert.equal(r.state.theme,null);assert.equal(r.state.lang,null);assert.equal(r.state.last,null);assert.equal(r.state.rescued,false);
  assert.ok(r.dropped>=8,'dropped entries are reported: '+r.dropped);
  assert.equal({}.polluted,undefined);assert.equal(Object.prototype.hasOwnProperty.call(r.state,'__proto__'),false);
});
test('a __proto__ key in the file cannot change how the app behaves',()=>{
  const r=parseImport('{"app":"gitease","version":1,"__proto__":{"lessons":["x"]},"lessons":["first-repo"]}',known);assert.ok(r.ok);assert.deepEqual(r.state.lessons,['first-repo']);assert.equal(({}).lessons,undefined);
});
