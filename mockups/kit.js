/* Builds a plane out of numbers. Everything is measured in the pixels of a real three-view drawing: X runs from the nose to the tail, Y runs down and Z runs out from the middle.
   ref says how many of those pixels make a metre, which X is the middle and where the ground is, so what comes out is in metres: x forward, y up, z to starboard.
   Skins are painted flat, in the same pixels, and wrapped on: the side view on the body and fin, the plan view on the wings and tail. The side one is painted twice, port then starboard, and the plan one is top then underneath. */
const KIT=(()=>{
const mix=(a,b,t)=>a+(b-a)*t,sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return a.map(v=>v/l)};
/* a smooth curve through points that never bulges past them */
function curve(x,y){const n=x.length;if(n<2)return()=>y[0];const d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(y[i+1]-y[i])/(x[i+1]-x[i]);m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return v=>{if(v<=x[0])return y[0];if(v>=x[n-1])return y[n-1];let i=0;while(i<n-2&&v>x[i+1])i++;const h=x[i+1]-x[i],t=(v-x[i])/h,u=1-t;return y[i]*(1+2*t)*u*u+m[i]*h*t*u*u+y[i+1]*t*t*(3-2*t)-m[i+1]*h*t*t*u}}
/* a wing's cross-section: half thickness from the front, 0, to the back, 1 */
const foil=s=>5*(.2969*Math.sqrt(s)-.126*s-.3516*s*s+.2843*s**3-.1036*s**4);

function make(ref,skin){const G=new Map(),A={};let part='',not='';
const W=p=>[(ref.x-p[0])/ref.s,(ref.g-p[1])/ref.s,p[2]/ref.s];
const uvSide=(p,star)=>[(p[0]-skin.side[0])/skin.side[2],((p[1]-skin.side[1])/skin.side[3]+(star?1:0))/2],uvPlan=(p,low)=>[(p[0]-skin.plan[0])/skin.plan[2],((Math.abs(p[2])-skin.plan[1])/skin.plan[3]+(low?1:0))/2];
const bin=mat=>{const k=[part,not,mat].join('|');if(!G.has(k))G.set(k,{part,not,mat,pos:[],nrm:[],uv:[],idx:[]});return G.get(k)};
/* a sheet of points, row by row, with smooth normals. uv gives each point its place on a skin */
function sheet(rows,mat,uv,face){const g=bin(mat),b=g.pos.length/3,n=rows.length,m=rows[0].length,w=rows.map(r=>r.map(W)),nn=[];let turn=0;
  const mid=w.map(r=>r.reduce((a,p)=>add(a,p),[0,0,0]).map(v=>v/m));
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const wrap=len(sub(w[i][0],w[i][m-1]))<1e-6&&len(sub(w[i][0],w[i][m>>1]))>1e-6,d=(f)=>{for(let k=1;k<4;k++){const v=f(k);if(len(v)>1e-7)return v}return[0,0,0]};
    const J=k=>wrap?(j+k+m-1)%(m-1):Math.max(0,Math.min(m-1,j+k)),du=d(k=>sub(w[Math.min(n-1,i+k)][j],w[Math.max(0,i-k)][j])),near=i===0?1:i===n-1?n-2:i,row=len(sub(w[i][J(1)],w[i][J(-1)]))>1e-7?i:near,dv=d(k=>sub(w[row][J(k)],w[row][J(-k)]));
    const q=unit(cross(du,dv));nn.push(q);turn+=dot(q,face||sub(w[i][j],mid[i]))}
  const s=turn<0?-1:1;for(let i=0;i<n;i++)for(let j=0;j<m;j++){g.pos.push(...w[i][j]);g.nrm.push(...nn[i*m+j].map(v=>v*s));g.uv.push(...(uv?uv(rows[i][j],i,j):[0,0]))}
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=b+i*m+j,c=a+m,t=s>0?[a,c,a+1,a+1,c,c+1]:[a,a+1,c,a+1,c+1,c];g.idx.push(...t)}}
/* fills in the end of a tube */
function cap(ring,mat,face,uv){const c=ring.reduce((a,p)=>add(a,p),[0,0,0]).map(v=>v/ring.length);sheet([ring,ring.map(()=>c)],mat,uv,face)}
/* a body, from cuts across it: [X, top, bottom, half width, roundness of the top, roundness of the bottom, how far down it's widest]. 2 is an oval and 6 is nearly a box. An end with no width is rounded off */
function body(cuts,mat='side',{z=0,seg=30,step=6,y=0,both=0,ends=1}={}){cuts=cuts.map(([X,t,b,w,p=2,q=p,k=.5])=>[X,t+y,b+y,w,p,q,k]);const X=cuts.map(c=>c[0]),n=X.length,r0=cuts[0][3]===0,r1=cuts[n-1][3]===0,in0=r0?1:0,in1=r1?n-1:n,core=cuts.slice(in0,in1),xx=core.map(c=>c[0]);
  const f=[1,2,3,4,5,6].map(k=>curve(xx,core.map(c=>c[k]))),at=v=>{let[t,b,w,p,q,k]=f.map(g=>g(v));let e=1,cy;if(r0&&v<X[1]){e=Math.sqrt(Math.max(0,1-((X[1]-v)/(X[1]-X[0]))**2));cy=mix(cuts[0][1],t+(b-t)*k,1-((X[1]-v)/(X[1]-X[0]))**2)}if(r1&&v>X[n-2]){const u=(v-X[n-2])/(X[n-1]-X[n-2]);e=Math.sqrt(Math.max(0,1-u*u));cy=mix(cuts[n-1][1],t+(b-t)*k,1-u*u)}
    const m=cy??t+(b-t)*k;return{t:m-(b-t)*k*e,b:m+(b-t)*(1-k)*e,w:w*e,p,q,m}};
  const xs=new Set(X);for(let v=X[0];v<X[n-1];v+=step)xs.add(v);for(let i=0;i<=10;i++){const c=1-Math.cos(i/10*Math.PI/2);if(r0)xs.add(mix(X[0],X[1],c));if(r1)xs.add(mix(X[n-1],X[n-2],c))}const l=[...xs].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-3);
  const point=(v,h,side)=>{const s=at(v),c=Math.cos(h),q=Math.sin(h),e=2/(c>0?s.p:s.q);return[v,s.m+(c>0?s.t-s.m:s.b-s.m)*Math.abs(c)**e,z+side*s.w*q**e]};
  for(const side of[-1,1]){const rows=l.map(v=>Array.from({length:seg+1},(_,j)=>point(v,j/seg*Math.PI,side))),uv=mat==='side'?p=>uvSide(p,side>0):null;const g=rows;sheet(g,mat,uv,null);if(ends){if(!r0)cap(g[0],mat,[1,0,0],uv);if(!r1)cap(g[g.length-1],mat,[-1,0,0],uv)}}
  return{at,out:(v,Y)=>{const s=at(v),k=Y<s.m?(s.m-Y)/(s.m-s.t||1):(Y-s.m)/(s.b-s.m||1),e=Y<s.m?s.p:s.q;return s.w*Math.max(0,1-Math.min(1,k)**e)**(1/e)}}}
/* a wing from cross-sections. o is the front edge, c the way back to the rear edge, u the way up by half its thickness, and b how far it's humped */
function blade(st,mat,uvOf,K=14){const ring=({o,c,u,b=0})=>{const r=[];for(let i=-K;i<=K;i++){const s=(1-Math.cos(Math.abs(i)/K*Math.PI))/2,h=foil(s)*(i<0?1:-1)+b*4*s*(1-s);r.push([0,1,2].map(k=>o[k]+c[k]*s+u[k]*h*2))}return r};
  sheet(st.map(ring),mat,uvOf&&((p,i,j)=>uvOf(p,j<=K)))}
/* wings and tails: [Z, front X, back X, Y, thickness]. tip rounds the end off over that many pixels */
function wing(st,{mat='plan',tip=8,n=16,hump=0,smooth=0,sides=[-1,1],twist=0}={}){const z=st.map(s=>s[0]),f=[1,2,3,4].map(k=>smooth?curve(z,st.map(s=>s[k])):v=>{let i=0;while(i<z.length-2&&v>z[i+1])i++;const t=Math.max(0,Math.min(1,(v-z[i])/(z[i+1]-z[i])));return mix(st[i][k],st[i+1][k],t)}),end=z[z.length-1],zs=new Set(z);for(let i=0;i<=n;i++)zs.add(mix(z[0],end,smooth?Math.sin(i/n*Math.PI/2):i/n));
  const l=[...zs].sort((a,b)=>a-b).map(v=>[v,...f.map(g=>g(v)),1]);if(tip){const e=l[l.length-1];for(let i=1;i<=6;i++){const a=i/6*Math.PI/2;l.push([end+tip*Math.sin(a),e[1]+tip*.9*(1-Math.cos(a)),e[2]-tip*.5*(1-Math.cos(a)),e[3],e[4]*Math.max(.02,Math.cos(a)),1])}}
  for(const s of sides)blade(l.map(([v,a,b,Y,t])=>({o:[a,Y,s*v],c:[b-a,twist*(v/end)*(b-a),0],u:[0,-t/2,0],b:hump})),mat,mat==='plan'?uvPlan:null)}
/* a fin: [Y, front X, back X, thickness] */
function fin(st,{mat='side',z=0,n=22,tip=4,smooth=1}={}){const y=st.map(s=>s[0]),lo=y[0]>y[1]?-1:1,f=[1,2,3].map(k=>curve(y.map(v=>v*lo),st.map(s=>s[k]))),ys=new Set(y);for(let i=0;i<=n;i++)ys.add(mix(y[0],y[y.length-1],i/n));const l=[...ys].sort((a,b)=>(a-b)*lo).map(v=>[v,...f.map(g=>g(v*lo))]);
  if(tip){const e=l[l.length-1];for(let i=1;i<=5;i++){const a=i/5*Math.PI/2;l.push([e[0]+lo*tip*Math.sin(a),e[1]+tip*(1-Math.cos(a)),e[2]-tip*.3*(1-Math.cos(a)),e[3]*Math.max(.02,Math.cos(a))])}}
  blade(l.map(([Y,a,b,t])=>({o:[a,Y,z],c:[b-a,0,0],u:[0,0,-t/2]})),mat,mat==='side'?uvSide:null)}
/* anything turned on a lathe: [along, radius]. ax is x for engines and tanks, z for wheels. squash moves a point on the ring */
function lathe(pr,[X,Y,Z],mat,{ax='x',seg=36,sm=5,squash=null,uv=null}={}){const l=[];if(sm)for(let i=0;i<pr.length-1;i++){const p=[pr[Math.max(0,i-1)],pr[i],pr[i+1],pr[Math.min(pr.length-1,i+2)]];for(let k=0;k<sm;k++){const t=k/sm,h=a=>.5*(2*p[1][a]+(p[2][a]-p[0][a])*t+(2*p[0][a]-5*p[1][a]+4*p[2][a]-p[3][a])*t*t+(3*p[1][a]-p[0][a]-3*p[2][a]+p[3][a])*t**3);l.push([h(0),Math.max(0,h(1))])}}l.push(...(sm?[pr[pr.length-1]]:pr));
  sheet(l.map(([a,r])=>Array.from({length:seg+1},(_,j)=>{const h=j/seg*2*Math.PI;let s=Math.sin(h)*r,c=-Math.cos(h)*r;if(squash)[c,s]=squash(c,s,r,a);return ax==='x'?[X+a,Y+c,Z+s]:[X+s,Y+c,Z+a]})),mat,uv)}
/* a strut from one point to another: w is how deep it is front to back, h how thick */
function strut(a,b,w,h,mat='m',w2=w,h2=h){const d=unit(sub(b,a)),f=unit(sub([1,0,0],d.map(v=>v*d[0]))),u=cross(d,f),ring=(p,w,h)=>Array.from({length:17},(_,j)=>{const t=j/16*2*Math.PI;return add(add(p,f,Math.cos(t)*w/2),u,Math.sin(t)*h/2)});sheet([ring(a,w,h),ring(add(a,sub(b,a),.5),(w+w2)/2,(h+h2)/2),ring(b,w2,h2)],mat);cap(ring(a,w,h),mat,sub(a,b));cap(ring(b,w2,h2),mat,sub(b,a))}
/* a bent pipe through points */
function pipe(p,r,mat='m',open='k'){const seg=14,rings=[];const l=[];for(let i=0;i<p.length-1;i++)for(let k=0;k<6;k++){const t=k/6,q=[p[Math.max(0,i-1)],p[i],p[i+1],p[Math.min(p.length-1,i+2)]];l.push([0,1,2].map(a=>.5*(2*q[1][a]+(q[2][a]-q[0][a])*t+(2*q[0][a]-5*q[1][a]+4*q[2][a]-q[3][a])*t*t+(3*q[1][a]-q[0][a]-3*q[2][a]+q[3][a])*t**3)))}l.push(p[p.length-1]);
  let up=[0,.3,1];l.forEach((c,i)=>{const d=unit(sub(l[Math.min(l.length-1,i+1)],l[Math.max(0,i-1)])),f=unit(cross(d,up)),u=cross(f,d);up=u;rings.push(Array.from({length:seg+1},(_,j)=>{const t=j/seg*2*Math.PI;return add(add(c,f,Math.cos(t)*r),u,Math.sin(t)*r)}))});sheet(rings,mat);cap(rings[rings.length-1],open,[-1,-.3,0])}
function wheel(X,Y,Z,r,w,hub='m'){lathe([[-w*.55,r*.55],[-w*.9,r*.66],[-w,r*.82],[-w*.72,r*.96],[0,r],[w*.72,r*.96],[w,r*.82],[w*.9,r*.66],[w*.55,r*.55]],[X,Y,Z],'t',{ax:'z',sm:3});lathe([[-w*.5,0],[-w*.62,r*.2],[-w*.4,r*.32],[-w*.6,r*.56],[w*.6,r*.56],[w*.4,r*.32],[w*.62,r*.2],[w*.5,0]],[X,Y,Z],hub,{ax:'z',sm:0,seg:24})}
/* a propeller. bend sweeps the tips back */
function prop(X,Y,Z,R,n,{turn=.6,mat='k',wide=1,bend=0,pitch=.95,tips=''}={}){for(let i=0;i<n;i++){const a=turn+i/n*2*Math.PI,out=[0,-Math.cos(a),Math.sin(a)],side=[0,Math.sin(a),Math.cos(a)];const st=(lo,hi,m)=>{const l=[];for(let k=0;k<=m;k++){const q=mix(lo,hi,k/m),r=q*R,w=R*wide*(.06+.095*Math.sin(Math.min(1,q*1.25)*Math.PI*.62))*(q>.86?Math.sqrt(Math.max(.012,1-((q-.86)/.141)**2)):1),b=Math.atan(pitch/(2*Math.PI*q)*1.55),c=add([Math.sin(b),0,0],side,Math.cos(b)),u=add([Math.cos(b),0,0],side,-Math.sin(b)),t=w*mix(.42,.09,Math.min(1,q*1.35)),o=add(add([X,Y,Z],out,r),side,-bend*R*Math.max(0,q-.45)**2);l.push({o:add(o,c,-w*.45),c:c.map(v=>v*w),u:u.map(v=>-v*t/2)})}return l};
  blade(st(.05,tips?.93:1,18),mat,null,8);if(tips)blade(st(.93,1,8),tips,null,8)}}
return{A,body,wing,fin,lathe,strut,pipe,wheel,prop,blade,sheet,cap,W,uvSide,uvPlan,
  /* what follows belongs to one of the five parts, or to the plane until that part's fitted */
  fit(p,f){part=p;f();part=''},until(p,f){not=p;f();not=''},spot(p,at){A[p]=W(at)},
  done:()=>[...G.values()].map(g=>({...g,pos:new Float32Array(g.pos),nrm:new Float32Array(g.nrm),uv:new Float32Array(g.uv),idx:new Uint32Array(g.idx)}))}}

/* ---------- painting ---------- */
/* a brush for a skin. pass 0 lays down colour, and pass 1 how metallic and how rough it is, with lines in the third channel */
function brush(cx,pass,ink,flip,lines=1){const use=k=>{const m=ink(k);return pass?`rgb(${m[1]*255|0},${m[2]*255|0},0)`:m[0]},trace=p=>{const q=new Path2D();if(typeof p==='string')q.addPath(new Path2D(p));else{p.forEach((v,i)=>i?q.lineTo(...v):q.moveTo(...v));q.closePath()}return q};
  const B={cx,pass,flip,fill(k,...p){cx.fillStyle=use(k);for(const q of p)cx.fill(trace(q))},
  /* a panel line. A dark hairline with a light one beside it, so it looks cut in */
  line(w,...p){if(!lines)return;for(const q of p){const o=typeof q==='string'?new Path2D(q):(()=>{const l=new Path2D();q.forEach((v,i)=>i?l.lineTo(...v):l.moveTo(...v));return l})();if(pass){cx.globalCompositeOperation='lighter';cx.strokeStyle='rgb(0,0,255)';cx.lineWidth=w;cx.stroke(o);cx.globalCompositeOperation='source-over'}else{cx.save();cx.translate(0,w*.8);cx.strokeStyle='rgba(255,255,255,.28)';cx.lineWidth=w;cx.stroke(o);cx.restore();cx.strokeStyle='rgba(18,22,34,.5)';cx.lineWidth=w;cx.stroke(o)}}},
  rivets(w,gap,...p){if(!lines||pass)return;cx.save();cx.setLineDash([w,gap]);cx.strokeStyle='rgba(18,22,34,.28)';cx.lineWidth=w;for(const q of p){cx.beginPath();q.forEach((v,i)=>i?cx.lineTo(...v):cx.moveTo(...v));cx.stroke()}cx.restore()},
  box(x,y,w,h,r=2){const o=new Path2D();o.roundRect(x,y,w,h,r);return o},
  glass(p,rim='k',w=1.4){const q=p instanceof Path2D?p:trace(p);cx.fillStyle=use('g');cx.fill(q);if(w){cx.strokeStyle=use(rim);cx.lineWidth=w;cx.lineJoin='round';cx.stroke(q);if(pass){cx.globalCompositeOperation='lighter';cx.strokeStyle='rgb(0,0,255)';cx.stroke(q);cx.globalCompositeOperation='source-over'}}},
  disc(k,x,y,r){cx.fillStyle=use(k);cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()},
  /* fades something in: smoke stains, sun and dust */
  soft(rgb,a,x0,y0,x1,y1,p){if(pass)return;const g=cx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);cx.fillStyle=g;cx.fill(trace(p))},
  text(k,s,x,y,size,font='700',gap=0){cx.save();cx.translate(x,y);if(flip)cx.scale(-1,1);cx.fillStyle=use(k);cx.font=`${font} ${size}px "Barlow Condensed","Arial Narrow",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';if('letterSpacing'in cx)cx.letterSpacing=gap+'px';cx.fillText(s,0,0);cx.restore()}};return B}
/* both passes of a skin. size is its width in texels */
function skins(P,ink,size=2048,lines=1){const out={};for(const k of['side','plan']){const[x,y,w,h]=P.skin[k],hh=Math.round(size*h/w);out[k]=[0,1].map(pass=>{const c=document.createElement('canvas');c.width=size;c.height=hh*2;const cx=c.getContext('2d');for(const half of[0,1]){cx.save();cx.beginPath();cx.rect(0,half*hh,size,hh);cx.clip();cx.translate(0,half*hh);cx.scale(size/w,size/w);cx.translate(-x,-y);P.paint[k](brush(cx,pass,ink,k==='side'&&!half,lines),half);cx.restore()}return c})}return out}
return{make,skins,curve,mix}})();
if(typeof module==='object')module.exports=KIT;
