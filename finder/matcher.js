// Finder matching: turns a sentence into stems (synonyms, typo tolerance) and scores it against each intent's phrases.
// Pure functions with no DOM, so Node tests can run them directly.
import {INTENTS} from './intents.js';

const SYN={},syn=(c,l)=>l.split(' ').forEach(w=>SYN[w]=c);
syn('repo','repos repository repositories project projects folder codebase');
syn('delete','deleted deleting remove removed erase erased wipe wiped drop dropped');
syn('undo','revert reverted reverse rollback cancel');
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
const tok=w=>{w=SYN[w]||w;return w.length>4?w.replace(/(ing|ed|es|s|e)$/,''):w};
const STOP=new Set('a an the my i is to of it and how do does can on in for me you we are was be that this with'.split(' '));
export const tokenize=q=>q.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)).map(tok);
const ed1=(a,b)=>{if(a.length<b.length)[a,b]=[b,a];let i=0;while(i<b.length&&a[i]==b[i])i++;return a.length==b.length?(a.slice(i+1)==b.slice(i+1)||(a[i]==b[i+1]&&a[i+1]==b[i]&&a.slice(i+2)==b.slice(i+2))):a.slice(i+1)==b.slice(i)};
export const near=(a,b)=>a==b||(a.length>4&&b.length>4&&Math.abs(a.length-b.length)<2&&ed1(a,b));

// Phrases per intent, as stems; duplicates (same words in any order) are dropped so synonyms cannot double-count.
const PH=INTENTS.map(e=>{const seen={};return e[0].map(k=>tokenize(k.replace(/!/g,''))).filter(p=>{const g=[...p].sort().join(' ');if(!p.length||seen[g])return false;return seen[g]=1})});

// A phrase matches when every stem appears (allowing one typo); longer phrases score higher.
const score=(T,phrases)=>phrases.reduce((a,p)=>a+(p.length&&p.every(x=>T.some(t=>near(t,x)))?(p.length>1?p.length*2:2):0),0);

// search(question) -> null (nothing typed) | [] (no match) | up to 3 {intent, score, index}, best first.
export function search(q){
 const T=tokenize(q);if(!T.length)return null;
 const sc=INTENTS.map((e,i)=>[score(T,PH[i]),i]).filter(x=>x[0]>=2).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
 if(!sc.length)return [];
 return sc.filter(x=>x[0]>=Math.max(2,sc[0][0]/2)).slice(0,3).map(x=>({intent:INTENTS[x[1]],score:x[0],index:x[1]}));
}
