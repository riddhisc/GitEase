// Example questions offered when the finder has no answer: the ones sharing words with what was typed come first.
export const EXAMPLES=['I committed to the wrong branch','I want my old file back','I need to switch branch with unsaved work','I lost commits after reset','Push rejected, what now?','How do I undo git add?','How do I delete a branch?'];
export function suggest(q,n=3){
  const typed=new Set(String(q).toLowerCase().match(/[a-z]{3,}/g)||[]);
  const shared=e=>(e.toLowerCase().match(/[a-z]{3,}/g)||[]).filter(w=>typed.has(w)).length;
  return [...EXAMPLES].sort((a,b)=>shared(b)-shared(a)).slice(0,n);   // stable sort: ties keep the order above
}
