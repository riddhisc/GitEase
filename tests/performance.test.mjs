// A size budget for the offline file list. Measured when it was written: 63 files, 590 KB raw, 307 KB compressed
// (about 230 KB of that is the two large install icons). The limits leave room to grow but catch accidents,
// such as pasting in a big library or an uncompressed image.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const root=new URL('..',import.meta.url);
const sw=readFileSync(new URL('sw.js',root),'utf8');
const list=sw.slice(sw.indexOf('const PRECACHE'),sw.indexOf(']',sw.indexOf('const PRECACHE')));
const files=[...list.matchAll(/"([^"]+)"/g)].map(m=>m[1]).map(f=>f==='./'?'index.html':f).filter(f=>existsSync(new URL(f,root)));
const sizes=files.map(f=>{const d=readFileSync(new URL(f,root));return {f,raw:d.length,gz:gzipSync(d,{level:6}).length}});
const total=k=>sizes.reduce((a,x)=>a+x[k],0);

test('the offline file list stays within the size budget',()=>{
  assert.ok(files.length>=40&&files.length<=90,`${files.length} files`);
  assert.ok(total('raw')<=700*1024,`raw ${Math.round(total('raw')/1024)} KB`);
  assert.ok(total('gz')<=360*1024,`compressed ${Math.round(total('gz')/1024)} KB`);
});
test('no single script or stylesheet is huge (a library would show up here)',()=>{
  const big=sizes.filter(x=>/\.(js|css|html)$/.test(x.f)&&x.raw>60*1024).map(x=>`${x.f} ${Math.round(x.raw/1024)} KB`);
  assert.deepEqual(big,[]);
});
test('every picture is small, and nothing is loaded from another site',()=>{
  const bigPic=sizes.filter(x=>/\.(png|gif|jpe?g)$/.test(x.f)&&x.raw>120*1024).map(x=>x.f);assert.deepEqual(bigPic,[]);
  const index=readFileSync(new URL('index.html',root),'utf8');
  assert.ok(statSync(new URL('index.html',root)).size<40*1024);
  // (the canonical link and social meta tags name the site's own address, but load nothing)
  assert.doesNotMatch(index,/<script[^>]+src="https?:\/\//,'no external scripts');
  assert.doesNotMatch(index,/<link[^>]+rel="(?:stylesheet|preload|modulepreload|icon|manifest)"[^>]+href="https?:\/\//,'no external styles, fonts or icons');
  assert.doesNotMatch(index,/<img[^>]+src="https?:\/\//,'no external images');
});
