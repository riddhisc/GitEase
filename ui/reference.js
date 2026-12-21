// Command guide, worked examples and cheat sheet: rendered from the lessons/ data files.
import {$,esc,copy} from './dom.js';
import {t} from './i18n.js';
import {commandSlug} from '../lessons/routes.js';
import {GUIDE} from '../lessons/guide.js';
import {EXAMPLES} from '../lessons/examples.js';
import {CHEATSHEET} from '../lessons/cheatsheet.js';

export function renderReference(){
 $('gd').innerHTML=GUIDE.map(g=>`<details id="cmd-${commandSlug(g[1])}" data-l="${g[0]}"><summary><code>${esc(g[1])}</code></summary><dl><dt>Example in a project</dt><dd>${esc(g[2])}</dd><dt>If you skip it</dt><dd>${esc(g[3])}</dd><dt class="w">If you do it wrong</dt><dd>${esc(g[4])}</dd><dt>How to fix it</dt><dd>${esc(g[5])}</dd></dl><a class="permalink" href="#command/${commandSlug(g[1])}">${t('Link to this command')}</a></details>`).join('');
 $('ex').innerHTML=EXAMPLES.map(e=>`<details><summary>${e[0]}</summary><p>${esc(e[1])}</p><pre><code>${esc(e[2].join('\n'))}</code></pre><dl><dt>What you will see</dt><dd>${esc(e[3])}</dd><dt class="w">If it goes wrong</dt><dd>${esc(e[4])}</dd></dl></details>`).join('');
 $('tb').tBodies[0].innerHTML=CHEATSHEET.map(r=>`<tr><td><code>${esc(r[0])}</code></td><td>${r[1]}</td><td><span class="bd ${r[2].slice(0,3)}">${r[2]}</span></td></tr>`).join('');
$('md').onclick=()=>{copy('| Command | Meaning | Safety |\n|---|---|---|\n'+CHEATSHEET.map(r=>`| \`${r[0]}\` | ${r[1]} | ${r[2]} |`).join('\n'));$('md').textContent=t('Copied \u2713');setTimeout(()=>$('md').textContent=t('Copy as Markdown'),1500)};
 $('gf').oninput=()=>{const v=$('gf').value.toLowerCase().trim();document.querySelectorAll('#gd details').forEach(d=>d.hidden=!!v&&!d.textContent.toLowerCase().includes(v))};
}
