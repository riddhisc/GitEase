// Finder matching: turns a sentence into stems (synonyms, typo tolerance) and scores it against each intent's phrases.
// Pure functions with no DOM, so Node tests can run them directly.
import {INTENTS} from './intents.js';
import {hindiStem,HI_STOP,norm} from './hindi.js';

const SYN={},syn=(c,l)=>l.split(' ').forEach(w=>SYN[w]=c);
syn('repo','repos repository repositories project projects folder codebase');
syn('delete','deleted deleting remove removed erase erased wipe wiped drop dropped');
syn('undo','reverse rollback cancel unto unod undu udno undoo');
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
// "never use git reset", "without rebase", "I do not want to force push": drop that command from the answers, and add
// the word for what the person probably wants instead (undo, merge, pull).
const AVOID=/\b(?:do not|dont|never|not|without|no)\s+(?:want\s+to\s+)?(?:(?:use|using|run|running|do)\s+)?(?:git\s+)?(reset|rebase|force|amend|stash|merge|cherry pick)\b/g;
const MENTIONS={reset:/git reset/,rebase:/git rebase/,force:/--force|git push -f/,amend:/--amend/,stash:/git stash/,merge:/git merge/,'cherry pick':/git cherry-pick/};
const KEEP=/\b(?:not|without)\s+(?:losing\s+|deleting\s+)?(?:the|my)\s+(?:changes|work|files|edits)\b|\bkeep(?:ing)?\s+(?:the|my)\s+(?:changes|work|files|edits)\b/;
const INSTEAD={reset:' pushed commit',amend:' undo',rebase:' merge',force:' pull'};
function negation(q){
  let found=false,keep=false,add='';const avoid=[];
  let text=q.toLowerCase().replace(/['\u2019]/g,'').replace(NEGATED,(m,verb)=>{found=true;if(/^lo/.test(verb))keep=true;return ' '});
  if(KEEP.test(text)){found=true;keep=true}      // "...but not the changes", "keep my work": never answer with something that throws work away
  text=text.replace(AVOID,(m,c)=>{avoid.push(c);add+=INSTEAD[c]||'';return ' '});
  return {found,avoid,text:text+add+(keep?' keepwork':'')};   // "keepwork" stands for "keep my work safe"
}
// "delete the last 3 commits": the answers say HEAD~1, so swap in the number that was asked for.
const COUNTS={two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
function withCount(q,e){
  const m=/\b(?:last|past|latest)\s+(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+commits?\b/i.exec(q)||/\b(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+commits?\s+(?:ago|back)\b/i.exec(q);
  const n=m&&(COUNTS[m[1].toLowerCase()]||+m[1]);
  if(!n||n<2||n>50||!/HEAD~1\b|git log -1\b/.test(e[1]))return e;
  const c=[...e];c[1]=e[1].replace(/HEAD~1\b/g,'HEAD~'+n).replace(/git log -1\b/g,'git log -'+n);c[2]=e[2].replace(/\blast commit\b/,'last '+n+' commits');return c;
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
// (Their intents carry a placeholder phrase nobody types, so only this function can reach them.)
// Plain "what is ...?" questions about a basic idea. They only count when nothing else is asked, so that
// "what git command undoes a commit" or "what branch am I on" still reach their real answers.
const CONCEPTS=[
  {need:'git',only:'what git why use explain even new mean for tell about beginner basic intro introduction do work am',first:'# Git is'},
  {need:'branch',only:'what branch mean explain for',first:'# a branch'},
  {need:'commit',only:'what commit mean explain for',first:'# a commit'},
  {need:'stag',only:'what stag area mean explain for index',first:'# staging'},
].map(c=>({...c,only:new Set(c.only.split(' '))}));
function conceptOnly(T){
  for(const c of CONCEPTS)if(T.includes(c.need)&&T.every(w=>c.only.has(w)||w===c.need)){
    const i=INTENTS.findIndex(e=>e[1].startsWith(c.first));if(i>=0)return {intent:INTENTS[i],score:10,index:i,matched:[c.need]};
  }
  return null;
}
export function search(q,single){
  if(!words(q).length)return null;
  if(!single){const two=twoParts(q);if(two)return two}
  const neg=negation(q),W=words(neg.text);
  const concept=conceptOnly(W.map(tok));if(concept)return [concept];
  const T=[...new Set([...W.map(tok),...W])];     // each word as stemmed AND as typed, so a typo that ends in "s" still matches
  const sc=INTENTS.map((e,i)=>{const m=match(T,PH[i]);return {i,score:m.score,stems:m.stems,cov:W.filter(w=>[...m.stems].some(x=>near(tok(w),x)||near(w,x))).length}})
    .filter(x=>x.score>=2&&!(neg.found&&destroys(INTENTS[x.i]))&&!neg.avoid.some(c=>MENTIONS[c].test(INTENTS[x.i][1]))).sort((a,b)=>b.score-a.score||b.cov-a.cov||a.i-b.i);
  if(!sc.length)return [];
  return sc.filter(x=>x.score>=Math.max(2,sc[0].score/2)).slice(0,3).map(x=>({intent:withCount(q,INTENTS[x.i]),score:x.score,index:x.i,matched:W.filter(w=>w!=='keepwork'&&[...x.stems].some(s=>near(tok(w),s)||near(w,s)))}));
}
