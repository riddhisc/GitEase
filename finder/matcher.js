// Finder matching: turns a sentence into stems (synonyms, typo tolerance) and scores it against each intent's phrases.
// Pure functions with no DOM, so Node tests can run them directly.
import {INTENTS} from './intents.js';
import {hindiStem,HI_STOP,norm} from './hindi.js';

const SYN={},syn=(c,l)=>l.split(' ').forEach(w=>SYN[w]=c);
syn('repo','repos repository repositories project projects folder codebase');
syn('delete','deleted deleting remove removed erase erased wipe wiped drop dropped');
syn('undo','revert reverted reverse rollback cancel unto unod undu udno undoo');
syn('recover','restore restored retrieve regain recovered');
syn('lost','missing vanished disappeared gone');
syn('wrong','mistake mistakenly oops accidentally accident wrongly incorrect');
syn('push','upload publish send');syn('pull','download sync update updating updated updates');
syn('commit','committed committing commits save saved');
syn('message','msg comment description');
syn('old','older previous earlier prior past former yesterday');
syn('version','state');syn('merge','combine join integrate');
syn('ignore','ignored gitignore');
syn('auth','password credential credentials authentication login denied token ssh 403');
syn('conflict','conflicts conflicting');syn('stage','staged staging');
syn('branch','branches');syn('file','files');
const DEV=/[\u0900-\u097f]/;
const tok=w=>{if(DEV.test(w))w=hindiStem(w);w=SYN[w]||w;return w.length>4?w.replace(/(ing|ed|es|s|e)$/,''):w};
const STOP=new Set('a an the my i is to of it and how do does can on in for me you we are was be that this with'.split(' '));
const words=q=>q.toLowerCase().replace(/['\u2019]/g,'').replace(/[\u0964\u0965]/g,' ').replace(/[^a-z0-9\u0900-\u097f ]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)&&!HI_STOP.has(norm(w)));   // the words you typed, minus filler
export const tokenize=q=>words(q).map(tok);
// Simple negation: "do not delete ...", "I don't want to lose ...", "without losing ...". The negated verb is dropped
// (so "delete" cannot pull up a delete command) and answers that destroy something are held back.
const NEGATED=/\b(?:do not|dont|did not|never|not|without)\s+(?:(?:want|wanna|going|to|accidentally|accidently)\s+)*(delete|deleting|remove|removing|lose|losing|loose|loosing|discard|discarding|erase|erasing|wipe|wiping|overwrite|overwriting|throw|throwing)\b/g;
function negation(q){
  let found=false,keep=false;
  const text=q.toLowerCase().replace(/['\u2019]/g,'').replace(NEGATED,(m,verb)=>{found=true;if(/^lo/.test(verb))keep=true;return ' '});
  return {found,text:keep?text+' keepwork':text};   // "keepwork" stands for "keep my work safe"
}
// Judged on the label and on the first command line, so an answer that previews or recovers first is still allowed.
export const destroys=e=>e[3]==='Destructive'||/reset --hard|branch -d|push .*(--force|--delete)|git clean|git restore (?!--staged)|git rm (?!--cached)/i.test(e[1].split('\n')[0]);
const ed1=(a,b)=>{if(a.length<b.length)[a,b]=[b,a];let i=0;while(i<b.length&&a[i]==b[i])i++;return a.length==b.length?(a.slice(i+1)==b.slice(i+1)||(a[i]==b[i+1]&&a[i+1]==b[i]&&a.slice(i+2)==b.slice(i+2))):a.slice(i+1)==b.slice(i)};
export const near=(a,b)=>a==b||(a.length>4&&b.length>4&&Math.abs(a.length-b.length)<2&&ed1(a,b));

// Phrases per intent, as stems; duplicates (same words in any order) are dropped so synonyms cannot double-count.
const PH=INTENTS.map(e=>{const seen={};return e[0].map(k=>tokenize(k.replace(/!/g,''))).filter(p=>{const g=[...p].sort().join(' ');if(!p.length||seen[g])return false;return seen[g]=1})});

// A phrase matches when every stem appears (allowing one typo); longer phrases score higher.
function match(T,phrases){
  let score=0;const stems=new Set();
  for(const p of phrases)if(p.length&&p.every(x=>T.some(t=>near(t,x)))){score+=p.length>1?p.length*2:2;p.forEach(x=>stems.add(x))}
  return {score,stems};
}

// search(question) -> null (nothing typed) | [] (no match) | up to 3 {intent, score, index, matched}, best first.
// `matched` lists the words you typed that the answer was chosen for. Ties are broken by how many of your words
// the answer explains, then by its position in the table.
// Two-part questions: "cherry pick a commit and then push it". Each half is answered on its own, in order.
const PARTS=/\b(?:and then|and after that|after that|afterwards|then)\b/;
function twoParts(q){
  const halves=q.toLowerCase().split(PARTS).filter(h=>words(h).length);
  if(halves.length<2)return null;
  const best=halves.slice(0,2).map(h=>(search(h,true)||[])[0]);
  return best[0]&&best[1]&&best[0].index!==best[1].index?best.map((x,i)=>({...x,part:i+1})):null;
}
export function search(q,single){
  if(!words(q).length)return null;
  if(!single){const two=twoParts(q);if(two)return two}
  const neg=negation(q),W=words(neg.text);
  const T=[...new Set([...W.map(tok),...W])];     // each word as stemmed AND as typed, so a typo that ends in "s" still matches
  const sc=INTENTS.map((e,i)=>{const m=match(T,PH[i]);return {i,score:m.score,stems:m.stems,cov:W.filter(w=>[...m.stems].some(x=>near(tok(w),x)||near(w,x))).length}})
    .filter(x=>x.score>=2&&!(neg.found&&destroys(INTENTS[x.i]))).sort((a,b)=>b.score-a.score||b.cov-a.cov||a.i-b.i);
  if(!sc.length)return [];
  return sc.filter(x=>x.score>=Math.max(2,sc[0].score/2)).slice(0,3).map(x=>({intent:INTENTS[x.i],score:x.score,index:x.i,matched:W.filter(w=>w!=='keepwork'&&[...x.stems].some(s=>near(tok(w),s)||near(w,s)))}));
}
