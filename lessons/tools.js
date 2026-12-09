// Workflow tools: lesson 11 (share changes as a patch).

const HP=['patch file','your repo'];
export const tools=[{id:'patches',n:11,file:'apply_patch.sh',cmd:'git diff / git apply',title:'Share Changes as a Patch',lines:['git diff > fix.patch','git apply --check fix.patch','git apply --cached fix.patch','git commit -m "Apply fix"','git checkout -- index.html','git push'],
 steps:[{l:-1,c:'you changed index.html, but no patch exists yet',h:HP,e:['no patch yet','clean'],m:'\u25cf',b:[[],['index.html (edited)']]},
 {l:0,c:'git diff writes your changes into one small patch file',h:HP,m:'\u25cf',b:[['fix.patch: +3 \u22121 in index.html'],['index.html (edited)']]},
 {l:1,c:'--check is a dry run: it tests the patch and changes nothing',h:HP,m:'\u25cf',b:[['fix.patch: +3 \u22121 in index.html'],['index.html (edited)']]},
 {l:2,c:'--cached applies the patch to Git\u2019s staging area, not to your files',h:HP,m:'\u25cf',b:[['fix.patch (applied)'],['staged: index.html']]},
 {l:3,c:'commit saves what is staged',h:HP,m:'\u25cf',b:[['fix.patch (applied)'],['committed: Apply fix']]},
 {l:4,c:'checkout refreshes your working file from the commit',h:HP,m:'\u25cf',b:[['fix.patch (applied)'],['index.html (up to date)']]},
 {l:5,c:'push uploads the commit to GitHub',h:['your repo','GitHub'],m:'\u25cf',b:[['Apply fix'],['Apply fix']]}],
 when:'When someone sends you a change as a file, or you want to move a change between two copies of a project.',mist:'Applying a patch to files that changed since the patch was made. It fails with \u201cpatch does not apply\u201d.',
 q:['What does git apply --check fix.patch do?',['Applies the patch','Tests whether the patch would apply, and changes nothing','Deletes the patch file'],1,'--check is a dry run: it reports problems but changes nothing.']}];
