import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onboardState} from '../lessons/onboarding.js';

const state=saved=>onboardState(k=>saved[k]??null);
test('a first visit shows the card, and it stays until dismissed',()=>{
  assert.equal(state({}),'show');
  assert.equal(state({'ge-onboard':'show','ge-last':'first-repo'}),'show');
});
test('dismissed is for good, and returning users are not treated as new',()=>{
  assert.equal(state({'ge-onboard':'done'}),'done');
  for(const k of ['ge','ge-last','ge-theme','ge-lang'])assert.equal(state({[k]:'x'}),'done',k);
});
test('the card links to Level 0, the Sandbox and the Finder, and is decided before the lesson player starts',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
  const card=read('index.html').match(/<aside class="card onboard"[\s\S]*?<\/aside>/)[0];
  for(const h of ['#first-repo','#sandbox','#finder'])assert.ok(card.includes(`href="${h}"`),h);
  assert.match(card,/id="onboard-close"/);
  const main=read('ui/main.js');assert.ok(main.indexOf('initOnboard();')<main.indexOf('bindPlayerControls();'));
});
