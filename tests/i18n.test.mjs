// Hindi (beta) overlay: structure must match the English data, keys must really exist in the page or code, nothing may be blank.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {HI} from '../i18n/hi.js';
import {HI_LESSONS,HI_WIZARD} from '../i18n/hi-content.js';
import {QUESTIONS,FIXES} from '../lessons/rescue.js';
import {LESSONS} from '../lessons/index.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html'),code=readdirSync(new URL('../ui',import.meta.url)).map(f=>read('ui/'+f)).join('\n')+read('lessons/progress-data.js');
const esc=k=>k.replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));

// Lessons added after the Hindi review began. They show in English (the overlay falls back) until a native reader has
// checked the Hindi for them. Remove an id from this list when its Hindi is added; the test insists on that.
const ENGLISH_ONLY=new Set(['bisect','signing-commits','git-lfs','squash-commits','fast-forward-merge','git-clean','undo-merge']);

test('interface strings: every key is real text in the page or the code, and every translation is filled in',()=>{
  for(const [k,v] of Object.entries(HI)){
    assert.ok(typeof v==='string'&&v.trim().length>0&&v!==k,`translation for "${k}" is empty or unchanged`);
    assert.ok(html.includes(k)||code.includes(k)||code.includes(esc(k)),`"${k}" is not used anywhere, so it can never be shown`);
    for(const ph of k.match(/\{[a-z]+\}/g)||[])assert.ok(v.includes(ph),`"${k}": the placeholder ${ph} is missing in the translation`);
  }
});
test('wizard overlay matches the wizard: same questions, same number of answers, only real fixes',()=>{
  for(const [id,q] of Object.entries(HI_WIZARD.questions)){assert.ok(QUESTIONS[id],`unknown question ${id}`);assert.equal(q.opts.length,QUESTIONS[id].opts.length,`${id}: answer count differs`);assert.ok(q.q&&q.opts.every(Boolean))}
  for(const [id,f] of Object.entries(HI_WIZARD.fixes)){
    assert.ok(FIXES[id],`unknown fix ${id}`);assert.ok(f.title&&f.summary);
    if(f.warn)assert.ok(FIXES[id].warn,`${id}: a translated warning needs an English one`);if(f.alt)assert.ok(FIXES[id].alt,`${id}: a translated alt needs an English one`);
    if(FIXES[id].warn&&!f.warn)assert.fail(`${id}: has an English warning but no Hindi one`);
  }
  assert.equal(Object.keys(HI_WIZARD.questions).length,Object.keys(QUESTIONS).length,'every wizard question is translated');
  assert.equal(Object.keys(HI_WIZARD.fixes).length,Object.keys(FIXES).length,'every wizard fix is translated');
});
test('lesson overlay matches the lesson: one caption per step, same answer count',()=>{
  for(const [id,o] of Object.entries(HI_LESSONS)){
    const l=LESSONS.find(x=>x.id===id);assert.ok(l,`unknown lesson ${id}`);
    assert.equal(o.caps.length,l.steps.length,`${id}: ${o.caps.length} captions for ${l.steps.length} steps`);
    assert.equal(o.q.opts.length,l.quiz[0].opts.length);assert.ok(o.title&&o.q.q&&o.q.why&&o.caps.every(Boolean),id);
  }
});
test('commands and code are never translated: Hindi text keeps git commands exactly as in English',()=>{
  for(const [id,f] of Object.entries(HI_WIZARD.fixes)){const en=FIXES[id];for(const field of ['warn','alt']){if(!f[field])continue;const cmds=(en[field].match(/git [a-z-]+/g)||[]);for(const c of cmds)assert.ok(f[field].includes(c),`${id}.${field}: "${c}" must stay in English`)}}
});
test('how much is translated (kept visible, not hidden)',()=>{
  const total=Object.keys(QUESTIONS).length+Object.keys(FIXES).length,done=Object.keys(HI_WIZARD.questions).length+Object.keys(HI_WIZARD.fixes).length;
  console.log(`# Hindi: ${Object.keys(HI).length} interface strings, wizard ${done}/${total}, lessons ${Object.keys(HI_LESSONS).length}/${LESSONS.length}`);
  assert.ok(done===total);
});
test('badges, sidebar groups and every wizard step note have Hindi text',async()=>{
  const {HI_BADGES,HI_GROUPS}=await import('../i18n/hi-content.js'),{BADGES}=await import('../lessons/progress-data.js');
  assert.deepEqual(Object.keys(HI_BADGES).sort(),BADGES.map(b=>b.id).sort());
  for(const l of LESSONS)if(!ENGLISH_ONLY.has(l.id))assert.ok(HI_GROUPS[l.group],`group ${l.group}`);
  for(const f of Object.values(FIXES))for(const [cmd,,note] of f.steps){assert.ok(HI_WIZARD.notes[note],`note: ${note}`);if(cmd.startsWith('('))assert.ok(HI_WIZARD.notes[cmd],cmd)}
});
test('every lesson has a Hindi title, captions and first question, with commands, flags and code unchanged',()=>{
  const code=/git [a-z][a-z-]*|(?<![\w-])--?[a-z][a-z-]*(?![\w-])|HEAD(?:@\{\d+\}|~\d+)?|\$\{\{[^}]*\}\}|\b(?:on|runs-on|env):|[\w.-]*\.(?:txt|log|env|html|patch|gitignore)\b|v1\.0/g;
  const keeps=(en,hi,where)=>{for(const c of en.match(code)||[])assert.ok(hi.includes(c),`${where}: "${c}" must stay in English`)};
  for(const l of LESSONS){
    if(ENGLISH_ONLY.has(l.id)){assert.equal(HI_LESSONS[l.id],undefined,`${l.id} now has Hindi: remove it from ENGLISH_ONLY`);continue}
    const o=HI_LESSONS[l.id];assert.ok(o,`lesson ${l.id} has no Hindi`);
    l.steps.forEach((s,i)=>keeps(s.c,o.caps[i],`${l.id} caption ${i}`));
    keeps(l.quiz[0].q,o.q.q,`${l.id} question`);keeps(l.quiz[0].why,o.q.why,`${l.id} why`);
    l.quiz[0].opts.forEach((opt,i)=>{if(/^git /.test(opt))assert.equal(o.q.opts[i],opt,`${l.id} option ${i}`)});
  }
});
test('TRANSLATION_REVIEW.md lists every Hindi string (run docs/make-translation-review.mjs after changing one)',async()=>{
  const sheet=read('TRANSLATION_REVIEW.md'),content=await import('../i18n/hi-content.js'),missing=[];
  const walk=v=>{if(typeof v==='string'){if(/[\u0900-\u097F]/.test(v)&&!sheet.includes(v))missing.push(v)}else Object.values(v).forEach(walk)};
  walk(HI);walk({...content});
  assert.deepEqual(missing,[]);
});
