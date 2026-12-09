// Small DOM helpers shared by the UI modules.
export const $=id=>document.getElementById(id);
export const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
export const hl=s=>s?esc(s).replace(/^git/,'<i class="g">git</i>').replace(/(HEAD~)(\d)/,'$1<i class="nm">$2</i>'):' ';
export const copy=async t=>{try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove()}};
