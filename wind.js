/* Wind and drift: how far to turn the nose so the wind blows you along the line and not off it. trips.js has the screen.
   Angles on the screen are measured from the way there: 0 is straight at it, less than 0 is left and more is right. Speeds are knots and distances are nautical miles.
   The wind's made up, but the sums are the real ones, from the wind triangle in the handbook (pages 16-13 to 16-15). It comes from the two cities, the plane and how many you've done, never by chance, so backing out and trying again doesn't change it.
   The rule of thumb is one in sixty: a mile off after 60 miles is about one degree. check.js makes sure it's never more than a degree from the real answer here. */
const WIND=(()=>{
const R=Math.PI/180,FAR=1500,NEAR=40,FAST=600,SLACK=1.3;
/* the way from a to b, in degrees from north */
const course=(a,b)=>{const l=(b.lo-a.lo)*R,A=a.la*R,B=b.la*R;return(Math.atan2(Math.sin(l)*Math.cos(B),Math.cos(A)*Math.sin(B)-Math.sin(A)*Math.cos(B)*Math.cos(l))/R+360)%360};
/* 7 is 007°, and north is 360° */
const hdg=d=>String(((Math.round(d)%360)+360)%360||360).padStart(3,'0')+'°',side=s=>s<0?'left':'right';
/* v is her speed, w is the wind's, at is how far off the nose it comes from and s is which side. How far to turn, and how fast she goes over the ground */
const triangle=(v,w,at)=>{const n=Math.asin(w*Math.sin(at*R)/v)/R;return{n,gs:v*Math.cos(n*R)-w*Math.cos(at*R)}};
/* with her nose at t, how many degrees off the line she really goes */
const off=(D,t)=>Math.atan2(D.v*Math.sin(t*R)-D.s*D.w*Math.sin(D.at*R),D.v*Math.cos(t*R)-D.w*Math.cos(D.at*R))/R,miss=(D,t)=>D.d*Math.tan(off(D,t)*R),ok=(D,t)=>Math.abs(off(D,t))<=SLACK;
/* over is too far into the wind, with is the wrong way, and short is not enough */
const how=(D,t)=>ok(D,t)?'ok':D.s*t<0?'with':D.s*off(D,t)>0?'over':'short';
/* a wind worth turning for: 5 to 14 degrees of it, no stronger than a pilot might really meet in that plane, and never so much on the nose that she can't get there on her tanks. Null if there isn't one, or it's too far for one wind the whole way */
function plan(v,range,d,h,c){if(d<NEAR||d>FAR||v>FAST)return null;const most=Math.min(120,Math.max(25,v*.22)),s=h&1?1:-1;
  for(let k=0;k<110;k++){const at=40+((h>>>1)+k*3)%11*10,want=5+((h>>>5)+k*7)%10,w=Math.round(v*Math.sin(want*R)/Math.sin(at*R));if(w>most)continue;
    const x=Math.round(w*Math.sin(at*R)),n=Math.round(60*x/Math.round(v)),{gs}=triangle(v,w,at),D={v,w,at,s,x,n,d,c,h,V:Math.round(v)};if(n<5||n>14||!ok(D,s*n)||d/gs>range/v)continue;return D}
  return null}

/* ---------- the questions ---------- */
/* o is what the buttons say, n is where each one points her nose, h is what's wrong with it, and a is the right one */
const three=(a,l,say)=>{const q=[[a,''],...l].sort((x,y)=>x[0]-y[0]);return{o:q.map(x=>say(x[0])),n:q.map(x=>x[0]),h:q.map(x=>x[1]),a:q.findIndex(x=>!x[1])}};
const sum=D=>`${D.x} × 60 ÷ ${D.V}`.replace(/ /g,'\u00a0'),fix=D=>`The wind's from the ${side(D.s)}, so ${D.s<0?'take it off':'add it on'}.`;
/* what you'd steer, and the wrong turns people take. pick says which two of them to show */
const steer=(D,name,pick)=>{const n=D.s*D.n,W=[[-n,`That's ${D.n} degrees the wrong way. ${fix(D)}`],[0,`That points her straight at ${name}, and the wind blows her past it.`],[2*n,`That's twice as far as she needs. It's ${D.n} degrees, not ${2*D.n}.`],[D.s*Math.round(D.n/2),`Not enough. It's ${D.n} degrees, because ${sum(D)} is about ${D.n}.`]];return three(n,pick.map(i=>W[i]),t=>hdg(D.c+t))};
function steps(D,name){const{s,n,V,x,h}=D,l=[[n/3,0],[n/2,0],[n*1.5,1],[n*2,1]].map(([m,o])=>[Math.round(m),`That's ${o?'too much':'not enough'}. It's ${sum(D)}.`]),two=[[2,3],[1,3],[0,1]][(h>>>9)%3].map(i=>l[i]),q=three(n,two,m=>m+'°');
  return[{q:`The wind's shoving her to the ${side(-s)}. Which way do you turn the nose?`,v:side(s),...three(s*Math.round(n/2),[[-s*Math.round(n/2),'That\'s with the wind, so it blows her even further off.'],[0,'That\'s where it\'s pointing now, and she\'s missing.']],t=>t<0?'Left':t>0?'Right':'Leave it')},
    {...q,q:`A mile off in every 60 is about one degree. The wind pushes ${x} knots across and she does ${V}, so it's ${sum(D)}. How far?`,v:n+'°',n:q.n.map(m=>s*m)},
    {q:`${name} is on ${hdg(D.c)}. ${(D.c+s*n<.5)||(D.c+s*n>=360.5)?'Left is less, right is more, and after 360° it starts again at 001°.':'Left is less and right is more.'} What do you steer?`,v:hdg(D.c+s*n),...steer(D,name,(h>>>11)%2?[0,1]:[0,2])}]}
const solo=(D,name)=>({q:`The wind's from the ${side(D.s)}. What do you steer?`,v:hdg(D.c+D.s*D.n),...steer(D,name,[[0,1],[0,2],[2,3],[0,3]][(D.h>>>13)%4])});
return{course,hdg,side,triangle,off,miss,ok,how,plan,steps,solo,sum}})();
if(typeof module==='object')module.exports=WIND;
