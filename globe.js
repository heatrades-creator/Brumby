/* A hand-drawn spinning globe on canvas. Land outlines and most capitals: Natural Earth (public domain).
   It's drawn in one place at a time: behind Brumby, or filling the screen, where it zooms.
   run is the route: stops, which are done, how far along you are, side, a hop that's drawn over the top of it, and park, where the plane is when she isn't on either.
   tank is for the full screen: how far one full tank gets her, the fuel stops worth showing, and the way to the city you've tapped.
   clk is the When screen: one flight, the night, and a faint line for every hour. None of the other names show.
   capitals.json is [city, country, latitude, longitude, note, time zone], with the names people look for first at the top. Where two won't both fit, the higher one shows.
   fields.json is the same without the note. They're the fuel stops, and they only ever show on the full screen. */
const Globe=(()=>{
const R=Math.PI/180, V=(lo,la)=>[Math.cos(la*R)*Math.sin(lo*R),Math.sin(la*R),Math.cos(la*R)*Math.cos(lo*R)];
let land=null,caps=[],cv,cx,W=0,H=0,D=1,raf=0,run=null,lon=134,lat=-20,tl=134,tt=-20,drag=null,free=0,last=0,stars=[],big=0,zm=1,tz=1,to=null,sel=null,tap=null,tell=null,told='',keep=[],push=[0,0],hot=new Map(),hide=0,my=0,tank=null,clk=null,seen=null,at0=null,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const slerp=(a,b,t)=>{const d=Math.min(1,Math.max(-1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),o=Math.acos(d);if(o<1e-4)return a;const s=Math.sin(o),x=Math.sin((1-t)*o)/s,y=Math.sin(t*o)/s;return[a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y]};
const get=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()}),wide=new Map(),wired=new WeakSet();
async function load(){if(!land){const[w,c,f]=await Promise.all(['world.json','capitals.json','fields.json'].map(get));caps=[...c,...f].map(([n,k,la,lo],i)=>({n,c:k,la,lo,i,f:i>=c.length,v:V(lo,la),s:0,a:0}));land=w.map(p=>({oz:p[0][0]>112&&p[0][0]<155&&p[0][1]<-9&&p[0][1]>-45,p,v:p.map(q=>V(q[0],q[1]))}))}}
const least=()=>big?Math.min(W,H)*.46:Math.min(H*.47,W*.4),most=()=>Math.max(1,1500/least()),rad=()=>least()*(big?zm:1),mid=()=>[big?W/2:W*.58,big?my:H/2],lim=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=d=>((d%360)+540)%360-180;
function size(){const b=cv.getBoundingClientRect();D=Math.min(2,devicePixelRatio||1);W=b.width;H=b.height;cv.width=W*D;cv.height=H*D;my=H/2;stars=Array.from({length:70},(_,i)=>[(i*97.3%1)*W||((i*61)%100)/100*W,((i*37)%100)/100*H,.4+((i*13)%10)/9]);around()}
/* names stay clear of whatever's in front of the globe: the title and Brumby, or the buttons and the card */
function around(){const b=cv.getBoundingClientRect();keep=[...cv.parentElement.querySelectorAll('.wm,.ver,.bust,.xp,.az,.fx,.tip,#ac')].map(e=>{const o=e.getBoundingClientRect();return[o.left-b.left,o.top-b.top,o.right-b.left,o.bottom-b.top]})}
/* on the full screen, the middle of the globe is the middle of what's left between the row of parts, or Brumby, and the card */
const room=()=>{const f=s=>cv.parentElement.querySelector(s)?.getBoundingClientRect(),b=cv.getBoundingClientRect(),t=f('.fx,.tip'),c=f('#ac');return[t?.height?t.bottom-b.top:0,c?.height?c.top-b.top:H]};
function middle(){around();const y=room().reduce((a,b)=>a+b)/2;my=still||Math.abs(y-my)<.3?y:my+(y-my)*.2}
function draw(t){const r=rad(),[X,Y]=mid(),cl=Math.cos(lon*R),sl=Math.sin(lon*R),cp=Math.cos(lat*R),sp=Math.sin(lat*R);
  const P=(v,k=1)=>{const x=v[0]*cl-v[2]*sl,z0=v[0]*sl+v[2]*cl,y=v[1]*cp-z0*sp,z=v[1]*sp+z0*cp;return[X+x*r*k,Y-y*r*k,z,x,y]};
  cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
  cx.fillStyle='#ffe9c9';for(const s of stars){cx.globalAlpha=.25+.45*s[2]*(still?1:.6+.4*Math.sin(t/900+s[0]));cx.fillRect(s[0],s[1],s[2]*1.6,s[2]*1.6)}cx.globalAlpha=1;
  let g=cx.createRadialGradient(X,Y,r*.96,X,Y,r*1.22);g.addColorStop(0,'rgba(255,164,92,.6)');g.addColorStop(.35,'rgba(226,98,70,.22)');g.addColorStop(1,'rgba(226,98,70,0)');cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,r*1.22,0,7);cx.fill();
  g=cx.createRadialGradient(X-r*.4,Y-r*.45,r*.1,X,Y,r);g.addColorStop(0,'#2f9aa0');g.addColorStop(.55,'#1c5f79');g.addColorStop(1,'#1b2c55');cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,r,0,7);cx.fill();
  cx.save();cx.beginPath();cx.arc(X,Y,r,0,7);cx.clip();
  cx.strokeStyle='rgba(255,255,255,.1)';cx.lineWidth=1;cx.beginPath();const seg=(f)=>{let on=0;for(let i=0;i<=48;i++){const p=P(f(i/48));if(p[2]>0){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}};
  for(let a=0;a<360;a+=15)seg(q=>V(a,-80+160*q));if(!clk)for(let a=-60;a<=60;a+=30)seg(q=>V(360*q,a));cx.stroke(); /* a line every 15 degrees, which is an hour */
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
  if(clk){cx.strokeStyle='rgba(253,241,224,.2)';cx.lineWidth=1;cx.beginPath();for(let a=0;a<360;a+=15)seg(q=>V(a,-88+176*q));cx.stroke();if(clk.sun)night(P(V(clk.sun.lo+180,-clk.sun.la)),X,Y,r);cx.restore();return flight(P,X,Y,r)}
  g=cx.createLinearGradient(X-r*.6,Y-r*.6,X+r*.8,Y+r*.8);g.addColorStop(0,'rgba(255,232,190,.2)');g.addColorStop(.45,'rgba(20,8,40,0)');g.addColorStop(1,'rgba(20,8,40,.72)');cx.fillStyle=g;cx.fillRect(X-r,Y-r,2*r,2*r);cx.restore();
  const S=run.stops.map(s=>V(s[2],s[1])),now=run.at<S.length-1,tags=[];let ship=null;
  const arc=(a,b,f)=>{const n=40,far=Math.acos(Math.min(1,Math.max(-1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))),lift=Math.min(.1+.24*far/Math.PI,far*.35);let on=0;cx.beginPath();for(let i=0;i<=n*f;i++){const q=i/n,p=P(slerp(a,b,q),1+lift*Math.sin(Math.PI*q));if(p[2]>-.05){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}cx.stroke();return lift};
  cx.lineCap='round';
  /* a ring as far away as she can fly on one full tank, and the hops to the city you've tapped */
  const fuel=()=>{const v=V(...tank.at),d=tank.r/60*R,e=V(tank.at[0]+90,0),n=[v[1]*e[2]-v[2]*e[1],v[2]*e[0]-v[0]*e[2],v[0]*e[1]-v[1]*e[0]];if(d<Math.PI){let on=0;cx.beginPath();for(let i=0;i<=96;i++){const q=i/48*Math.PI,x=Math.cos(q)*Math.sin(d),y=Math.sin(q)*Math.sin(d),p=P(v.map((c,j)=>c*Math.cos(d)+e[j]*x+n[j]*y));if(p[2]>0){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}cx.setLineDash([]);cx.lineWidth=6;cx.strokeStyle='rgba(143,245,230,.16)';cx.stroke();cx.lineWidth=1.8;cx.strokeStyle='rgba(143,245,230,.85)';cx.stroke()}
    if(tank.way){cx.setLineDash([2,6]);cx.lineWidth=2.4;cx.strokeStyle='#ffc25a';for(let i=1;i<tank.way.length;i++)arc(V(...tank.way[i-1]),V(...tank.way[i]),1);cx.setLineDash([])}};
  const side=run.side,park=!side&&run.park,tag=(s,v,side,gap=9)=>{const p=P(v);if(p[2]<.12||big&&s===sel?.n||big&&(p[0]<0||p[0]>W||p[1]<0||p[1]>H))return;const w=cx.measureText(s).width+12,clear=t=>!tags.some(o=>t[0]<o[2]+3&&t[2]>o[0]-3&&t[1]<o[3]+2&&t[3]>o[1]-2)&&!(park&&ship&&s!==park.n&&t[0]<ship[0]+17&&t[2]>ship[0]-17&&t[1]<ship[1]+17&&t[3]>ship[1]-17);
    /* beside the dot if there's room, or a bit above or below. If it can't be read there either, it's left off */
    for(const[k,dy]of[[side,-11*side],[side,11*side],[-side,-11*side],[-side,11*side],[side,-33],[side,33]]){const y=p[1]+dy,x=Math.max(!big&&y>H*.4?W*.42:4,Math.min(W-w-4,k<0?p[0]-w-gap:p[0]+gap)),t=[x,y-10,x+w,y+10,s];if(clear(t)){tags.push(t);return}}};
  /* the leg you're on, with the plane part of the way along it. If she's parked somewhere else, the cargo marks how far it's got */
  const leg=(a,b,f,na,nb,ink,box)=>{cx.strokeStyle=ink;cx.lineWidth=2.4;cx.setLineDash([7,7]);cx.lineDashOffset=still?0:-t/40;const lift=arc(a,b,1);cx.setLineDash([]);
    if(box&&f>0){cx.strokeStyle='#ffc25a';arc(a,b,f)}f=Math.max(.02,Math.min(.98,f));const k=q=>P(slerp(a,b,q),1+lift*Math.sin(Math.PI*q)),p=k(f),q=k(Math.min(1,f+.03)),o=k(Math.max(0,f-.03));if(box){if(p[2]>0){cx.fillStyle='#201030';cx.fillRect(p[0]-6,p[1]-6,12,12);cx.fillStyle='#ffc25a';cx.fillRect(p[0]-4.5,p[1]-4.5,9,9);cx.fillStyle='#201030';cx.fillRect(p[0]-1.500,p[1]-4.5,1,9);cx.fillRect(p[0]+1,p[1]-4.5,1,9)}}else if(p[2]>-.02)ship=[p[0],p[1],Math.atan2(q[1]-o[1],q[0]-o[0])+Math.PI/2];
    cx.font='700 13px "Barlow Condensed",sans-serif';const A=P(a),B=P(b);tag(na,a,A[0]<=B[0]?-1:1);tag(nb,b,A[0]<=B[0]?1:-1)};
  if(!hide){for(let i=0;i<S.length-1;i++){const done=run.done[i];if(i===run.at&&!side&&!(park&&big))continue;cx.setLineDash(done?[]:[1,7]);cx.strokeStyle=done?'rgba(255,194,90,.85)':i===run.at?'rgba(255,255,255,.75)':'rgba(255,255,255,.3)';cx.lineWidth=done?2:1.6;arc(S[i],S[i+1],1)}
    for(let i=0;i<S.length;i++){const p=P(S[i]);if(p[2]<.02)continue;const h=i===run.at||i===run.at+1;cx.setLineDash([]);cx.fillStyle=h?'#fff':i<=run.at?'#ffc25a':'rgba(255,255,255,.5)';cx.beginPath();cx.arc(p[0],p[1],h?3.6:2.3,0,7);cx.fill()}
    if(tank)fuel();
    if(park){const v=V(...park.at),p=P(v);cx.font='700 13px "Barlow Condensed",sans-serif';tag(park.n,v,p[0]>W*.66?-1:1,20);if(p[2]>-.02)ship=[p[0],p[1],Math.PI/4]}
    if(side)leg(V(...side.a),V(...side.b),side.f,side.na,side.nb,'#8ff5e6');else if(now&&!(park&&big))leg(S[run.at],S[run.at+1],run.f,run.stops[run.at][0],run.stops[run.at+1][0],'#fff',park)}
  at0=ship&&{x:ship[0],y:ship[1],lon,lat,tags:tags.map(t=>t[4])};names(P,tags,ship);
  if(ship)craft(...ship);
  cx.font='700 13px "Barlow Condensed",sans-serif';cx.textBaseline='middle';for(const g of tags)pill(g,g[4],'#fff')
}
const craft=(x,y,a)=>{cx.save();cx.translate(x,y);cx.rotate(a);cx.scale(1.35,1.35);cx.shadowColor='rgba(0,0,0,.5)';cx.shadowBlur=6;cx.shadowOffsetY=5;cx.fillStyle=run.paint||'#fff';cx.beginPath();cx.moveTo(0,-13);cx.bezierCurveTo(3,-10,2.6,-6,2.6,-4);cx.lineTo(15,0);cx.lineTo(15,3.500);cx.lineTo(2.400,3);cx.lineTo(1.600,10);cx.lineTo(6,12.500);cx.lineTo(6,14.500);cx.lineTo(-6,14.500);cx.lineTo(-6,12.500);cx.lineTo(-1.600,10);cx.lineTo(-2.400,3);cx.lineTo(-15,3.500);cx.lineTo(-15,0);cx.lineTo(-2.600,-4);cx.bezierCurveTo(-2.600,-6,-3,-10,0,-13);cx.fill();cx.shadowColor='transparent';cx.fillStyle='#d8432f';cx.fillRect(9,.2,2.600,3);cx.fillRect(-11.600,.2,2.600,3);cx.fillRect(-1,5,2,8);cx.restore()};
/* ---------- the When screen ---------- */
/* how dark it is, by how far the sun's below the horizon. The last one is last light, when it counts as night. c is the middle of the dark side, as P gives it, and each shade is a circle round it.
   Where a circle goes over the horizon, follow the edge of the globe, the way that stays in the dark */
const NIGHT=[[-.8,'rgba(27,14,41,.34)'],[-3.4,'rgba(27,14,41,.42)'],[-6,'rgba(18,8,32,.62)']];
function night(c,X,Y,r){const[cX,cY,cz]=[c[3],c[4],c[2]],s=Math.hypot(cX,cY)||1e-6,a=[-cz*cX/s,-cz*cY/s,s],b=[cY*a[2]-cz*a[1],cz*a[0]-cX*a[2]]; /* a leans towards you, and b runs across */
  for(const[e,ink]of NIGHT){const d=(90+e)*R,k=Math.cos(d),w=Math.sin(d),q=-cz*k/(s*w),at=o=>[X+(cX*k+(a[0]*Math.cos(o)+b[0]*Math.sin(o))*w)*r,Y-(cY*k+(a[1]*Math.cos(o)+b[1]*Math.sin(o))*w)*r];cx.fillStyle=ink;cx.beginPath();
    if(q>=1){if(cz<k)continue;cx.arc(X,Y,r,0,7)}else{const o=q<=-1?Math.PI:Math.acos(q);for(let i=0;i<=72;i++)cx.lineTo(...at(o*(i/36-1)));if(q>-1){const t=p=>Math.atan2(p[1]-Y,p[0]-X),x=t(at(o)),m=Math.atan2(-cY,cX);cx.arc(X,Y,r,x,t(at(-o)),Math.sin(m-x)<0)}}cx.fill()}}
/* the flight, with a time at each end. zulu lights up the line through Greenwich. hop is [first line, how many hops, which way, the time at each] */
function flight(P,X,Y,r){const[t,b]=room(),{a,b:z,zulu,hop,ok}=clk,p=P(V(a.lo,a.la)),q=P(V(z.lo,z.la)),out=[],ink=ok===0?'#ff9d8a':'#ffc25a',F='"Barlow Condensed",sans-serif';cx.lineCap='round';cx.textBaseline='middle';
  const line=(lo,c,w)=>{let on=0;cx.beginPath();for(let i=0;i<=60;i++){const p=P(V(lo,-88+176*i/60));if(p[2]>0){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}cx.strokeStyle=c;cx.lineWidth=w;cx.stroke()},cross=(lo,y)=>{let m=null;for(let la=80;la>=-80;la-=2){const p=P(V(lo,la));if(p[2]>0&&(!m||Math.abs(p[1]-y)<Math.abs(m[1]-y)))m=p}return m};
  const label=(s,x,y,c)=>{cx.font=`700 ${W<360?15:17}px ${F}`;const w=cx.measureText(s).width+14,l=lim(x-w/2,6,W-w-6),u=lim(y-12,t+4,b-28);pill([l,u,l+w,u+24],s,c,7);out.push([l,u,l+w,u+24,s])};
  if(zulu){line(0,'#8ff5e6',3);const f=y=>Math.min(...[a,z].map(c=>Math.abs(c.lo)<50?Math.abs(c.la-y):99)),n=f(38)>f(-34),m=P(V(0,n?38:-34));if(m[2]>-.05)label('Zulu',m[0]+4,m[1]+(n?-18:18),'#8ff5e6')} /* its name goes at whichever end's further from the flight */
  if(hop){const[from,n,way,say]=hop,y=t+(b-t)*.3,at=[];for(let i=0;i<=n;i++){line((from+way*i)*15,'#ffc25a',2.4);const m=cross((from+way*i)*15,y);if(m)at.push(m)}cx.lineWidth=3;cx.strokeStyle='#8ff5e6';for(let i=1;i<at.length;i++){const[u,v]=[at[i-1],at[i]];cx.beginPath();cx.moveTo(u[0],u[1]);cx.quadraticCurveTo((u[0]+v[0])/2,Math.min(u[1],v[1])-32,v[0],v[1]);cx.stroke()}
    for(const m of at){cx.fillStyle='#1b0e29';cx.beginPath();cx.arc(m[0],m[1],6.500,0,7);cx.fill();cx.fillStyle='#8ff5e6';cx.beginPath();cx.arc(m[0],m[1],4.500,0,7);cx.fill()}at.forEach((m,i)=>label(say[i],m[0],y-44,'#ffc25a'))}
  const v=V(a.lo,a.la),w=V(z.lo,z.la),N=40;let on=0;cx.setLineDash([2,7]);cx.lineWidth=2.8;cx.strokeStyle=ink;cx.beginPath();for(let i=0;i<=N;i++){const p=P(slerp(v,w,i/N),1+.02*Math.sin(Math.PI*i/N)*(zulu?1:2));if(p[2]>0){on?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]);on=1}else on=0}cx.stroke();cx.setLineDash([]);
  cx.fillStyle='#1b0e29';cx.beginPath();cx.arc(q[0],q[1],6.500,0,7);cx.fill();cx.fillStyle=ink;cx.beginPath();cx.arc(q[0],q[1],4.500,0,7);cx.fill();
  /* one name goes above and the other below, whichever way she's headed. When you're hopping the lines, both go below, out of the way */
  const up=q[1]>=p[1]?1:-1;label(clk.na,p[0],p[1]-34*(hop?-1:up),'#fdf1e0');label(clk.nb,q[0],q[1]+26*(hop?1:up),ink);
  const k=P(slerp(v,w,.06));craft(p[0],p[1],Math.hypot(q[0]-p[0],q[1]-p[1])>3?Math.atan2(k[1]-p[1],k[0]-p[0])+Math.PI/2:Math.PI/4);seen={a:[p[0],p[1],p[2]>0],b:[q[0],q[1],q[2]>0],say:out,room:[t,b],r}}
/* turns the globe to the flight: all of it for Zulu, both cities for hopping, or in close for the night */
function view(){const{a,b,zulu,hop}=clk,[t,u]=room(),m=slerp(V(a.lo,a.la),V(b.lo,b.la),.5),d=Math.acos(lim(V(a.lo,a.la).reduce((x,v,i)=>x+v*V(b.lo,b.la)[i],0),-1,1));
  /* half way from Greenwich to whichever end's further, unless that puts the flight round the back. Then the flight comes first */
  const e=a.lo+wrap(b.lo-a.lo),far=Math.abs(e)>Math.abs(a.lo)?e:a.lo;to=zulu?[wrap(Math.sign(far)*Math.max(Math.abs(far)/2,Math.abs(far)-86)),lim(a.la*.3,-20,20)]:[Math.atan2(m[0],m[2])/R,Math.asin(m[1])/R];tz=Math.min(most(),(zulu?Math.min(W*.45,(u-t)*.47):Math.min(W*(hop?.5:.42),(u-t)*.5)/(2*Math.sin(Math.max(d,.02)/2)))/least());if(hop)tz=Math.max(tz,Math.min(W,H)*.75/least());zm=tz;[lon,lat]=to;to=null}
function pill(b,s,ink,pad=6){cx.fillStyle='rgba(32,16,44,.86)';cx.beginPath();cx.roundRect?cx.roundRect(b[0],b[1],b[2]-b[0],b[3]-b[1],5):cx.rect(b[0],b[1],b[2]-b[0],b[3]-b[1]);cx.fill();cx.fillStyle=ink;cx.fillText(s,b[0]+pad,(b[1]+b[3])/2+1)}
/* a dot for every capital on this side, and as many names as fit. A name that's up holds its place and its side of the dot, so they don't flicker as it spins */
/* a flat map for the Which way screen, turned so the way from a to b runs straight up. at is where a goes on it, and len is how far up b is. Every direction and distance from a is true on it, so the line to b really is straight */
const inside=(p,c)=>{let on=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const[x,y]=p[i],[u,w]=p[j];if(y>c.la!==w>c.la&&c.lo<(u-x)*(c.la-y)/(w-y)+x)on=!on}return!!on};
async function flat(c,a,b,at,len){await load();const d=Math.min(2,devicePixelRatio||1),x=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,A=V(a.lo,a.la),N=V(a.lo,a.la+90),E=[Math.cos(a.lo*R),0,-Math.sin(a.lo*R)],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],pol=v=>{const e=dot(v,E),n=dot(v,N),s=Math.hypot(e,n)||1e-9;return[Math.atan2(s,dot(v,A)),e/s,n/s]},[far,sc,cc]=pol(V(b.lo,b.la)),k=len/far,P=v=>{const[r,e,n]=pol(v);return[at[0]+r*k*(e*cc-n*sc),at[1]-r*k*(n*cc+e*sc)]};
  /* nine spots on the map, and where each one really is */
  const spots=[.1,.5,.9].flatMap(u=>[.1,.5,.9].map(v=>{const X=(u*w-at[0])/k,Y=(at[1]-v*h)/k,r=Math.hypot(X,Y),e=X*cc+Y*sc,n=Y*cc-X*sc,t=Math.sin(r)/(r||1),p=[0,1,2].map(i=>A[i]*Math.cos(r)+(E[i]*e+N[i]*n)*t);return[u*w*d,v*h*d,{lo:Math.atan2(p[0],p[2])/R,la:Math.asin(lim(p[1],-1,1))/R}]}));
  c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#237f8e');g.addColorStop(1,'#1c4f70');x.fillStyle=g;x.fillRect(0,0,w,h);x.lineJoin='round';
  for(const l of land){const q=l.v.map(P),o=new Path2D,n=q.length;for(let i=0;i<=n;i++){const u=q[i%n],y=q[(i+1)%n],m=[(u[0]+y[0])/2,(u[1]+y[1])/2];i?o.quadraticCurveTo(...u,...m):o.moveTo(...m)}
    /* land on the far side of the world comes out as a ring around everything. Then it's the outside that's land */
    if(spots.filter(([u,v,p])=>inside(l.p,p)!==x.isPointInPath(o,u,v,'evenodd')).length>4)o.rect(-1e5,-1e5,2e5,2e5);x.fillStyle=l.oz?'#e06a35':'#d9a65a';x.fill(o,'evenodd');x.strokeStyle=l.oz?'#ffb071':'#f3cf8e';x.lineWidth=1.2;x.stroke(o)}}
function names(P,tags,ship){const size=big?15:12.5,h=size+2,gap=big?1:4,see=[],up=[],took=[...keep,...tags],W2=W-3,H2=H-(big?3:18);
  if(ship)took.push([ship[0]-19,ship[1]-19,ship[0]+19,ship[1]+19]);
  cx.font=`700 ${size}px "Barlow Condensed",sans-serif`;cx.textBaseline='middle';cx.lineJoin='round';
  for(const c of caps){if(c.f&&!(big&&!hide&&tank?.show.has(c.n))){c.p=null;c.up=c.a=0;continue}const p=c.p=P(c.v);if(p[2]>.1&&p[0]>-3&&p[0]<W+3&&p[1]>-3&&p[1]<H+3)see.push(c);else c.up=c.a=0}
  const dots=see.map(c=>[c.p[0]-3,c.p[1]-3,c.p[0]+3,c.p[1]+3]),hits=(b,l)=>l.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]),off=c=>Math.hypot(c.p[0]-mid()[0],c.p[1]-mid()[1]),hub=big&&!hide&&[...see].sort((a,b)=>off(a)-off(b))[0],rank=c=>c===sel?-999:c===hub&&off(c)<60?-998:tank?.on.has(c.n)?c.i-900:c.i-(c.up?40:0)-(hot.has(c.n)?400:0); /* whatever's in the middle of the screen always gets its name */
  const box=(c,s,g=0)=>{const k=size+c.n;let w=wide.get(k);if(!w)wide.set(k,w=cx.measureText(c.n).width);if(c===sel){w+=12;g+=2}const x=s===0?c.p[0]+6:s===1?c.p[0]-6-w:c.p[0]-w/2,y=s<2?c.p[1]-h/2:s===2?c.p[1]-6-h:c.p[1]+6;return[x-g,y-g,x+w+g,y+h+g]};
  const fits=(c,s,l)=>{const b=box(c,s,gap);return b[0]>0&&b[2]<W2+gap&&b[1]>0&&b[3]<H2+gap&&!hits(b,took)&&!(l&&hits(box(c,s),l))};
  for(const c of [...see].sort((a,b)=>rank(a)-rank(b))){const was=c.up;c.up=0;if(hide&&!hot.has(c.n)||tags.some(g=>g[4]===c.n)&&c!==sel)continue;
    /* on the full screen no name may cover another city's dot, or there'd be no way to find it */
    const s=was&&fits(c,c.s,big&&dots)?c.s:[0,1,2,3].find(s=>fits(c,s,dots))??(big?null:[0,1,2,3].find(s=>fits(c,s)));if(s==null&&c!==sel)continue;if(s!=null)c.s=s;c.up=1;const b=box(c,c.s);took.push(b);up.push(b)}
  for(const c of see){if(!c.up&&up.some(b=>c.p[0]>b[0]-3&&c.p[0]<b[2]+3&&c.p[1]>b[1]-3&&c.p[1]<b[3]+3))continue;const ink=hot.get(c.n),z=c===sel?4:ink?3.4:hide?2.8:c.f?1.9:big?2.2:1.5;cx.globalAlpha=hot.size&&!hide&&!ink&&c!==sel?.5:1;cx.fillStyle='rgba(27,14,41,.8)';cx.beginPath();cx.arc(c.p[0],c.p[1],z+1.6,0,7);cx.fill();cx.fillStyle=ink||(c===sel?'#ffc25a':c.f?'#8ff5e6':'#fdf1e0');cx.beginPath();cx.arc(c.p[0],c.p[1],z,0,7);cx.fill()}
  for(const c of see){c.a+=((c.up?Math.min(1,(c.p[2]-.1)*4):0)-c.a)*(still?1:.25);if(c.a<.04||c===sel)continue;const b=box(c,c.s),y=(b[1]+b[3])/2+1;cx.globalAlpha=c.a;cx.strokeStyle='rgba(27,14,41,.75)';cx.lineWidth=3;cx.strokeText(c.n,b[0],y);cx.fillStyle=hot.get(c.n)||(c.f?'#a8e6dc':'#fdf1e0');cx.fillText(c.n,b[0],y)}
  cx.globalAlpha=1;if(sel?.up)pill(box(sel,sel.s),sel.n,hot.get(sel.n)||'#ffc25a')}
/* the city under a finger: its name if it's showing, or the nearest dot */
function city(x,y){const up=caps.filter(c=>c.up),d=c=>Math.hypot(c.p[0]-x,c.p[1]-y),near=caps.filter(c=>c.p?.[2]>.1&&d(c)<26).sort((a,b)=>d(a)-d(b))[0];if(near&&d(near)<10)return near;
  const on=up.find(c=>{const w=wide.get((big?15:12.5)+c.n),l=c.s===0?c.p[0]:c.s===1?c.p[0]-6-w:c.p[0]-w/2,t=c.s<2?c.p[1]-11:c.s===2?c.p[1]-26:c.p[1];return x>=l&&x<=l+w+6&&y>=t&&y<=t+26});return on||near||null}
/* the place under a finger, or null if that's out in space */
function spot(x,y){const r=rad(),[X,Y]=mid(),a=(x-X)/r,b=(Y-y)/r,q=1-a*a-b*b;if(q<0)return null;const z=Math.sqrt(q),cp=Math.cos(lat*R),sp=Math.sin(lat*R),v=b*cp+z*sp,w=z*cp-b*sp;return[wrap(lon+Math.atan2(a,w)/R),Math.asin(lim(v,-1,1))/R]}
/* moves the globe by this many pixels, so whatever's under your finger stays there */
function turn(dx,dy){const g=1/(rad()*R);lon=wrap(lon-dx*g/Math.max(.35,Math.cos(lat*R)));lat=lim(lat+dy*g,-84,84)}
function pinch(k,x,y){const r0=rad(),[X,Y]=mid();zm=tz=lim(zm*k,1,most());const q=1/r0-1/rad();turn(-(x-X)*q*rad(),-(y-Y)*q*rad())}
function aim(){if(!run)return;const S=run.stops,i=Math.min(run.at,S.length-2),d=run.side,m=!d&&run.park?V(...run.park.at):d?slerp(V(...d.a),V(...d.b),Math.max(.15,Math.min(.85,d.f))):slerp(V(S[i][2],S[i][1]),V(S[i+1][2],S[i+1][1]),.5);tl=Math.atan2(m[0],m[2])/R;tt=Math.max(-55,Math.min(55,Math.asin(m[1])/R))*.85}
function loop(t){raf=0;if(!cv?.isConnected||document.hidden)return;const vis=cv.getBoundingClientRect();if(vis.bottom<0){raf=requestAnimationFrame(loop);return}
  if(t-last>30||still){const was=last;last=t;const dt=Math.min(60,t-was);
    if(!drag){if(Math.hypot(...push)>.02){turn(push[0]*dt,push[1]*dt);push=push.map(v=>v*Math.exp(-dt/380));free=t+2200}
      else if(to){const e=still?1:.16,d=wrap(to[0]-lon);lon=wrap(lon+d*e);lat+=(to[1]-lat)*e;if(Math.abs(d)+Math.abs(to[1]-lat)<.02)to=null}
      else if(!big&&t>=free){const w=still?0:Math.sin(t/4200)*7;lon=wrap(lon+wrap(tl+w-lon)*(still?1:.06));lat+=(tt-lat)*(still?1:.06)}}
    if(big&&zm!==tz)zm=still||Math.abs(tz-zm)<.004?tz:zm+(tz-zm)*.2;if(tell){const z=[tz>1.01,tz<most()-.01];if(told!==(told=z.join()))tell(...z)}if(big)middle();draw(t)}
  if(!still||drag||t<free)raf=requestAnimationFrame(loop)}
const kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
document.addEventListener('visibilitychange',()=>document.hidden||kick());
return{
/* tap(city, place) hears about each tap. The rest of o is for the full screen: hide leaves the names off, at is [longitude, latitude] to start from, z is how far in, fuel is what fuel() takes, and shows its ring to begin with if there's no z, city is one to start on, and zoomed(out, in) says which way it can still go */
async mount(el,r,o={}){cv=el;cx=el.getContext('2d');run=r;big=o.big?1:0;tap=o.tap;tell=o.zoomed;told='';sel=o.city?caps.find(c=>c.n===o.city.n)||o.city:null;hide=o.hide?1:0;hot=new Map();tank=o.fuel||null;clk=o.clock||null;seen=null;if(hide)for(const c of caps)c.up=c.a=0; /* names still fading from the last globe would give it away */to=null;drag=null;push=[0,0];zm=1;const first=!land;size();if(big)middle();aim();if((first||still)&&!big){lon=tl-(still?0:70);lat=tt}
  if(clk)view();else if(o.at){to=o.at;tz=lim(o.z||(tank?W*.24/(least()*Math.sin(Math.min(90,tank.r/60)*R)):3),1,Math.min(o.z||4,most()))}else tz=1;
  const F=new Map(),xy=e=>{const b=el.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  el.onpointerdown=e=>{const p=xy(e);F.set(e.pointerId,p);drag={p,t:e.timeStamp,far:F.size>1};to=null;push=[0,0];el.setPointerCapture(e.pointerId);kick()};
  el.onpointermove=e=>{const was=F.get(e.pointerId);if(!was)return;const p=xy(e),dx=(p[0]-was[0])/F.size,dy=(p[1]-was[1])/F.size,dt=Math.max(1,e.timeStamp-drag.t);
    if(big&&F.size===2){const q=[...F].find(f=>f[0]!==e.pointerId)[1],a=Math.hypot(was[0]-q[0],was[1]-q[1]);if(a>12)pinch(Math.hypot(p[0]-q[0],p[1]-q[1])/a,(p[0]+q[0])/2,(p[1]+q[1])/2)}
    F.set(e.pointerId,p);if(Math.hypot(p[0]-drag.p[0],p[1]-drag.p[1])>8)drag.far=1;turn(dx,dy);push=F.size>1?[0,0]:[push[0]*.6+dx/dt*.4,push[1]*.6+dy/dt*.4];drag.t=e.timeStamp;kick()};
  el.onpointerup=el.onpointercancel=e=>{if(!F.delete(e.pointerId))return;if(F.size){drag.far=1;return}const d=drag;drag=null;free=performance.now()+2200;if(still||!d.far||e.timeStamp-d.t>90)push=[0,0];
    if(!d.far&&e.type==='pointerup'&&clk)tap?.();else if(!d.far&&e.type==='pointerup'&&tap){
      /* with no names up, two dots under one finger isn't a guess. Go in closer instead */
      if(hide&&tz<most()-.01&&caps.filter(c=>c.p?.[2]>.1&&Math.hypot(c.p[0]-d.p[0],c.p[1]-d.p[1])<22).length>1){to=spot(...d.p)||to;tz=lim(tz*2.4,1,most());return kick()}
      const c=city(...d.p),at=c?[c.lo,c.la]:spot(...d.p);if(big&&!hide){sel=c;if(c)to=at}if(at||big)tap(c,at)}kick()};
  el.onwheel=big?e=>{e.preventDefault();pinch(Math.exp(-e.deltaY*.0015),...xy(e));kick()}:null;
  /* an iPhone hands any up-and-down wobble to the page and drops the drag, unless a sideways drag claims the touch in its first few points */
  if(!wired.has(el)){wired.add(el);let ax='',p0=[0,0];el.addEventListener('touchstart',e=>{ax=e.touches.length>1?'y':'';p0=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
  el.addEventListener('touchmove',e=>{const x=Math.abs(e.touches[0].clientX-p0[0]),y=Math.abs(e.touches[0].clientY-p0[1]);if(!ax&&Math.max(x,y)>=5)ax=x>y?'x':'y';if(ax==='x'&&e.cancelable)e.preventDefault()},{passive:false})}
  kick();await load();if(sel)sel=caps.find(c=>c.n===sel.n)||null;await document.fonts?.ready;wide.clear();kick()},
resize(){if(cv?.isConnected){size();zm=tz=Math.min(tz,most());if(clk){middle();view()}kick()}},
zoom(k){tz=lim(tz*k,1,most());kick()},turn(x,y){to=null;push=[0,0];turn(x,y);kick()},
/* gives some cities a colour: {name: colour}. In hide, those are the only names that show */
mark(m){hot=new Map(Object.entries(m||{}));kick()},
/* goes to a city and picks it, zooming in to z if it's further out than that */
pick(n,z=1){const c=caps.find(c=>c.n===n);if(!c)return;if(!hide)sel=c;to=[c.lo,c.la];push=[0,0];tz=lim(Math.max(tz,z),1,most());kick()},
/* a side trip has started, changed or finished */
side(d){if(run){run.side=d;aim();kick()}},
/* {at: where she's parked, r: how far she'll go in nautical miles, show: the fuel stops to show, on: the ones on the way to the city you've tapped, way: the places to draw a line through} */
fuel(d){tank=d;kick()},
/* what the When screen shows: {a and b: the two places, na and nb: what to write by them, ok: 0 if she'd land in the dark, sun: where it's overhead, for the night, zulu, hop} */
clock(d){clk=d;seen=null;kick()},
/* what's showing, for tools/play.js */
flat,look(n){const c=caps.find(c=>c.n===n);if(!c)throw Error('no such place: '+n);to=[c.lo,c.la];tz=most();kick()},see:()=>({zoom:zm,mid:mid(),dots:caps.filter(c=>c.p?.[2]>.1).map(c=>({n:c.n,x:c.p[0],y:c.p[1]})),all:caps.filter(c=>!c.f).length,ship:at0,clock:clk&&seen,tank:tank&&tank.r,fields:caps.filter(c=>c.f&&c.p?.[2]>.1).map(c=>c.n),faint:caps.filter(c=>c.a>.04).length,up:caps.filter(c=>c.up).map(c=>({n:c.n,x:c.p[0],y:c.p[1]}))})}})();
