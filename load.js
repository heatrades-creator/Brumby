/* How much fuel: enough to get there with some to spare, and light enough to go. These are the sums, and trips.js has the screens.
   Everything's worked out in kilograms and shown in what pilots count in: litres of avgas for the small planes, and kilos of jet fuel for the turbines. A litre of avgas is 0.72 kg (CASA guide, page 105) and a litre of jet fuel is about 0.8 (page 526).
   The spare is what CASA wants left in the tanks when she lands, by day and by eye (page 098). It's half an hour for most planes. Big ones carry a bit more.
   Weights, tanks and take-off runs are the real plane's, from specs.json. What she burns is her full tanks shared out over her range. A plane that's missing a figure never gets asked about. */
const LOAD=(()=>{
const AV=.72,JET=.8,YOU=80,HEAVY=5700;
/* the longest runway in metres, and how high the airport is, for capitals where that could matter: the short ones and the high ones. Each came from the country's own airport guide, or from two or more airport lists that agree. 0 means she's near enough to the sea. A city that isn't here has a runway to spare, or its figures don't agree, or nobody's looked it up, so the runway never comes into it */
const RUNWAY={Wellington:[1945,0],Bern:[1730,510],Roseau:[1936,0],Praia:[2100,0],Dili:[1850,0],Funafuti:[1524,0],'South Tarawa':[2011,0],Palikir:[2012,0],Suva:[2148,0],Yaren:[2150,0],Ngerulmud:[2195,0],Honiara:[2200,0],
'La Paz':[4000,4062],Quito:[4098,2411],Sucre:[3600,3104],Bogotá:[3800,2548],'Addis Ababa':[3800,2334],'Mexico City':[3952,2230],Asmara:[3000,2335],Sanaa:[3252,2199],Kabul:[3500,1790],Windhoek:[4575,1719],Nairobi:[4117,1625],'Guatemala City':[2987,1509],Kathmandu:[3350,1338],Antananarivo:[3100,1279]};
/* what fits behind the seats, in kg, for the two-seaters: 120 lb in a 152 and 100 lb in an Airtourer. In a Super Cub the cargo has the other seat, and there's nowhere in a Mustang to put any */
const BAGS={c152:54,airtourer:45},ALONE=['cub'],NONE=['mustang'];
/* how thick the air is at a height, next to the sea. 1 is the same */
const thick=m=>(1-2.25577e-5*m)**4.2559;
/* 24, 3,200, 21,000: two figures are plenty, and they're easier to work with */
const two=(x,f=Math.round)=>{const k=10**Math.max(0,Math.floor(Math.log10(x))-1);return f(+(x/k).toFixed(6))*k},nice=x=>{const k=10**Math.floor(Math.log10(x));return[1,2,5,10].find(n=>n*k>=x*.999)*k},say=n=>Math.round(n).toLocaleString('en-AU');
/* a plane's own figures, with her parts on. p is from fleet.js, st is what stats() makes of her and s is her line in specs.json. full, burn and step are in litres or kilos, whichever she counts in, and kg turns one into the other */
function plane(p,st,s,fit=[]){const av=/[px]/.test(p.k),kg=av?AV:1,raw=s.fk||s.fu&&s.fu[0]*(av?AV:JET),[e,m]=s.w;if(!raw||!e||!m||NONE.includes(p.id))return null;
  const tank=raw*(fit.includes('t')?1.3:1),full=Math.round(tank/kg),burn=two(tank/kg/(st.r/st.v)),max=m+st.l-p.l,big=m>HEAVY,crew=s.s==='1'||ALONE.includes(p.id)?1:2;
  return{av,kg,full,burn,v:st.v,max,lift:max-e,empty:e,pay:BAGS[p.id]?BAGS[p.id]+st.l-p.l:p.u?1/0:st.l,crew,you:crew*YOU,/* the DC-3 and the Catalina are piston planes over 5,700 kg, so they carry 45 minutes */hold:av&&big?45:30,more:big||/[js]/.test(p.k)?.05:0,to:s.to&&s.to[1]!=='r'?s.to[0]:0,step:nice(full/110)}}
const unit=(P,n)=>`${say(n)}\u00a0${P.av?n===1?'litre':'litres':'kg'}`;
/* metres to get off the ground at a weight. A tenth heavier is a fifth further, and thin air makes it further again (FAA handbook, 11-15 and 11-16) */
const roll=(P,kg,h=0)=>P.to*(kg/P.max)**2/thick(h)**2;
/* one trip. d is how far and h is a number made from the two cities, so it's the same load every time. The load's picked so full tanks are too heavy, but there's still a good gap to aim for. Null if there's nothing to work out: then she just goes */
function plan(P,d,h,rw){if(!P)return null;const min=Math.round(d/P.v*60),way=P.burn*min/60,keep=P.burn*P.hold/60+way*P.more,low=Math.ceil(way+keep),most=Math.floor(P.full/P.step)*P.step;if(min<20||low>P.full*.86)return null;
  const go=rw&&P.to?P.max*thick(rw[1])*Math.sqrt(rw[0]/P.to):1/0,short=go<P.max*.985,top=short?go:P.max,free=top-P.empty-P.you,gap=1.14+(h%7)*.03;
  let want=free-low*gap*P.kg;const n=nice(Math.max(5,want/60));want=Math.floor(Math.min(want,P.pay)/n)*n;const cargo=want,high=Math.floor((free-cargo)/P.kg);
  if(cargo<Math.max(10,P.lift*.04)||high>P.full*.95||high-low<P.step*3||high<low*1.07)return null;
  /* two tidy numbers a pilot could aim for: the middle of the gap, and a first guess of full tanks */
  const mid=Math.round((low+high)/2/P.step)*P.step;return{...P,k:h%3,d,min,way:Math.round(way),keep:Math.round(keep),low,high,cargo,short,rw:short?rw:null,most,mid,top:Math.round(top)}}
const weight=(L,f)=>L.empty+L.you+L.cargo+f*L.kg,over=(L,f)=>Math.round(weight(L,f)-L.top),ok=(L,f)=>f>=L.low&&f<=L.high,needs=(L,f)=>Math.round(roll(L,weight(L,f),L.rw[1])/5)*5;
/* minutes of fuel left when she lands. Under nothing means she never gets there */
const left=(L,f)=>Math.floor((f-L.burn*L.min/60*(1+L.more))/L.burn*60+1e-6);
/* what's wrong with this much fuel, if anything: dry, she runs out on the way. low, she gets there but eats into the spare. heavy, she can't get off */
const how=(L,f)=>f>L.high?'heavy':f>=L.low?'ok':f<L.way?'dry':'low';

/* ---------- the questions ---------- */
const dur=m=>{const h=Math.floor(m/60),x=m%60;return[h&&h+'\u00a0h',(x||!h)&&x+'\u00a0m'].filter(Boolean).join('\u00a0')};
/* three to pick from, smallest first. w is the wrong ones, best first, and h says what went wrong with each. k says how many should be smaller than the right one, so it isn't always in the same spot */
const three=(a,f,w,k)=>{const seen=new Set([f(a)]),q=w.filter(([m])=>m>0&&!seen.has(f(m))&&seen.add(f(m))),lo=q.filter(x=>x[0]<a),hi=q.filter(x=>x[0]>a),n=Math.max(2-hi.length,Math.min(lo.length,k%3)),l=[[a,''],...lo.slice(0,n),...hi.slice(0,2-n)].sort((x,y)=>x[0]-y[0]);return{o:l.map(x=>f(x[0])),n:l.map(x=>x[0]),h:l.map(x=>x[1]),a:l.findIndex(x=>!x[1])}};
const half=L=>L.hold===45?'45 minutes':'half an hour';
/* 91, 143, 3,240. Rounds the least up and the most down, so a tidy answer's never a wrong one */
const tidy=(x,f=Math.round)=>{const k=10**Math.max(0,Math.floor(Math.log10(Math.max(1,x)))-2);return f(+(x/k).toFixed(6))*k},up=Math.ceil,down=Math.floor;
/* the time, the least she needs, then the most she can lift. On a short runway the last one goes by metres */
function steps(L){const u=n=>unit(L,n),t=L.min,un=L.av?'litres':'kg',lo=tidy(L.low,up),hi=tidy(L.high,down),kg=L.lift-L.you-L.cargo,far=L.rw?roll(L,L.max,L.rw[1])/L.rw[0]:1,long=Math.round((far-1)*100),off=Math.max(1,Math.round((1-L.top/L.max)*100)),k=L.k;
  return[{v:dur(t),q:`${say(L.d)} nautical miles at ${L.v} knots. How long is that?`,...three(t,dur,[[Math.round(t*1.25),`Too long. A knot's a mile an hour, so share the ${say(L.d)} into lots of ${L.v}.`],[Math.round(t*.75),`Too short. She only covers ${L.v} miles in an hour.`],[Math.round(t*1.5),`Way too long. She covers ${L.v} miles every hour.`],[Math.round(t*.5),`Way too short. She only covers ${L.v} miles in an hour.`]],k)},
    {v:u(lo),q:`She burns ${say(L.burn)} ${un} an hour. Fly for ${dur(t)}, and land with ${half(L)} to spare${L.more?', plus 5%':''}. How much is that?`,...three(lo,u,[[tidy(L.way),`That gets you there with nothing left. Add ${half(L)}, at ${say(L.burn)} ${un} an hour.`],[tidy(L.low+L.burn*L.hold/60),`That's double the spare. You only need ${half(L)}.`],[tidy(L.way*.75),`That won't even get you there, at ${say(L.burn)} ${un} an hour.`],[tidy(L.low+L.burn*L.hold/30),`That's too much spare. You only need ${half(L)}.`]],k+1)},
    L.short?{v:'-'+off+'%',q:`At the most she's allowed to weigh, she needs ${long}% more runway than there is. Each 1% lighter saves about 2%. How much lighter does she need to be?`,...three(off,n=>n+'%',[[long,`That's how far over you are. Each 1% saves 2, so it's about half.`],[Math.floor(off/2),'That\'s only half enough. She\'d still run out of runway.'],[long*2,'That\'s doubled. Each 1% saves 2, so halve it.'],[Math.floor(off/4),'That won\'t save much runway.']],k+2)}
    :{v:u(hi),q:`She can lift ${say(L.lift)} kg, and ${L.crew>1?'you two':'you'} and the cargo are ${say(L.you+L.cargo)}. ${L.av?'A litre weighs 0.72 kg. ':''}How much fuel can she take?`,...three(hi,u,L.av?[[tidy(kg),'That\'s the kilos. Divide by 0.72 to get litres.'],[tidy((L.lift-L.cargo)/AV),`Too much. Take off your own weight${L.crew>1?', both of you,':''} as well.`],[tidy(kg*AV),'Divide by 0.72 to turn kilos into litres. That\'s multiplied.'],[tidy(L.lift/AV),'Too much. Take the people and the cargo off first.']]:[[tidy(kg*1.3),'Too heavy. Take the people and the cargo off what she can lift.'],[tidy(kg*.7),'She can take more than that.'],[tidy(kg*1.6),'Much too heavy. Take the people and the cargo off first.'],[tidy(kg*.45),'She can take a lot more than that.']],k+2)}]}
/* the same thing in one go. The wrong ones are the two real mistakes: only enough to get there, and too much to lift */
function solo(L){const s=L.step,few=Math.min(Math.round(L.way/s)*s,(up(L.low/s)-1)*s),bit=Math.max(up((L.high+1)/s)*s,Math.min(Math.round(L.high*1.15/s),Math.round((L.high+L.most)/2/s))*s),fat=f=>L.short?`Too heavy. She'd need ${say(needs(L,f))} metres, and there's ${say(L.rw[0])}.`:`Too heavy. That's ${say(Math.max(1,over(L,f)))} kg more than she can lift.`;
  return{q:`How much fuel? Keep ${half(L)} to spare${L.more?', plus 5%':''}.`,...three(L.mid,n=>unit(L,n),[[few,`That gets you there with less than ${half(L)} left.`],[bit,fat(bit)],[Math.round(L.way*.7/s)*s,'You\'d run dry on the way.'],[L.most,fat(L.most)]],L.k)}}
return{RUNWAY,plane,plan,unit,weight,over,ok,how,left,needs,roll,thick,steps,solo,tidy,half,dur,say}})();
if(typeof module==='object')module.exports=LOAD;
