// Deep links. Every lesson, challenge, practice repo, command, section and the rescue wizard has its own shareable #hash.
// Pure functions: parseRoute(hash, known) says what a hash means; the page decides how to show it.
export const VIEWS=['learn','sandbox','finder','commands','examples','cheat'];
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
export const commandSlug=cmd=>slug(cmd);

// known = {lessons:Set, challenges:Set, presets:Set, commands:Set of slugs}
export function parseRoute(hash,known){
  const h=String(hash||'').replace(/^#\/?/,'');
  if(!h)return {type:'home'};
  const [head,...rest]=h.split('/'),tail=rest.join('/');
  if(known.lessons.has(h))return {type:'lesson',id:h};
  if(head==='challenge'&&known.challenges.has(tail))return {type:'challenge',id:tail};
  if(head==='sandbox'&&tail)return known.presets.has(tail)?{type:'preset',id:tail}:{type:'view',view:'sandbox'};
  if(head==='command'&&known.commands.has(tail))return {type:'command',slug:tail};
  if(h==='rescue')return {type:'rescue'};
  if(VIEWS.includes(h))return {type:'view',view:h};
  return {type:'unknown'};
}
// The hash that opens a given thing (the inverse of parseRoute).
export const hashFor={
  lesson:id=>'#'+id,
  challenge:id=>'#challenge/'+id,
  preset:id=>'#sandbox/'+id,
  command:cmd=>'#command/'+commandSlug(cmd),
  view:v=>'#'+v,
  rescue:()=>'#rescue',
  scenario:id=>id.startsWith('ch:')?'#challenge/'+id.slice(3):'#sandbox/'+id.replace(/^free:/,''),   // a Sandbox scenario id ("ch:x" or "free:y")
};
