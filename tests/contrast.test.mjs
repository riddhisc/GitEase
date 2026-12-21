// WCAG 2.1 AA contrast (4.5:1 for text) for the colour pairs the interface actually uses, in both themes.
// The theme colours are read straight from styles.css, so changing a colour there is checked automatically.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
const expand=h=>h.length===4?'#'+[...h.slice(1)].map(c=>c+c).join(''):h;
const lum=h=>{h=expand(h);const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
export const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)];return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const theme=name=>{                                   // every :root[data-theme="..."] block, later ones override earlier ones
  const blocks=[...css.matchAll(new RegExp(`:root\\[data-theme="${name}"\\]\\{([^}]*)\\}`,'g'))];assert.ok(blocks.length,`theme block ${name} not found`);
  return Object.fromEntries(blocks.flatMap(m=>[...m[1].matchAll(/--([a-z0-9]+):\s*(#[0-9a-fA-F]{3,6})/g)].map(x=>[x[1],x[2]])));
};
const root=Object.fromEntries([...css.match(/:root\{([^}]*)\}/g).join(' ').matchAll(/--([a-z0-9]+):\s*(#[0-9a-fA-F]{3,6})/g)].map(x=>[x[1],x[2]]));

test('ratio helper is right (black on white is 21:1)',()=>assert.equal(Math.round(ratio('#000000','#ffffff')),21));
for(const name of ['light','dark']){
  test(`${name} theme: text, accent and feedback colours pass AA`,()=>{
    const t={...root,...theme(name)};
    const pairs=[['fg','bg'],['fg','card'],['mut','bg'],['mut','card'],['ac','bg'],['ac','card'],['ok','card'],['bad','card']];
    for(const [a,b] of pairs)assert.ok(ratio(t[a],t[b])>=4.5,`${name}: ${a} ${t[a]} on ${b} ${t[b]} is ${ratio(t[a],t[b]).toFixed(2)}:1`);
    for(const g of ['g1','g2'])assert.ok(ratio('#ffffff',t[g])>=4.5,`${name}: white on ${g} ${t[g]} is ${ratio('#ffffff',t[g]).toFixed(2)}:1`);
  });
}
test('dark panels (terminal, player, pills) and status badges pass AA',()=>{
  const pairs=[['#d6dde8','#0d1117','code text'],['#7d8aa0','#0d1117','line numbers'],['#ff7b72','#0d1117','git keyword'],['#79c0ff','#0d1117','numbers in code'],
    ['#cfd7e4','#161b24','caption pill'],['#98a2b3','#0a0e15','status line'],['#8b96a8','#0f141d','terminal title bar'],['#8b96a8','#0d1117','job detail on panel'],
    ['#8fc1ff','#1d3a63','main pill'],['#cfb3ff','#3b2a5e','feature pill'],['#e3f26b','#4a5a12','HEAD pill'],['#ffb454','#4a3417','Git tag'],
    ['#ffcf6b','#2b2415','terminal explanation'],['#b4c3ff','#16203a','terminal note'],['#ff7b72','#0f141d','terminal error'],
    ['#116b35','#d9f5e3','Safe badge, light'],['#8a5a00','#fff0cc','Rewrites badge, light'],['#a31d14','#fde0de','Destructive badge, light'],
    ['#7ee2a0','#12351f','Safe badge, dark'],['#ffcf6b','#3a2d0b','Rewrites badge, dark'],['#ff9a92','#3d1613','Destructive badge, dark']];
  for(const [a,b,what] of pairs){assert.ok(css.toLowerCase().includes(a),`${what}: ${a} is no longer in styles.css, update this test`);assert.ok(ratio(a,b)>=4.5,`${what}: ${a} on ${b} is ${ratio(a,b).toFixed(2)}:1`)}
});
test('the page has a skip link, a main landmark and visible focus styles',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/class="skip"/);assert.match(html,/<main[^>]*id="main"/);assert.match(css,/:focus-visible\{outline:3px/);
});
