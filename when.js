/* Clocks and daylight: when to leave so you land before dark, and the sums for working out what time it'll be there. trips.js has the screens and globe.js draws the night.
   A place is what trips.js uses: n its name, la and lo, f if it's a fuel stop, and z its time zone. The phone knows every zone's real clocks, daylight saving and all, with no signal.
   t is always a moment in milliseconds. Lengths of time are in minutes.
   Last light isn't sunset. It's when the sun gets 6 degrees below the horizon, and a pilot counts it as night from then on (CASA guide, page 112). Hills and cloud make it dark sooner, and none of that's in here. */
const WHEN=(()=>{
const R=Math.PI/180,MIN=6e4,DAY=864e5,DARK=-6,STEP=15,fm=new Map(),odd=new Set();
/* how far ahead of Zulu a place's clocks are. If an old phone hasn't heard of a zone, go by the lines on the globe. That's close, and odd says which it was */
function off(p,t){let f=fm.get(p.z);if(f===undefined){try{f=new Intl.DateTimeFormat('en-US',{timeZone:p.z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'})}catch{f=null;odd.add(p.z)}fm.set(p.z,f)}
  if(!f)return line(p)*60;const o={};for(const x of f.formatToParts(t))o[x.type]=+x.value;return Math.round((Date.UTC(o.year,o.month-1,o.day,o.hour%24,o.minute)-Math.floor(t/MIN)*MIN)/MIN)}
/* which line a place is nearest, counting from Greenwich. There's one every 15 degrees, because that's how far the earth turns in an hour */
const line=p=>Math.round(p.lo/15);
/* where the sun's straight overhead */
function sun(t){const d=(t-Date.UTC(2000,0,1,12))/DAY,g=(357.529+.98560028*d)*R,L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=23.439*R,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/R;return{la:Math.asin(Math.sin(e)*Math.sin(L))/R,lo:(((ra-280.46061837-360.98564736629*d)%360)+540)%360-180}}
/* how high the sun is above a place, in degrees */
const up=(p,t)=>{const s=sun(t);return Math.asin(Math.sin(p.la*R)*Math.sin(s.la*R)+Math.cos(p.la*R)*Math.cos(s.la*R)*Math.cos((p.lo-s.lo)*R))/R},light=(p,t)=>up(p,t)>=DARK;
/* midnight at the start of the day it is there */
const day=(p,t)=>{const m=Math.floor(t/MIN)+off(p,t);return(m-(m%1440+1440)%1440-off(p,t))*MIN};
/* first and last light that day. Null if it never gets dark, or never gets light */
function edges(p,t){let noon=Math.floor((t+off(p,t)*MIN)/DAY)*DAY+DAY/2-p.lo*4*MIN;const mid=day(p,t)+DAY/2;while(noon-mid>DAY/2)noon-=DAY;while(mid-noon>DAY/2)noon+=DAY;
  const find=s=>{let a=noon,b=noon+s*DAY/2;if(!light(p,a)||light(p,b))return null;while(Math.abs(b-a)>MIN/4){const m=(a+b)/2;light(p,m)?a=m:b=m}return a};return{first:find(-1),last:find(1)}}
/* 7:08 pm, with a space that never splits over two lines, from a moment or from minutes past midnight */
const say=m=>{m=((Math.round(m)%1440)+1440)%1440;const h=Math.floor(m/60),x=m%60;return m===0?'midnight':m===720?'midday':`${h%12||12}${x?':'+String(x).padStart(2,'0'):''}\u00a0${h<12?'am':'pm'}`},mins=(p,t)=>((Math.round(t/MIN)+off(p,t))%1440+1440)%1440,clock=(p,t)=>say(mins(p,t));
const dur=m=>{m=Math.abs(Math.round(m));const h=Math.floor(m/60),x=m%60;return[h&&h+'\u00a0h',(x||!h)&&x+'\u00a0m'].filter(Boolean).join('\u00a0')};
/* 9½ hours. Every place in the world is a quarter of an hour off at worst, so this is all it needs */
const hrs=m=>{m=Math.abs(Math.round(m));const h=Math.floor(m/60),q=['','¼','½','¾'][m%60/15];return m===60?'1 hour':m===30?'half an hour':h&&q!=null?h+q+' hours':dur(m)};
/* 1 if it's the next day there when she lands, -1 if it's still the day before. You can fly over the date line and land yesterday */
const days=(a,b,t,u)=>Math.floor((u/MIN+off(b,u))/1440)-Math.floor((t/MIN+off(a,t))/1440);
/* every quarter of an hour she could leave a today, from first light on, and which of them get her to b in daylight. late is where the clock starts: too late, but not by much. Null if they all work, or none do: then there's nothing to work out */
function plan(a,b,fly,t){const m0=day(a,t),e=edges(a,m0+DAY/2),q=x=>Math.ceil((x-m0)/MIN/STEP)*STEP,lo=e.first==null?360:Math.max(0,q(e.first)),hi=Math.min(1425,e.last==null?1320:q(e.last)+60),good=[];
  const at=k=>m0+k*MIN,land=k=>at(k)+fly*MIN,ok=k=>light(b,land(k));let n=0;for(let k=lo;k<=hi;k+=STEP){n++;if(ok(k))good.push(k)}
  if(!good.length||good.length===n)return null;let late=Math.min(hi,good.at(-1)+3*STEP);while(ok(late))late-=STEP;return{lo,hi,good,at,land,ok,late}}

/* ---------- the questions ---------- */
/* three times to pick from, in order: the right one, then the first two wrong ones that don't look the same as another. h says what went wrong */
const three=(a,w)=>{const l=[[a,'']];for(const[m,h]of w)if(l.length<3&&!l.some(x=>say(x[0])===say(m)))l.push([m,h]);l.sort((x,y)=>(((x[0]%1440)+1440)%1440)-(((y[0]%1440)+1440)%1440));return{o:l.map(x=>say(x[0])),h:l.map(x=>x[1]),a:l.findIndex(x=>!x[1])}};
const zulu=(p,z)=>`${p.n} is ${z?`${hrs(z)} ${z>0?'ahead of':'behind'} Zulu`:'on Zulu time'}`;
/* down to Zulu, along the flight, and up to the time there */
function steps(a,b,dep,fly){const A=off(a,dep),B=off(b,dep+fly*MIN),d=mins(a,dep),z=d-A,y=z+fly,out=(m,n)=>[[m+n,'Close, but that\'s an hour out.'],[m-n,'Close, but that\'s an hour out.']],turn=(p,z)=>`${p.n} is ${z>0?'ahead of':'behind'} Zulu`;
  return[{z:-A,v:say(z),q:`${zulu(a,A)}${A?A>0?', so take that off':', so add that on':''}. What's Zulu when you leave?`,...three(z,[...(A?[[d+A,`That's the wrong way. ${turn(a,A)}, so ${A>0?'go back':'go forward'}.`]]:[]),...out(z,60)])},
    {v:say(y),q:`Now fly for ${dur(fly)}. What's Zulu when you land?`,...three(y,[[y-30,'That\'s half an hour short.'],[y+60,'That\'s an hour too many.'],[y-60,'That\'s an hour short.']])},
    {z:B,v:say(y+B),q:`${zulu(b,B)}${B?B>0?', so add that on':', so take that off':''}. What do the clocks there say?`,...three(y+B,[...(B?[[y-B,`That's the wrong way. ${turn(b,B)}, so ${B>0?'go forward':'go back'}.`]]:[]),...(B%60?[[y+B-B%60,`You're ${B%60===30||B%60===-30?'half an hour':dur(B%60)} out. ${b.n} isn't a whole number of hours from Zulu.`]]:[]),...out(y+B,60)])}]}
/* the same sum in one go */
function solo(a,b,dep,fly){const D=off(b,dep+fly*MIN)-off(a,dep),d=mins(a,dep),r=d+fly+D,w=D>0?'ahead of':'behind';
  return{q:D?`${b.n}'s clocks are ${hrs(D)} ${w==='behind'?'behind':'ahead of'} ${a.n}'s.`:`${b.n}'s clocks say the same as ${a.n}'s.`,...three(r,D?[[d+fly,`That's right by ${a.n}'s clocks. ${b.n}'s are ${hrs(D)} ${w==='behind'?'behind':'ahead'}.`],[d+fly-D,`That's the wrong way. ${b.n}'s ${w} ${a.n}, so ${D>0?'add it on':'take it off'}.`],[r+60,'That\'s an hour too many.'],[r-60,'That\'s an hour short.']]:[[r-60,'That\'s an hour short.'],[r+30,'That\'s half an hour too many.'],[r+60,'That\'s an hour too many.']])}}
/* two places where counting lines gives the real difference: whole hours, and not the long way round */
const hops=(a,b,t,u=t)=>{const n=line(b)-line(a);return n&&Math.abs(n)<5&&Math.abs(a.lo-b.lo)<75&&off(b,t)-off(a,t)===n*60&&off(b,u)===off(b,t)?n:0};
return{off,line,sun,up,light,edges,day,say,mins,clock,dur,hrs,days,plan,steps,solo,hops,odd,DARK}})();
if(typeof module==='object')module.exports=WHEN;
