// Documentation must not point at files that are missing (the README once showed a broken screenshot),
// and the pictures must stay small enough to load quickly.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync,readdirSync} from 'node:fs';
import {dirname,join} from 'node:path';

const root=new URL('..',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');
const read=f=>readFileSync(join(root,f),'utf8');
const DOCS=['README.md','CONTRIBUTING.md','docs/UI.md','docs/ARCHITECTURE.md','TRANSLATION_REVIEW.md'].filter(f=>existsSync(join(root,f)));

test('every relative link and image in the documents points at a file that exists',()=>{
  const missing=[];
  for(const f of DOCS){
    const text=read(f),refs=[...text.matchAll(/\]\(([^)\s]+)\)/g),...text.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
    for(const r of refs){
      if(/^(https?:|mailto:|#)/.test(r))continue;
      const path=join(root,dirname(f),r.split('#')[0]);
      if(!existsSync(path))missing.push(`${f}: ${r}`);
    }
  }
  assert.deepEqual(missing,[]);
});

test('the social preview image is 1200 by 630 and every picture stays small',()=>{
  const png=readFileSync(join(root,'assets/og-image.png'));
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
  const big=[];
  for(const dir of ['assets','docs/screenshots'])for(const f of readdirSync(join(root,dir)))if(/\.(png|gif|jpe?g)$/.test(f)&&statSync(join(root,dir,f)).size>300_000)big.push(`${dir}/${f}`);
  assert.deepEqual(big,[]);
});

test('the README gallery shows the current interface: all screenshots are listed and exist',()=>{
  const readme=read('README.md');
  for(const s of ['learn-light','learn-dark','sandbox','finder','rescue','phone','hindi'])assert.ok(readme.includes(`docs/screenshots/${s}.png`)&&existsSync(join(root,`docs/screenshots/${s}.png`)),s);
  assert.ok(readme.includes('assets/demo.gif'));
});

test('the architecture document only names files and folders that exist',()=>{
  const text=read('docs/ARCHITECTURE.md'),missing=[];
  for(const m of text.matchAll(/`([\w./-]+)`/g)){
    const p=m[1];
    if(!/^(?:[\w-]+\/)+[\w.-]*$|^[\w-]+\.(?:js|mjs|md|yml|json|html|css|webmanifest)$/.test(p)||p.includes('*'))continue;
    if(!existsSync(join(root,p))&&!existsSync(join(root,'engine/git',p))&&!existsSync(join(root,'lessons',p))&&!existsSync(join(root,'finder',p))&&!existsSync(join(root,'ui',p))&&!existsSync(join(root,'tests',p))&&!existsSync(join(root,'docs',p)))missing.push(p);
  }
  assert.deepEqual(missing,[]);
});
test('every storage key the architecture document lists is used by the app',()=>{
  const text=read('docs/ARCHITECTURE.md'),code=['ui','lessons','finder'].flatMap(d=>readdirSync(join(root,d)).filter(f=>f.endsWith('.js')).map(f=>read(`${d}/${f}`))).join('\n');
  const keys=[...text.slice(text.indexOf('**Storage.**')).split('\n')[0].matchAll(/`(ge(?:-[a-z]+)?)`/g)].map(m=>m[1]);
  assert.ok(keys.length>=9);
  for(const k of keys)assert.ok(code.includes(`'${k}'`),k);
});
