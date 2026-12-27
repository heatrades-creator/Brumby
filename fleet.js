/* The planes you fly on side trips, in the order you fly them, and the sums for a trip. trips.js has the screens.
   Every stock figure is the real aeroplane's, from its maker, an air force or a flying magazine. Sources don't always agree, so they're a fair middle, not a flight manual.
   v is cruise in knots, r is range in nautical miles, l is load in kg and c is ceiling in feet. u:1 means the load includes the people and the fuel. Without it, it's only what you can put in the back.
   y is the year the type first flew or was first sold. b is what it's good at, w is what it isn't, and f is something worth remembering. k is the engine: p piston, x piston with a turbo already, t turboprop, j jet, s for the really fast ones.
   Never rename an id. People's planes and parts are saved under them. New planes can go anywhere in the list. */
const FLEET=(()=>{
const L=[
['Learning to fly',[
['c152','Cessna 152',1977,'p',107,415,267,14700,1,'Simple and forgiving. A lot of pilots learnt in one.','Slow, and two people with their bags is about all she\'ll lift.','Cessna built more than 7,500 of them, from 1977 to 1985.'],
['airtourer','Victa Airtourer 115',1961,'p',113,617,260,14000,1,'All metal, with a big clear canopy and a view to match.','Two seats, and not much room for anything else.','She\'s Australian. Victa was better known for lawnmowers, and built 168 of these.'],
['warrior','Piper Warrior II',1977,'p',127,590,441,14000,1,'Steady, predictable, and there are seats for four.','There\'s one door, over the right wing, so everyone climbs in the same way.','Earlier ones had a stubby wing people called the Hershey Bar. The Warrior\'s tapers towards the tips.'],
['c172','Cessna 172S',1955,'p',124,640,398,14000,1,'Does everything pretty well, with a clear view of the ground under that high wing.','Never the fastest at anything.','More than 44,000 have been built. No other aircraft comes close.']]],
['Bush work',[
['cub','Piper Super Cub',1954,'p',100,400,372,19000,1,'Off the ground in about 60 metres. Any paddock will do.','A tailwheel, so she\'ll try to swap ends on the ground if you let her.','Bush pilots fit big soft tyres and land on gravel, sand and riverbeds.'],
['c185','Cessna 185 Skywagon',1961,'p',145,720,737,17150,1,'Lifts nearly three times what a 152 can.','A tailwheel and a big engine. She\'ll swing on take-off if your feet are asleep.','Built from 1961 to 1985, and plenty are still working for a living.'],
['beaver','DHC-2 Beaver',1947,'p',117,395,953,18000,1,'The doors are wide enough to roll a fuel drum through.','A big old engine and no hurry. A 172 would beat her home.','Before they drew her, de Havilland Canada asked bush pilots what they wanted.'],
['airvan','GA8 Airvan',1995,'x',134,730,851,20000,1,'Eight seats, a flat floor and a big sliding door.','Built like a delivery van, so don\'t expect a sports car.','Made in the Latrobe Valley, in Victoria.']]],
['Going places',[
['c210','Cessna T210 Centurion',1957,'x',192,1235,770,27000,1,'A turbo squeezes the thin air, so she keeps her power up high.','The wheels fold away. That\'s one more thing to forget.','No struts under those wings. They hold themselves up.'],
['bonanza','Beechcraft Bonanza G36',1947,'p',174,920,550,18500,1,'Quick and comfortable, with room for six.','Folding wheels and a propeller lever, so your hands are always busy.','In production for more than 75 years, longer than any other aeroplane.'],
['mooney','Mooney 201',1977,'p',169,974,499,18800,1,'201 miles an hour out of 200 horsepower.','Low and snug. You wear her more than you sit in her.','The tail looks like it went on backwards. The speed came from smoothing out everything that dragged.'],
['sr22','Cirrus SR22',2000,'p',183,1170,602,17500,1,'If it all goes wrong, there\'s a parachute for the whole plane.','The wheels don\'t fold, so they drag the whole way.','By December 2026, those parachutes had brought 316 people down alive.']]],
['Two engines',[
['islander','Britten-Norman Islander',1965,'p',142,755,930,17200,0,'Gets in and out of tiny island strips, with a spare engine for the water.','Two engines to feed, and a Cirrus still leaves her behind.','She flies the shortest airline route in the world, in Scotland. It\'s 2.7 km. The record is 53 seconds.'],
['seneca','Piper Seneca V',1971,'x',200,870,604,25000,1,'The propellers turn opposite ways, so there\'s no worse engine to lose.','Two of everything to check, feed and fix.','On most twins, one engine is worse to lose than the other. It\'s called the critical engine.'],
['baron','Beechcraft Baron G58',1960,'p',202,1480,707,20688,1,'Quick, and she\'ll go a long way on one fill.','Lose an engine and she swings. You have to be quick on the rudder.','There have been Barons since 1960, and about 7,000 have been built.'],
['dc3','Douglas DC-3',1935,'p',143,1300,2700,24100,0,'Tough as an old boot. Some are still at work.','There\'s no pressure in the cabin, so she can\'t take passengers up over the weather.','The first airliner to make money just by carrying people. Some fly in Antarctica now, on turbine engines.']]],
['Turbines',[
['caravan','Cessna Grand Caravan EX',0,'t',185,912,1602,25000,1,'One turbine, a huge load, and she\'s happy on dirt.','Big struts and wheels that don\'t fold. She\'s no racer.','The pod along her belly is a boot for the bags.'],
['otter','DHC-6 Twin Otter 400',1965,'t',182,763,2111,25000,1,'Short strips, on wheels, skis or floats. She isn\'t fussy.','There\'s no pressure in the cabin, so you ride down in the bumps.','The biggest seaplane fleet in the world is in the Maldives, and it\'s all Twin Otters.'],
['pc12','Pilatus PC-12 NGX',1991,'t',290,1803,1014,30000,0,'As comfy as a small jet, with one engine to feed.','One engine, so there\'s no spare.','The Royal Flying Doctor Service was the first to buy them.'],
['kingair','King Air 350',1988,'t',312,1806,1134,35000,0,'Two turbines, and a cabin with pressure at 35,000 feet.','Turbines like it high. Down low they drink.','The Flying Doctors have these too.']]],
['Old warriors',[
['catalina','PBY-5A Catalina',1935,'p',109,2190,6582,15800,1,'Lands on water or land, and flies all day and all night.','Barely faster than the 152 you started in.','In the war, Qantas flew them from Perth to Ceylon with no radio. It took about 30 hours, so passengers saw the sun come up twice.'],
['mustang','P-51D Mustang',1940,'x',315,1434,2025,41900,1,'Fast, and she goes a very long way with drop tanks.','All that engine pulls hard to one side on take-off.','About 15,500 were built. The scoop on her belly keeps the engine cool.'],
['spitfire','Spitfire Mk IX',1936,'x',282,377,857,43000,1,'Light on the controls and lovely in a turn.','Short legs. After 377 nautical miles you\'re a glider.','More than 20,000 were built.']]],
['Little jets',[
['hondajet','HondaJet Elite II',2003,'j',422,1547,794,43000,0,'The engines sit on top of the wings, which leaves more room inside.','She\'s small. Fill the seats or fill the tanks.','Yes, that Honda.'],
['cj4','Citation CJ4',2008,'j',451,2165,3152,45000,1,'One pilot can fly her, all the way up at 45,000 feet.','One pilot means one person doing everything.','She can fly higher than a 737.'],
['learjet','Learjet 35A',1973,'j',445,2196,1447,45000,0,'Climbs like a fighter. The wing started out on one.','You can\'t stand up inside.','In 1996 one flew right around the world in 49 hours and 21 minutes.'],
['g650','Gulfstream G650ER',2009,'j',488,7500,2948,51000,0,'Goes further than a 747-400.','All that aeroplane, and 19 seats at the most.','In 2019 one flew from Singapore to Tucson, in Arizona, without stopping. That\'s 8,379 nautical miles.']]],
['Airliners',[
['bae146','BAe 146',1981,'j',420,1600,10040,31000,0,'Very quiet, so she\'s welcome at airports in the middle of cities.','Four engines to look after on a small airliner.','She isn\'t fast for a jet, but she can use short runways and steep approaches.'],
['b737','Boeing 737-800',1967,'j',452,2935,20276,41000,0,'Quick to load, quick to turn around, and off again.','She sits so low that the engines had to be made flat underneath.','The first 737 flew in 1967, and they\'re still making them.'],
['a320','Airbus A320',1987,'j',447,3300,20000,39100,0,'The computers step in before you can stall her or roll too far.','The two sidesticks don\'t move together, so pilots have to say who\'s flying.','The first airliner flown by digital wire instead of cables.'],
['b787','Boeing 787-9',2009,'j',488,7565,52587,43100,0,'Mostly carbon fibre, so she\'s light and goes a long way.','Too much aeroplane for a short hop.','Since 2018, Qantas has flown them from Perth to London without stopping. It takes about 17 hours.'],
['a350','Airbus A350-900',2013,'j',488,8500,53300,43100,0,'53 tonnes in the hold, and enough range for half the world.','She needs a big airport and a long runway.','One version can go 9,700 nautical miles.']]],
['Heavy haulers',[
['c130','C-130J Hercules',1954,'t',348,1800,19051,28000,0,'Uses dirt strips, and the tail opens into a ramp.','Loud, and hardly any windows.','The first one flew in 1954, and they\'re still making them.'],
['b747','Boeing 747-400',1969,'j',488,7260,71500,45100,0,'Lots of everything: seats, freight and range.','Four engines to feed. Newer jets do it with two.','In 1989 Qantas flew one from London to Sydney without stopping. It took 20 hours and 9 minutes.'],
['an124','Antonov An-124',1982,'j',450,2430,150000,39370,0,'The nose lifts up, and you can drive 150 tonnes straight in.','Full up, she only goes 2,430 nautical miles.','She can kneel down at the front to make loading easier.'],
['a380','Airbus A380',2005,'j',488,8000,84000,43000,0,'Two full decks. She usually has about 545 seats, and could have 853.','Too big for a lot of airports.','Airbus built about 250, then stopped.']]],
['NASA\'s hangar',[
['t38','T-38 Talon',1959,'s',706,870,2219,50000,1,'Faster than sound, and astronauts train in her.','She lands fast and doesn\'t go far.','The first supersonic trainer. NASA\'s astronauts still fly them to stay sharp.'],
['guppy','Super Guppy',1965,'t',220,1734,24721,25000,0,'Swallows pieces of rocket whole. The hold is 7.6 metres wide.','Shaped like a whale, and about as quick.','The whole nose swings open sideways. Underneath, she\'s an old Boeing airliner.'],
['concorde','Concorde',1969,'s',1173,3900,12700,60000,0,'Twice the speed of sound. New York to London in under three hours.','Loud, thirsty, and only about 100 seats.','She got so hot that she grew 15 to 25 centimetres on every flight.'],
['er2','Lockheed ER-2',1981,'s',410,3000,1180,70000,0,'Works at 70,000 feet, far above any airliner.','She\'s so hard to land that a second pilot chases her in a car, calling out her height.','The pilot wears a pressure suit, like an astronaut.'],
['sr71','SR-71 Blackbird',1964,'s',1906,2520,1600,85000,0,'The fastest jet there\'s ever been.','She leaked fuel on the ground. The gaps closed up once she got hot and grew.','New York to London in 1 hour, 54 minutes and 56 seconds, in 1974.']]]];
/* not built yet. The names are shown at the end of the road, marked as still to come */
const SPACE=[['x15','X-15',1959,'Dropped from a bomber, she reached 4,520 miles an hour and the edge of space.'],['mercury','Mercury-Redstone',1961,'The first American in space. The whole trip took 15 minutes.'],['gemini','Gemini-Titan',1965,'Two seats, and the place they learnt to meet up in orbit.'],['saturn','Saturn V',1967,'110 metres tall. She took people to the moon.'],['shuttle','Space Shuttle',1981,'Up like a rocket and home like a glider, 135 times.'],['sls','SLS and Orion',2022,'In April 2026 she took four people around the moon, further from home than anyone had ever been.']];
const ALL=L.flatMap(([ch,l],g)=>l.map(([id,n,y,k,v,r,l,c,u,b,w,f])=>({id,n,y,k,v,r,l,c,u,b,w,f,ch,g}))),IDX=new Map(ALL.map((p,i)=>[p.id,p.i=i]));

/* ---------- parts ---------- */
/* five for every plane: what each one does to the figures, and what it's called on each kind of plane, with a true reason it works */
const UP={e:{v:1.15},p:{v:1.06,r:1.06},t:{r:1.3},c:{c:1.2},h:{l:1.25}},SLOTS=Object.keys(UP);
const STAT={v:['Speed','kt'],r:['Range','NM'],l:['Load','kg'],c:['Ceiling','ft']};
const PART={
e:{p:['Engine','Bigger engine','More power to push against the drag.'],t:['Engine','Stronger turbine','More power to push against the drag.'],j:['Engines','Bigger fans','A big fan moves more air for the same fuel.'],s:['Engines','Hotter engines','More thrust to push against the drag.']},
p:{p:['Propeller','New propeller','Better blades turn more of the engine\'s power into pull.'],t:['Propeller','Five-blade propeller','More blades use the power without the tips going too fast.'],j:['Winglets','Winglets','They stop some of the air spilling around the wingtips, so there\'s less drag.'],s:['Skin','Smoother skin','At this speed, every rough edge is drag.']},
t:{p:['Tanks','Long-range tanks','More fuel, so fewer stops.'],t:['Tanks','Long-range tanks','More fuel, so fewer stops.'],j:['Tanks','Extra tanks','More fuel, so fewer stops. They\'re inside her, so tap to see them.'],s:['Tanks','Extra tanks','More fuel, so fewer stops. They\'re inside her, so tap to see them.']},
c:{p:['Turbo','Turbocharger','It squeezes thin air thick again, so the engine keeps its power up high.'],x:['Cooler','Intercooler','It cools the air after the turbo. Cool air is thicker, so the engine breathes better.'],t:['Wing','Lighter wing','Less weight to hold up, so she can climb higher.'],j:['Wing','Lighter wing','Less weight to hold up, so she can climb higher.'],s:['Wing','Lighter wing','Less weight to hold up, so she can climb higher.']},
h:{p:['Hold','Cargo pod','It hangs under her belly, so there\'s room for more and the weight stays low.'],t:['Hold','Big cargo door','Bigger things fit, and they go in faster.'],j:['Hold','Big cargo door','Bigger things fit, and they go in faster.'],s:['Hold','Payload bay','Room for the gear she was built to carry.']}};
/* some planes have a part of their own, because of how the real one's built or what really was bolted on. The first word in each is the letter of the part */
const OWN={};for(const[l,s,...p]of[
['c152 c172 cub c185 beaver airvan c210 islander caravan otter','h','Pod','Cargo pod','It hangs under her belly, so there\'s room for more and the weight stays low.'],
['airtourer warrior bonanza mooney sr22 seneca baron mustang','h','Legs','Stronger legs','Tougher legs and bigger tyres, so she can take off heavier.'],
['spitfire','h','Kegs','Beer kegs','In 1944, Spitfires really did carry beer to Normandy like this.'],
['dc3 catalina','h','Hold','Big cargo door','Bigger things fit, and they go in faster.'],
['c130','h','Ramp','Wider ramp','Bigger things fit, and they drive straight in.'],
['guppy an124','h','Nose','Quicker nose','It opens right up, so whatever she\'s carrying goes straight in.'],
['t38','h','Pod','Travel pod','It hangs under her belly. There\'s nowhere else to put a bag.'],
['er2','h','Pods','Super pods','They sit under the wings, with room for more instruments.'],
['sr71','h','Pod','Pod on her back','NASA really did fly a rocket engine test up there, in the 1990s.'],
['dc3','t','Tanks','Long-range tanks','More fuel, so fewer stops. They\'re inside her, so tap to see them.'],
['a320 b737 a350 b747 a380 g650 hondajet','p','Winglets','Taller winglets','They stop some of the air spilling around the wingtips, so there\'s less drag.'],
['pc12','p','Propeller','Seven-blade propeller','More blades use the power without the tips going too fast.'],
['c130','p','Propeller','Eight-blade propeller','More blades use the power without the tips going too fast.']])for(const i of l.split(' '))OWN[i+s]=p;
const part=(i,s)=>{const k=ALL[i].k,p=OWN[ALL[i].id+s]||PART[s][k]||PART[s].p;return{s,short:p[0],n:p[1],d:p[2],up:UP[s]}};
/* which part a city has. It depends on the plane as well, so a city's worth a second visit */
function loot(city,i){let h=2166136261;for(const c of city+ALL[i].id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>13;h=Math.imul(h,1540483477)>>>0;return SLOTS[((h^h>>>15)>>>0)%5]}
/* the figures with some parts fitted. One that no part touches stays exactly the real one */
const stats=(i,fit=[])=>{const p=ALL[i],o={v:p.v,r:p.r,l:p.l,c:p.c};for(const s of fit)for(const k in UP[s])o[k]*=UP[s][k];for(const k in o)if(o[k]!==p[k])o[k]=o[k]>=1e3?Math.round(o[k]/10)*10:Math.round(o[k]);return o};
/* how long a bar is, out of 1. The slowest and the fastest are 18 times apart, so equal steps along the bar are equal jumps, not equal knots */
const ENDS=Object.fromEntries(Object.keys(STAT).map(k=>[k,[Math.min(...ALL.map(p=>p[k]))/1.5,Math.max(...ALL.map(p=>p[k]))*1.35]]));
const bar=(k,x)=>Math.log(x/ENDS[k][0])/Math.log(ENDS[k][1]/ENDS[k][0]);

/* ---------- a trip ---------- */
const R=Math.PI/180;
/* nautical miles between two places, and which way to go */
function dist(a,b){const p=a.la*R,q=b.la*R,d=(b.lo-a.lo)*R;return Math.round(Math.acos(Math.min(1,Math.sin(p)*Math.sin(q)+Math.cos(p)*Math.cos(q)*Math.cos(d)))/R*60)}
function way(a,b){const p=a.la*R,q=b.la*R,d=(b.lo-a.lo)*R,t=Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/R;return['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round((t+360)/45)%8]}
/* what one hop takes, in gold earned while you learn, and what it pays. Nobody flies further than one full tank, so range decides where she can go at all.
   Speed gets you there sooner, ceiling keeps you out of the weather and load is what you're paid for. A fuel stop (f on a place) is a quick one: less to do on the ground, and no more than the miles are worth */
function quote(i,fit,a,b){const s=stats(i,fit),p=ALL[i],d=dist(a,b),rough=.5*(1-Math.min(1,s.c/45000));
  const prep=b.f?10:35+p.g*8,air=d*(1+rough)/(s.v/4+15),pay=((b.f?0:8)+d/150)*(1+.35*Math.log10(p.l/250))*s.l/p.l;return{d,need:Math.round(prep+air),pay:Math.max(1,Math.round(pay))}}
/* every place she can get to from a, hopping no further than r nautical miles at a time: {name: [place, the stop before it, miles so far]}.
   Each stop counts as 100 miles more, so it's the fewest stops that don't go a long way round. A place she can't get to isn't in it */
const HOP=100,vec=p=>p.v3??=[Math.cos(p.la*R)*Math.cos(p.lo*R),Math.cos(p.la*R)*Math.sin(p.lo*R),Math.sin(p.la*R)];
function plan(r,a,P){const out=new Map(),to=new Map([[a.n,[a,null,0]]]),near=Math.cos(Math.min(Math.PI,(r+1)/60*R));while(to.size){let u=null;for(const x of to.values())if(!u||x[2]<u[2])u=x;const p=u[0],v=vec(p);to.delete(p.n);out.set(p.n,u);
  for(const q of P){if(out.has(q.n))continue;const w=vec(q);if(v[0]*w[0]+v[1]*w[1]+v[2]*w[2]<near)continue;const d=dist(p,q),m=u[2]+d+HOP;if(d<=r&&m<(to.get(q.n)?.[2]??1/0))to.set(q.n,[q,p,m])}}return out}
/* the stops on the way to b, ending with b. Null if she can't get there */
function path(m,b){const o=[];for(let x=m.get(b.n);x?.[1];x=m.get(x[1].n))o.unshift(x[0]);return o.length?o:null}
/* where a ship would take her, if she can't fly to every part she still needs from here: the nearest place she can. Null if she doesn't need one */
function boat(i,fit,a,P){const r=stats(i,fit).r,need=SLOTS.filter(s=>!fit.includes(s)),caps=P.filter(p=>!p.f),ok=m=>need.every(s=>caps.some(c=>m.has(c.n)&&(c.n!==a.n||m.size>1)&&loot(c.n,i)===s)),m=plan(r,a,P);if(ok(m))return null;
  const seen=new Set(m.keys());for(const p of P.filter(p=>!seen.has(p.n)).sort((x,y)=>dist(a,x)-dist(a,y))){if(seen.has(p.n))continue;const m=plan(r,p,P);if(ok(m))return p;for(const n of m.keys())seen.add(n)}return null}
/* the gold for the whole way */
const tour=(i,fit,a,l)=>l.reduce((t,p,k)=>t+quote(i,fit,k?l[k-1]:a,p).need,0);
/* what she's worth. Selling one with all five parts pays for the next, with a bit left over */
const cost=i=>500+i*250,PROFIT=100,worth=(i,n)=>Math.round(cost(i)*.7)+Math.round((cost(i+1)+PROFIT-Math.round(cost(i)*.7))*n/5);
/* where her 3D shape isn't quite hers, so nobody learns a wrong detail from it. LICENSES.txt says where the rest came from */
const SHAPE={mooney:'Her 3D shape started as a later Mooney, the M20M, so small details may be off.',c185:'Her 3D shape started as a Cessna 180, the plane she grew out of.',seneca:'Her 3D shape started as an older Seneca II, so small details may be off.',an124:'Her 3D shape started as an An-225, her bigger sister, so small details may be off.'};
for(const id of['airtourer','airvan','bonanza','baron','hondajet','cj4','learjet','g650'])SHAPE[id]='Her 3D shape is built from published sizes, so small details may be off.';
return{L,ALL,IDX,SHAPE,SPACE,UP,SLOTS,STAT,part,loot,stats,bar,dist,way,quote,plan,path,tour,boat,cost,worth,PROFIT}})();
if(typeof module==='object')module.exports=FLEET;
