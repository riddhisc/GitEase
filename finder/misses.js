// Questions the finder could not answer (or that a learner marked "not helpful"), kept locally so they can be turned into new phrases.
// Pure helpers; the page keeps the list in this browser under the key "ge-fmiss". Nothing is sent anywhere.
export const MAX_MISSES=50;
// Add a question (trimmed, no duplicates ignoring case, newest first, capped).
export function addMiss(list,q){
  const t=String(q||'').trim().slice(0,200);if(!t)return list;
  return [t,...list.filter(x=>x.toLowerCase()!==t.toLowerCase())].slice(0,MAX_MISSES);
}
// Read a stored value safely: anything that is not a list of strings becomes an empty list.
export const cleanMisses=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()).slice(0,MAX_MISSES):[];
