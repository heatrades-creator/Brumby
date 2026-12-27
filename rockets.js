/* A side view of each rocket in fleet.js. They're only to look at for now, so they're simple drawings, in a 140 by 64 box, facing right. The planes are in models.js.
   Each is a list of [colour, path]. Colours: a = main paint, b = second paint, g = glass, k = dark, m = metal, w = shadow. A path with no z is a line.
   A body is a list of [x, top, bottom] from the tail to the nose. Where the top meets the bottom at an end, that end is rounded off. */
const ROCKETS=(()=>{
const n1=v=>Math.round(v*10)/10,wheel=(x,y,r=5)=>['k',`M${n1(x-r)} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`],hub=(x,y,r=2)=>['m',`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`];
/* a smooth curve through the points that never bulges past them */
function curve(p,k){const n=p.length,x=p.map(q=>q[0]),y=p.map(q=>q[k]),d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(y[i+1]-y[i])/(x[i+1]-x[i]);m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return v=>{let i=0;while(i<n-2&&v>x[i+1])i++;const h=x[i+1]-x[i],t=(v-x[i])/h,u=1-t;return y[i]*(1+2*t)*u*u+m[i]*h*t*u*u+y[i+1]*t*t*(3-2*t)-m[i+1]*h*t*t*u}}
function shape(p){const n=p.length,rn=p[n-1][1]===p[n-1][2],rt=p[0][1]===p[0][2],mid=p.map(([x,a,b])=>[x,(a+b)/2,(b-a)/2]),c=curve(mid,1),q=mid.slice(rt?1:0,rn?n-1:n),h=q.length>1?curve(q,2):()=>q[0][2],x0=p[0][0],x1=p[n-1][0],a=p[1][0],b=p[n-2][0];
  return{x0,x1,a:rt?a:x0,b:rn?b:x1,at:x=>{const m=c(x),t=rn&&x>b?q.at(-1)[2]*Math.sqrt(Math.max(0,1-((x-b)/(x1-b))**2)):rt&&x<a?q[0][2]*Math.sqrt(Math.max(0,1-((a-x)/(a-x0))**2)):h(x);return[m-t,m+t]}}}
/* the body, or a slice of it: from 0 at the top to 1 at the bottom, and between two places along it */
function body(p,f=0,g=1,from=-9,to=999){const s=shape(p),lo=Math.max(s.x0,from),hi=Math.min(s.x1,to),xs=new Set([lo,hi]);for(let x=Math.ceil(lo/3)*3;x<hi;x+=3)xs.add(x);for(let i=1;i<9;i++){const e=Math.sin(i/9*Math.PI/2);xs.add(s.b+(s.x1-s.b)*e);xs.add(s.a-(s.a-s.x0)*e)}
  const l=[...xs].filter(x=>x>=lo&&x<=hi).sort((a,b)=>a-b),y=(x,k)=>{const[t,b]=s.at(x);return n1(x)+' '+n1(t+(b-t)*k)};return'M'+l.map(x=>y(x,f)).join('L')+'L'+l.reverse().map(x=>y(x,g)).join('L')+'z'}
/* straight edges with rounded corners */
const poly=(p,r=1.5)=>{const n=p.length,to=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,k=Math.min(r,d/2)/d;return n1(a[0]+(b[0]-a[0])*k)+' '+n1(a[1]+(b[1]-a[1])*k)};return p.map((q,i)=>(i?'L':'M')+to(q,p[(i+n-1)%n])+`Q${q[0]} ${q[1]} `+to(q,p[(i+1)%n])).join('')+'z'};
const line=(...p)=>'M'+p.map(q=>q.join(' ')).join('L');
const gear=(...l)=>l.flatMap(([x,y,r=5,lean=0])=>[['m',line([x-lean,y],[x,60-r])],wheel(x,60-r,r),...(r>3?[hub(x,60-r,r*.4)]:[])]);
const P={};
const add=(id,s)=>P[id]={s};

{const b=[[10,26,40],[30,25,41],[92,25,40],[108,26,39],[132,33,33]];
add('x15',[['b',poly([[6,6],[24,8],[30,26],[12,26]],1)],['b',poly([[10,40],[30,40],[26,54],[8,55]],1)],['a',body(b)],['k',poly([[4,28],[11,27],[11,39],[4,38]],1)],['k',body(b,.14,.34,100,112)],['b',poly([[48,32],[78,32],[64,36],[46,36]],1)],['b',poly([[10,32],[34,32],[20,37],[4,37]],1)]])}
add('mercury',[['k',poly([[0,27],[10,28],[10,37],[0,38]],1)],['b',poly([[8,16],[22,24],[22,41],[8,49]],1)],['a',poly([[14,24],[92,24],[92,41],[14,41]],1)],['b','M40 24h7v17h-7zM78 24h7v17h-7z'],['k',poly([[92,23],[96,23],[108,29],[108,36],[96,42],[92,42]],1)],['m',poly([[108,30],[114,30],[114,35],[108,35]],.6)],['m','M114 32.500H138M114 30l14 2.500M114 35l14 -2.500'],['g','M99 28h4v4h-4z']]);
add('gemini',[['k',poly([[0,22],[8,25],[8,31],[0,33]],1)],['k',poly([[0,33],[8,34],[8,40],[0,43]],1)],['m',poly([[7,22],[70,22],[70,43],[7,43]],1)],['a',poly([[70,22],[104,22],[104,43],[70,43]],1)],['b','M30 22h5v21h-5zM70 22h4v21h-4zM96 22h4v21h-4z'],['a',poly([[104,23],[116,27],[128,29],[128,36],[116,38],[104,42]],1)],['k',poly([[128,29],[138,30],[138,35],[128,36]],1)],['g','M112 28h5v3h-5z']]);
add('saturn',[['k',poly([[0,17],[8,21],[8,29],[0,31]],1)],['k',poly([[0,34],[8,36],[8,44],[0,48]],1)],['b',poly([[4,8],[16,17],[16,22],[8,22]],1)],['b',poly([[4,57],[16,48],[16,43],[8,43]],1)],['a',poly([[7,17],[56,17],[56,48],[7,48]],1)],['k','M20 17h7v31h-7zM50 17h6v31h-6z'],['a',poly([[56,17],[84,17],[90,23],[90,42],[84,48],[56,48]],1)],['b','M62 17h4v31h-4z'],['a',poly([[90,23],[106,23],[116,27],[116,38],[106,42],[90,42]],1)],['k','M92 23h3v19h-3z'],['m',poly([[116,28],[121,28],[127,31],[127,34],[121,37],[116,37]],1)],['m','M127 32.500H140']]);
{const b=[[10,26,42],[28,25,44],[96,25,44],[112,29,44],[128,37,43],[133,40,40]];
add('shuttle',[['b',poly([[2,2],[14,2],[36,26],[16,28]],1)],['k',poly([[2,24],[11,27],[11,34],[3,34]],1)],['k',poly([[2,35],[11,35],[11,43],[3,45]],1)],['a',body(b)],['a','M10 28C12 18 28 18 36 26z'],['k',body(b,.8,1)],['k',body(b,.16,.44,108,117)],['w','M42 27h58v2h-58z'],['b','M62 32h16v3h-16z'],['k',poly([[14,42],[46,40],[84,42],[60,47],[12,47]],1)],...gear([44,46,4.5],[112,44,4])])}
add('sls',[['k',poly([[0,24],[8,26],[8,38],[0,40]],1)],['b',poly([[6,20],[90,20],[96,23],[116,32.500],[96,42],[90,45],[6,45]],1)],['m',poly([[2,38],[72,38],[82,43],[72,48],[2,48]],2)],['m',poly([[2,17],[72,17],[82,22],[72,27],[2,27]],2)],['k','M20 38h3v10h-3zM42 38h3v10h-3zM20 17h3v10h-3zM42 17h3v10h-3z'],['a',poly([[96,24],[106,24],[116,28],[122,31],[122,34],[116,37],[106,41],[96,41]],1)],['m','M122 32.500H140']]);
return P})();
if(typeof module==='object')module.exports=ROCKETS;
