import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute,hashFor,commandSlug,VIEWS} from '../lessons/routes.js';
import {LESSONS} from '../lessons/index.js';
import {GUIDE} from '../lessons/guide.js';
import {CHALLENGES} from '../lessons/challenges.js';
import {PRESET_LABELS} from '../lessons/presets.js';

const known={lessons:new Set(LESSONS.map(l=>l.id)),challenges:new Set(CHALLENGES.map(c=>c.id)),presets:new Set(Object.keys(PRESET_LABELS)),commands:new Set(GUIDE.map(g=>commandSlug(g[1])))};
test('every lesson, challenge, practice repo and command has its own link, and they all round-trip',()=>{
  for(const l of LESSONS)assert.deepEqual(parseRoute(hashFor.lesson(l.id),known),{type:'lesson',id:l.id});
  for(const c of CHALLENGES){assert.deepEqual(parseRoute(hashFor.challenge(c.id),known),{type:'challenge',id:c.id});assert.equal(hashFor.scenario('ch:'+c.id),hashFor.challenge(c.id))}
  for(const p of Object.keys(PRESET_LABELS)){assert.deepEqual(parseRoute(hashFor.preset(p),known),{type:'preset',id:p});assert.equal(hashFor.scenario('free:'+p),hashFor.preset(p))}
  for(const g of GUIDE)assert.deepEqual(parseRoute(hashFor.command(g[1]),known),{type:'command',slug:commandSlug(g[1])});
  for(const v of VIEWS)assert.deepEqual(parseRoute(hashFor.view(v),known),{type:'view',view:v});
  assert.deepEqual(parseRoute(hashFor.rescue(),known),{type:'rescue'});
});
test('command links are unique, and no link means two different things',()=>{
  const slugs=GUIDE.map(g=>commandSlug(g[1]));assert.equal(new Set(slugs).size,slugs.length,'two commands share a link');
  for(const l of LESSONS)assert.ok(!VIEWS.includes(l.id),`lesson id ${l.id} clashes with a section name`);
  for(const l of LESSONS)assert.ok(!['challenge','sandbox','command','rescue'].includes(l.id));
});
test('odd input never throws and falls back sensibly',()=>{
  assert.deepEqual(parseRoute('',known),{type:'home'});assert.deepEqual(parseRoute('#',known),{type:'home'});assert.deepEqual(parseRoute(undefined,known),{type:'home'});
  assert.equal(parseRoute('#nonsense',known).type,'unknown');assert.equal(parseRoute('#challenge/nope',known).type,'unknown');
  assert.deepEqual(parseRoute('#sandbox/nope',known),{type:'view',view:'sandbox'});assert.deepEqual(parseRoute('#/branching',known),{type:'lesson',id:'branching'});   // "#/" style also works
  assert.equal(parseRoute('#command/../../x',known).type,'unknown');assert.equal(parseRoute('#<script>',known).type,'unknown');
});
test('command slugs are readable',()=>{assert.equal(commandSlug('git stash pop'),'git-stash-pop');assert.equal(commandSlug('git push -u origin <branch>'),'git-push-u-origin-branch');assert.equal(commandSlug('${{ secrets.NAME }}'),'secrets-name')});
