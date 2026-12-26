/* A hand-drawn spinning globe on canvas. Land outlines: Natural Earth 1:110m (public domain). */
const Globe=(()=>{
const R=Math.PI/180, V=(lo,la)=>[Math.cos(la*R)*Math.sin(lo*R),Math.sin(la*R),Math.cos(la*R)*Math.cos(lo*R)];
let land=null,cv,cx,W=0,H=0,D=1,raf=0,run=null,lon=134,lat=-20,tl=134,tt=-20,drag=null,free=0,last=0,stars=[],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const slerp=(a,b,t)=>{const d=Math.min(1,Math.max(-1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),o=Math.acos(d);if(o<1e-4)return a;const s=Math.sin(o),x=Math.sin((1-t)*o)/s,y=Math.sin(t*o)/s;return[a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y]};
async function load(){if(!land){const r=await fetch('world.json');land=(await r.json()).map(p=>({oz:p[0][0]>112&&p[0][0]<155&&p[0][1]<-9&&p[0][1]>-45,v:p.map(q=>V(q[0],q[1]))}))}}
function size(){const b=cv.getBoundingClientRect();D=Math.min(2,devicePixelRatio||1);W=b.width;H=b.height;cv.width=W*D;cv.height=H*D;stars=Array.from({length:70},(_,i)=>[(i*97.3%1)*W||((i*61)%100)/100*W,((i*37)%100)/100*H,.4+((i*13)%10)/9])}
function draw(t){const r=Math.min(H*.47,W*.4),X=W*.58,Y=H*.5,cl=Math.cos(lon*R),sl=Math.sin(lon*R),cp=Math.cos(lat*R),sp=Math.sin(lat*R);
  const P=(v,k=1)=>{const x=v[0]*cl-v[2]*sl,z0=v[0]*sl+v[2]*cl,y=v[1]*cp-z0*sp,z=v[1]*sp+z0*cp;return[X+x*r*k,Y-y*r*k,z,x,y]};
  cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
  cx.fillStyle='#ffe9c9';for(const s of stars){cx.globalAlpha=.25+.45*s[2]*(still?1:.6+.4*Math.sin(t/900+s[0]));cx.fillRect(s[0],s[1],s[2]*1.6,s[2]*1.6)}cx.globalAlpha=1;
  let g=cx.createRadialGradient(X,Y,r*.96,X,Y,r*1.22);g.addColorStop(0,'rgba(255,164,92,.6)');g.addColorStop(.35,'rgba(226,98,70,.22)');g.addColorStop(1,'rgba(226,98,70,0)');cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,r*1.22,0,7);cx.fill();
  g=cx.createRadialGradient(X-r*.4,Y-r*.45,r*.1,X,Y,r);g.addColorStop(0,'#2f9aa0');g.addColorStop(.55,'#1c5f79');g.addColorStop(1,'#1b2c55');cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,r,0,7);cx.fill();
  cx.save();cx.beginPath();cx.arc(X,Y,r,0,7);cx.clip();
  cx.strokeStyle='rgba(255,255,255,.1)';cx.lineWidth=1;cx.beginPath();const seg=(f)=>{let on=0;for(let i=0;i<=48;i++){const p=P(f(i/48));if(p[2]>0){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}};
  for(let a=0;a<360;a+=30)seg(q=>V(a,-80+160*q));for(let a=-60;a<=60;a+=30)seg(q=>V(360*q,a));cx.stroke();
  /* land: walk each outline, and follow the edge of the globe where it goes over the horizon */
  for(const l of land||[]){const q=l.v.map(v=>P(v)),n=q.length;let s0=q.findIndex((p,i)=>p[2]>0&&q[(i+n-1)%n][2]<=0),all=s0<0;if(all&&q[0][2]<=0)continue;if(all)s0=0;
    const edge=(p,o)=>{const u=p[2]/(p[2]-o[2]),x=p[3]+(o[3]-p[3])*u,y=p[4]+(o[4]-p[4])*u;return Math.atan2(-y,x)};
    cx.beginPath();let start=1,out=null,first=null;
    for(let i=0;i<n;i++){const p=q[(s0+i)%n],o=q[(s0+i+n-1)%n];
      if(p[2]>0){if(!all&&o[2]<=0){const e=edge(p,o);if(out===null){first=e;cx.moveTo(X+Math.cos(e)*r,Y+Math.sin(e)*r)}else{const d=((e-out+3*Math.PI)%(2*Math.PI))-Math.PI;cx.arc(X,Y,r,out,e,d<0)}}
        start&&all?cx.moveTo(p[0],p[1]):cx.lineTo(p[0],p[1]);start=0}
      else if(o[2]>0&&i){out=edge(o,p);cx.lineTo(X+Math.cos(out)*r,Y+Math.sin(out)*r)}}
    if(!all&&q[(s0+n-1)%n][2]<=0&&out!==null){const d=((first-out+3*Math.PI)%(2*Math.PI))-Math.PI;cx.arc(X,Y,r,out,first,d<0)}
    cx.closePath();cx.fillStyle=l.oz?'#e06a35':'#d9a65a';cx.fill();cx.strokeStyle=l.oz?'#ffb071':'#f3cf8e';cx.lineWidth=.8;cx.stroke()}
  g=cx.createLinearGradient(X-r*.6,Y-r*.6,X+r*.8,Y+r*.8);g.addColorStop(0,'rgba(255,232,190,.2)');g.addColorStop(.45,'rgba(20,8,40,0)');g.addColorStop(1,'rgba(20,8,40,.72)');cx.fillStyle=g;cx.fillRect(X-r,Y-r,2*r,2*r);cx.restore();
  if(!run)return;
  const S=run.stops.map(s=>V(s[2],s[1]));
  const arc=(a,b,f)=>{const n=40,lift=.1+.12*Math.acos(Math.min(1,Math.max(-1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))/Math.PI*2;let on=0;cx.beginPath();for(let i=0;i<=n*f;i++){const q=i/n,p=P(slerp(a,b,q),1+lift*Math.sin(Math.PI*q));if(p[2]>-.05){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}cx.stroke();return lift};
  cx.lineCap='round';
  for(let i=0;i<S.length-1;i++){const done=run.done[i],now=i===run.at;if(now)continue;cx.setLineDash(done?[]:[1,7]);cx.strokeStyle=done?'rgba(255,194,90,.85)':'rgba(255,255,255,.3)';cx.lineWidth=done?2:1.6;arc(S[i],S[i+1],1)}
  for(let i=0;i<S.length;i++){const p=P(S[i]);if(p[2]<.02)continue;const hot=i===run.at||i===run.at+1;cx.setLineDash([]);cx.fillStyle=hot?'#fff':i<=run.at?'#ffc25a':'rgba(255,255,255,.5)';cx.beginPath();cx.arc(p[0],p[1],hot?3.6:2.3,0,7);cx.fill()}
  if(run.at<S.length-1){const a=S[run.at],b=S[run.at+1];cx.strokeStyle='#fff';cx.lineWidth=2.4;cx.setLineDash([7,7]);cx.lineDashOffset=still?0:-t/40;const lift=arc(a,b,1);cx.setLineDash([]);
    const f=Math.max(.02,Math.min(.98,run.f)),k=q=>P(slerp(a,b,q),1+lift*Math.sin(Math.PI*q)),p=k(f),q=k(Math.min(1,f+.03)),o=k(Math.max(0,f-.03));
    if(p[2]>-.02){cx.save();cx.translate(p[0],p[1]);cx.rotate(Math.atan2(q[1]-o[1],q[0]-o[0])+Math.PI/2);cx.scale(1.35,1.35);cx.shadowColor='rgba(0,0,0,.5)';cx.shadowBlur=6;cx.shadowOffsetY=5;cx.fillStyle=run.paint||'#fff';cx.beginPath();cx.moveTo(0,-13);cx.bezierCurveTo(3,-10,2.6,-6,2.6,-4);cx.lineTo(15,0);cx.lineTo(15,3.500);cx.lineTo(2.400,3);cx.lineTo(1.600,10);cx.lineTo(6,12.500);cx.lineTo(6,14.500);cx.lineTo(-6,14.500);cx.lineTo(-6,12.500);cx.lineTo(-1.600,10);cx.lineTo(-2.400,3);cx.lineTo(-15,3.500);cx.lineTo(-15,0);cx.lineTo(-2.600,-4);cx.bezierCurveTo(-2.600,-6,-3,-10,0,-13);cx.fill();cx.shadowColor='transparent';cx.fillStyle='#d8432f';cx.fillRect(9,.2,2.600,3);cx.fillRect(-11.600,.2,2.600,3);cx.fillRect(-1,5,2,8);cx.restore()}
    cx.font='700 13px "Barlow Condensed",sans-serif';cx.textBaseline='middle';
    const lab=(s,v,side)=>{const p=P(v);if(p[2]<.12)return;const w=cx.measureText(s).width+12;let x=side<0?p[0]-w-9:p[0]+9;const y=p[1]+(side<0?11:-11);x=Math.max(y>H*.4?W*.42:4,Math.min(W-w-4,x));cx.fillStyle='rgba(32,16,44,.86)';cx.beginPath();cx.roundRect?cx.roundRect(x,y-10,w,20,5):cx.rect(x,y-10,w,20);cx.fill();cx.fillStyle='#fff';cx.fillText(s,x+6,y+1)};
    const A=P(a),B=P(b);lab(run.stops[run.at][0],a,A[0]<=B[0]?-1:1);lab(run.stops[run.at+1][0],b,A[0]<=B[0]?1:-1)}
}
function aim(){if(!run)return;const S=run.stops,i=Math.min(run.at,S.length-2),m=slerp(V(S[i][2],S[i][1]),V(S[i+1][2],S[i+1][1]),.5);tl=Math.atan2(m[0],m[2])/R;tt=Math.max(-55,Math.min(55,Math.asin(m[1])/R))*.85}
function loop(t){raf=0;if(!cv?.isConnected||document.hidden)return;const vis=cv.getBoundingClientRect();if(vis.bottom<0){raf=requestAnimationFrame(loop);return}
  if(t-last>30||still){last=t;if(!drag){if(t<free){}else{const w=still?0:Math.sin(t/4200)*7;let d=((tl+w-lon+540)%360)-180;lon+=d*(still?1:.06);lat+=(tt-lat)*(still?1:.06)}}draw(t)}
  if(!still||drag||t<free)raf=requestAnimationFrame(loop)}
const kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
document.addEventListener('visibilitychange',()=>document.hidden||kick());
return{async mount(el,r){cv=el;cx=el.getContext('2d');run=r;const first=!land;size();aim();if(first||still){lon=tl-(still?0:70);lat=tt}
  el.onpointerdown=e=>{drag=[e.clientX,e.clientY,lon,lat];el.setPointerCapture(e.pointerId);kick()};el.onpointermove=e=>{if(!drag)return;lon=drag[2]-(e.clientX-drag[0])*.45;lat=Math.max(-80,Math.min(80,drag[3]+(e.clientY-drag[1])*.35));kick()};el.onpointerup=el.onpointercancel=()=>{drag=null;free=performance.now()+2200;kick()};
  /* an iPhone hands any up-and-down wobble to the page and drops the drag, unless a sideways drag claims the touch in its first few points */
  let ax='',p0=[0,0];el.addEventListener('touchstart',e=>{ax=e.touches.length>1?'y':'';p0=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
  el.addEventListener('touchmove',e=>{const x=Math.abs(e.touches[0].clientX-p0[0]),y=Math.abs(e.touches[0].clientY-p0[1]);if(!ax&&Math.max(x,y)>=5)ax=x>y?'x':'y';if(ax==='x'&&e.cancelable)e.preventDefault()},{passive:false});
  kick();try{await load();await document.fonts?.ready;kick()}catch(e){console.warn('map',e)}},resize(){if(cv?.isConnected){size();kick()}}}})();
