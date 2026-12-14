// Line-based diff and three-way merge for the mini Git engine. Pure functions, no DOM.
export const toLines=s=>s===''||s==null?[]:String(s).split('\n');

// Longest-common-subsequence diff -> [{t:' ' | '-' | '+', l:line}]
export function diff(a,b){
  const n=a.length,m=b.length,dp=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const ops=[];let i=0,j=0;
  while(i<n&&j<m){if(a[i]===b[j]){ops.push({t:' ',l:a[i]});i++;j++}else if(dp[i+1][j]>=dp[i][j+1])ops.push({t:'-',l:a[i++]});else ops.push({t:'+',l:b[j++]})}
  while(i<n)ops.push({t:'-',l:a[i++]});while(j<m)ops.push({t:'+',l:b[j++]});
  return ops;
}

// Changes of `other` relative to `base`, as hunks that replace base lines [s,e) with lines l.
function hunks(base,other){
  const hs=[];let i=0,cur=null;
  for(const o of diff(base,other)){
    if(o.t===' '){if(cur){hs.push(cur);cur=null}i++}
    else if(o.t==='-'){cur=cur||{s:i,e:i,l:[]};cur.e=i+1;i++}
    else{cur=cur||{s:i,e:i,l:[]};cur.l.push(o.l)}
  }
  if(cur)hs.push(cur);return hs;
}

// Three-way merge of one file. Overlapping, different edits become conflict markers.
export function merge3(base,ours,theirs,labels=['HEAD','theirs']){
  const B=toLines(base),ho=hunks(B,toLines(ours)),ht=hunks(B,toLines(theirs)),out=[];
  let pos=0,i=0,j=0,conflict=false;
  while(i<ho.length||j<ht.length){
    const a=ho[i],b=ht[j];
    if(a&&b&&((a.s<b.e&&b.s<a.e)||a.s===b.s)){
      const s=Math.min(a.s,b.s),e=Math.max(a.e,b.e);out.push(...B.slice(pos,s));
      if(a.s===b.s&&a.e===b.e&&a.l.join('\n')===b.l.join('\n'))out.push(...a.l);
      else{conflict=true;out.push('<<<<<<< '+labels[0],...B.slice(s,a.s),...a.l,...B.slice(a.e,e),'=======',...B.slice(s,b.s),...b.l,...B.slice(b.e,e),'>>>>>>> '+labels[1])}
      pos=e;i++;j++;
    }else if(a&&(!b||a.s<b.s)){out.push(...B.slice(pos,a.s),...a.l);pos=a.e;i++}
    else{out.push(...B.slice(pos,b.s),...b.l);pos=b.e;j++}
  }
  out.push(...B.slice(pos));
  return {text:out.join('\n'),conflict};
}

// Three-way merge of whole trees ({path:content}). Returns the merged tree and the conflicted paths.
export function mergeTrees(base,ours,theirs,labels){
  const tree={},conflicts=[];
  for(const p of [...new Set([...Object.keys(base),...Object.keys(ours),...Object.keys(theirs)])].sort()){
    const b=base[p],o=ours[p],t=theirs[p];let res;
    if(o===t)res=o;
    else if(o===b)res=t;
    else if(t===b)res=o;
    else if(o===undefined||t===undefined){res=o===undefined?t:o;conflicts.push(p)}   // modified on one side, deleted on the other
    else{const m=merge3(b===undefined?'':b,o,t,labels);res=m.text;if(m.conflict)conflicts.push(p)}
    if(res!==undefined)tree[p]=res;
  }
  return {tree,conflicts};
}

// A simple unified-style diff for one file (whole file shown, changed lines marked).
export function unified(path,a,b){
  const ops=diff(toLines(a),toLines(b));if(!ops.some(o=>o.t!==' '))return [];
  return ['diff --git a/'+path+' b/'+path,'--- '+(a===undefined?'/dev/null':'a/'+path),'+++ '+(b===undefined?'/dev/null':'b/'+path),...ops.map(o=>o.t+o.l)];
}
