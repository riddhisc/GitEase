// Writes TRANSLATION_REVIEW.md: every Hindi string next to its English, grouped by the file it lives in.
// Run it after changing any translation:  node docs/make-translation-review.mjs
import {writeFileSync} from 'node:fs';
import {HI} from '../i18n/hi.js';
import {HI_WIZARD,HI_LESSONS,HI_BADGES,HI_GROUPS} from '../i18n/hi-content.js';
import {QUESTIONS,FIXES} from '../lessons/rescue.js';
import {LESSONS} from '../lessons/index.js';
import {BADGES} from '../lessons/progress-data.js';

const code=s=>{const f=String(s).includes('`')?'``':'`',p=f==='``'?' ':'';return f+p+s+p+f};
let n=0;
const out=[];
const head=t=>out.push('',`## ${t}`);
const row=(where,en,hi)=>out.push('',`**${++n}.** ${where}`,`- English: ${code(en)}`,`- Hindi: ${code(hi)}`,'- Correction:');

head('i18n/hi.js (interface)');
for(const [en,hi] of Object.entries(HI))row('interface',en,hi);

head('i18n/hi-content.js: the "I messed up" wizard');
for(const [id,q] of Object.entries(HI_WIZARD.questions)){row(`question \`${id}\``,QUESTIONS[id].q,q.q);q.opts.forEach((o,i)=>row(`question \`${id}\`, answer ${i+1}`,QUESTIONS[id].opts[i][0],o))}
for(const [id,f] of Object.entries(HI_WIZARD.fixes))for(const k of ['title','summary','warn','alt'])if(f[k])row(`fix \`${id}\`, ${k}`,FIXES[id][k],f[k]);
for(const [en,hi] of Object.entries(HI_WIZARD.notes))row('step note',en,hi);

head('i18n/hi-content.js: lessons');
for(const l of LESSONS){
  const o=HI_LESSONS[l.id];if(!o)continue;
  out.push('',`### ${l.n}. ${l.title} (\`${l.id}\`)`);
  for(const k of ['title','sub','when','mist'])if(o[k])row(k,k==='title'?l.title:l[k],o[k]);
  o.caps.forEach((c,i)=>row(`caption ${i+1}`,l.steps[i].c,c));
  const q=l.quiz[0];row('quiz question',q.q,o.q.q);o.q.opts.forEach((x,i)=>row(`quiz answer ${i+1}`,q.opts[i],x));row('quiz explanation',q.why,o.q.why);
}

head('i18n/hi-content.js: badges and sidebar groups');
for(const b of BADGES){row(`badge \`${b.id}\`, name`,b.title,HI_BADGES[b.id].title);row(`badge \`${b.id}\`, rule`,b.desc,HI_BADGES[b.id].desc)}
for(const [en,hi] of Object.entries(HI_GROUPS))row('sidebar group',en,hi);

const intro=`# Hindi translation review

The Hindi in GitEase is **beta**: it has not been checked by a native reader. Thank you for checking it.

**How to review:** read each pair. If the Hindi is wrong or sounds unnatural, write the better wording after \`Correction:\`. Leave it empty if it is fine. Do not translate commands, flags, file names or code.

The maintainer then copies the corrections into the file named in each section heading, runs \`node docs/make-translation-review.mjs\` (this rewrites the sheet, so copy the corrections first) and \`node --test\`. The beta label stays until a native reader has finished the whole sheet.

The language menu also shows \`हिन्दी (beta)\`, written in \`index.html\`.

${n} strings.`;
writeFileSync(new URL('../TRANSLATION_REVIEW.md',import.meta.url),intro+'\n'+out.join('\n')+'\n');
console.log(n+' strings written to TRANSLATION_REVIEW.md');
