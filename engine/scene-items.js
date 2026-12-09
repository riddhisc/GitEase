// Scene items: the tiny building blocks lessons use to describe a commit diagram.
// Pure data, no DOM, so lessons and tests can import it anywhere.
//   N = commit node   E = edge between two nodes   P = branch/HEAD pill
//   X = text label    TIP = branch pill (+ optional HEAD pill)   fk = the A-B-C-D-E fork used in several lessons
export const N=(p,id,x,y,c)=>({t:'n',k:'n'+p+id,id,x,y,c:c||''});
export const E=(p,a,b,d)=>({t:'e',k:'e'+p+a+b,a:'n'+p+a,b:'n'+p+b,d});
export const P=(p,key,txt,c,x,y)=>({t:'p',k:'p'+p+key,txt,c,x,y});
export const X=(k,txt,x,y,c)=>({t:'x',k:'x'+k,txt,x,y,c});
export const TIP=(p,name,c,x,y,head,up)=>{const yy=up?y-30:y+24,r=[P(p,name,name,c,x-22,yy)];if(head)r.push(P(p,'H','HEAD','h',x+24,yy));return r};
export const fk=(p,o,cc)=>{const m=o+104,f=o+52;return[N(p,'A',30,m),N(p,'B',80,m),N(p,'D',130,m),N(p,'C',130,f,cc),N(p,'E',180,f,cc),E(p,'A','B'),E(p,'B','D'),E(p,'B','C'),E(p,'C','E')]};
