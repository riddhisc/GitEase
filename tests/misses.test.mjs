import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addMiss,cleanMisses,MAX_MISSES} from '../finder/misses.js';
test('misses: trimmed, newest first, no case-insensitive duplicates, capped',()=>{
  let l=addMiss([],'  How do I X?  ');l=addMiss(l,'second');l=addMiss(l,'how do i x?');
  assert.deepEqual(l,['how do i x?','second']);assert.deepEqual(addMiss(l,'   '),l);
  let big=[];for(let i=0;i<MAX_MISSES+10;i++)big=addMiss(big,'q'+i);assert.equal(big.length,MAX_MISSES);assert.equal(big[0],'q'+(MAX_MISSES+9));
});
test('stored misses are cleaned: junk becomes an empty list',()=>{
  assert.deepEqual(cleanMisses(null),[]);assert.deepEqual(cleanMisses({a:1}),[]);assert.deepEqual(cleanMisses(['ok',3,'',' ','also ok']),['ok','also ok']);
});
