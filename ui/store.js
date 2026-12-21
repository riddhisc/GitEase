// Everything GitEase remembers lives in this browser's local storage under a few "ge" keys.
// readState/writeState convert between those keys and one plain state object (see lessons/progress-data.js).
const raw=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const json=(k,d)=>{try{const v=JSON.parse(raw(k));return v==null?d:v}catch(e){return d}};
const set=(k,v)=>{try{v==null||v===false?localStorage.removeItem(k):localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(e){}};

export function readState(){
  const arr=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):[];
  return {lessons:arr(json('ge',[])),challenges:arr(json('ge-ch',[])),misses:Array.isArray(json('ge-miss',[]))?json('ge-miss',[]):[],finder:arr(json('ge-fmiss',[])),
    theme:raw('ge-theme'),lang:raw('ge-lang'),last:raw('ge-last'),rescued:raw('ge-rescued')==='1'};
}
export function writeState(s){
  set('ge',s.lessons);set('ge-ch',s.challenges);set('ge-miss',s.misses);set('ge-fmiss',s.finder);
  set('ge-theme',s.theme);set('ge-lang',s.lang);set('ge-last',s.last);set('ge-rescued',s.rescued?'1':null);
}
export function clearState(){for(const k of ['ge','ge-ch','ge-miss','ge-fmiss','ge-theme','ge-lang','ge-last','ge-rescued','ge-badges'])set(k,null)}
export {raw as rawGet,set as rawSet};
