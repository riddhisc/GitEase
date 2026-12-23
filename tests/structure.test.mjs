// Page structure that screen readers and outline tools rely on.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=re=>(html.match(re)||[]).length;

test('exactly one h1 (the site name), one header, one main and a footer after main',()=>{
  assert.equal(count(/<h1[ >]/g),1);assert.match(html,/<h1 class="name">GitEase<\/h1>/);
  assert.equal(count(/<header[ >]/g),1);assert.equal(count(/<main[ >]/g),1);assert.equal(count(/<nav[ >]/g),1);
  assert.ok(html.indexOf('<footer')>html.indexOf('</main>'),'footer must sit after main so it is the page footer landmark');
});
test('the page declares its language and a viewport, and every dialog is named',()=>{
  assert.match(html,/<html lang="en"/);assert.match(html,/name="viewport"/);
  for(const d of html.match(/<dialog [^>]*>/g))assert.match(d,/aria-label(ledby)?=/,d);
});
test('headings never skip a level inside the static page (h2 sections, h3 groups)',()=>{
  const levels=[...html.matchAll(/<h([1-6])[ >]/g)].map(m=>+m[1]);
  for(let i=1;i<levels.length;i++)assert.ok(levels[i]-levels[i-1]<=1,`h${levels[i-1]} then h${levels[i]}`);
});
test('the lesson title is a heading, and the scene boxes use the next level down',()=>{
  assert.match(html,/<h2 class="title" id="title"><\/h2>/);
  const render=readFileSync(new URL('../engine/render.js',import.meta.url),'utf8');
  assert.ok(render.includes('<h3>')&&!render.includes('<h4>'));
});
