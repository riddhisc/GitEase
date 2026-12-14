// Turns a repository into scene items (commits, edges, branch pills) for the shared renderer. Pure; no DOM.
import {N,E,P,X} from '../scene-items.js';
import {ancestors,headHash} from './repo.js';

// -> {items, vb}  where vb is the SVG viewBox string that fits the graph.
export function buildGraph(r){
  const hh=headHash(r),tips=[...Object.values(r.heads),...Object.values(r.tags),...Object.values(r.remoteRefs),hh].filter(Boolean);
  if(!tips.length)return {items:[X('empty','No commits yet. Make your first commit to see it here.',20,44,'hd')],vb:'0 0 360 120'};
  const live=new Set();tips.forEach(t=>ancestors(r,t,live));
  const ghost=new Set();for(const e of r.reflog.slice(0,8))if(e.hash&&!live.has(e.hash))ancestors(r,e.hash,ghost);
  for(const h of live)ghost.delete(h);                                   // ghosts = commits only the reflog still remembers
  const all=[...live,...ghost].sort((a,b)=>r.commits[a].n-r.commits[b].n);
  // The main branch's first-parent chain always takes the top row, so main reads as the straight baseline.
  const mainTip=r.heads.main||r.heads.master||hh,onMain=new Set();
  for(let h=mainTip;h&&live.has(h);h=r.commits[h].parents[0])onMain.add(h);
  const col={},lane={},taken={};let lanes=onMain.size?1:0,maxCol=0;
  for(const h of onMain){const p0=r.commits[h].parents[0];if(p0!==undefined)taken[p0]=true}   // the main chain owns row 0 before anything else is placed
  for(const h of all){
    const ps=r.commits[h].parents.filter(p=>col[p]!==undefined);
    col[h]=ps.length?Math.max(...ps.map(p=>col[p]))+1:0;maxCol=Math.max(maxCol,col[h]);
    const p0=r.commits[h].parents[0];let l=null;
    if(onMain.has(h))l=0;
    else if(p0!==undefined&&lane[p0]!==undefined&&!taken[p0]){l=lane[p0];taken[p0]=true}
    lane[h]=l===null?lanes++:l;
  }
  const pos=h=>[44+col[h]*62,48+lane[h]*70];
  const labels={};const put=(h,t,c,key)=>{if(h&&col[h]!==undefined)(labels[h]=labels[h]||[]).push([t,c,key])};
  for(const b of Object.keys(r.heads).sort()){const cur=r.head.branch===b;put(r.heads[b],cur?'HEAD \u2192 '+b:b,cur?'h':(b==='main'||b==='master'?'mn':'ft'),'b:'+b)}
  if(!r.head.branch)put(hh,'HEAD','h','HEAD');
  for(const t of Object.keys(r.tags).sort())put(r.tags[t],t,'tg','t:'+t);
  for(const n of Object.keys(r.remoteRefs).sort())put(r.remoteRefs[n],n,'rm','r:'+n);
  const items=[];
  for(const h of all){
    const [x,y]=pos(h);
    items.push({...N('',h,x,y,ghost.has(h)?'d':(h===hh?'s':'')),l:h.slice(0,3)});
    for(const p of r.commits[h].parents)if(col[p]!==undefined)items.push(E('',p,h));
    (labels[h]||[]).forEach(([t,c,key],i)=>items.push(P('',key,t,c,x,y+27+i*20)));
  }
  return {items,vb:'0 0 '+Math.max(340,44+(maxCol+1)*62+40)+' '+Math.max(220,48+lanes*70+60)};
}
