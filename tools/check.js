/* Run this after changing anything:  node tools/check.js
   It checks the files are complete, that quotes and words aren't damaged, that nobody can pass by guessing, that every hands-on challenge makes sense, and that the
   rules in CLAUDE.md about saved progress, offline use, fonts and versions haven't been broken. No installs needed. tools/play.js plays the game itself. */
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,'..',f),read=f=>JSON.parse(fs.readFileSync(at(f),'utf8'));
const L=read('lessons.json'),G=read('glossary.json'),S=read('stories.json'),PK=read('packs.json'),WN=require(at('when.js')),D=new Function('WHEN',fs.readFileSync(at('drills.js'),'utf8')+';return DRILLS')(WN);
const page=p=>{const[c,n]=String(p).split('-');return!!PK.book[c]?.[n-1]};
const even=s=>['()','[]','“”'].every(([a,b])=>s.split(a).length===s.split(b).length);
const bad=[],no=(ok,msg)=>{if(!ok)bad.push(msg)},pick=a=>a[Math.random()*a.length|0];

/* lessons */
const ids=new Set(),byCh={};let ex=0,tf=[0,0],longest=0,picks=0;
for(const l of L){const w=`"${l.t}"`;no(l.x[0]?.k==='t',`${w} should start with a teaching card`);
  for(const x of l.x){const at=`${w}, ${x.i}`;if(x.p)no(page(x.p),`${at}: there's no handbook page ${x.p}`);if(x.f)no(PK.pics[x.f],`${at}: there's no picture ${x.f}`);
    if(x.s)no(/^[“"(]?[A-Z0-9]/.test(x.s)&&!/\bNOTE\.$|\bFigure [\d-]+\.$|[a-z]{3}[.!?][”"]? [a-z]/.test(x.s),`${at}: the handbook quote looks garbled`);
    if(x.s)no(even(x.s)&&!/…$|\( \)|[a-z]\.\d|\(Section \d+\) [A-Z]|^Class [A-G] All /.test(x.s),`${at}: the handbook quote is cut off, has a heading stuck to it or is missing a bracket or quote mark`);
    if(x.k==='m')for(const j of[0,1])no(new Set(x.m.map(m=>m[j])).size===x.m.length,`${at}: two pairs share the same words`);
    if(x.k==='t')continue;ex++;(byCh[l.c]??=[]).push(x);const q=`${w}, ${x.i}`;
    no(/^[0-9a-f]{7}$/.test(x.i),`${q}: needs a 7 character id`);no(!ids.has(x.i),`${q}: id used twice`);ids.add(x.i);
    if(x.k==='q'||x.k==='f'){no(x.w?.length>=3&&new Set([x.a,...x.w]).size===x.w.length+1,`${q}: needs three different wrong answers`);if(x.k==='f')no(x.q.includes('___'),`${q}: has no gap to fill`)}
    if(x.k==='q'){picks++;if(x.w.every(o=>o.length<x.a.length))longest++}
    if(x.k==='b')tf[x.a?1:0]++;if(x.k==='m')no(x.m?.length>=3,`${q}: too few pairs`);if(x.k==='o')no(x.n?.length>=3,`${q}: too few steps`);if(x.k==='h')no(D[x.g],`${q}: no challenge called ${x.g}`);
    if('qbf'.includes(x.k))no(x.s||x.n,`${q}: has no explanation (n) or handbook quote (s)`)}}
no(longest/picks<.35,`The right answer is the longest one ${Math.round(longest/picks*100)}% of the time. Keep it under 35%, or people will spot it`);
const t=tf[1]/(tf[0]+tf[1]);no(t>.4&&t<.6,`${Math.round(t*100)}% of true or false answers are True. Aim for about half`);

/* the handbook is American, so a wrong answer has to be wrong everywhere: no kilometres where the right answer is in miles */
for(const l of L)for(const x of l.x)if(x.w)no(!/statute mile/.test(x.a)||x.w.every(o=>/statute mile/.test(o)),`"${l.t}", ${x.i}: keep every choice in statute miles`);

/* someone who always picks the longest answer, or True, shouldn't be able to deliver a cargo */
const guess=x=>{if(x.k==='b')return x.a;if(x.k==='q'||x.k==='f'){const o=[x.a,...x.w],m=Math.max(...o.map(s=>s.length));return pick(o.filter(s=>s.length===m))===x.a}return Math.random()<.2};
for(const c in byCh){const q=byCh[c].filter(x=>x.k!=='m');let won=0;for(let i=0;i<4000;i++){const s=[...q];let r=0,n=Math.min(12,s.length);for(let k=0;k<n;k++)r+=guess(s.splice(Math.random()*s.length|0,1)[0]);if(r/n>=.795)won++}no(won/4000<.02,`Chapter ${c}: a guesser passes the delivery ${(won/40).toFixed(1)}% of the time`)}

/* pictures and words */
for(const f in PK.pics)no(page(PK.pics[f][2]),`Picture ${f} needs its handbook page in packs.json`);
const defs=new Map();for(const g of G){no(/[.!?)][”"]?$/.test(g.d)&&!/\( ?\)|\b[A-Z] [,.)]|\(\w \)/.test(g.t+g.d),`Words, "${g.t}": the meaning is cut short or missing a letter`);if(g.q){no(!defs.has(g.d),`Words, "${g.t}" and "${defs.get(g.d)}": same meaning, so a question could have two right answers`);defs.set(g.d,g.t)}}

/* every "See ..." leads somewhere, titles are tidy, and no two words in a run could both be the answer.
   If two words really do mean nearly the same, give one of them "v": the other one's id, and they'll never be offered together */
const bare=s=>s.replace(/\s*\(.*?\)/g,'').replace(/[—–]/g,'-').trim().toLowerCase(),names=new Set(G.flatMap(g=>[bare(g.t),g.t.toLowerCase()])),gi=new Map(G.map(g=>[g.i,g]));
no(gi.size===G.length&&new Set(G.map(g=>g.t+g.c)).size===G.length,'Words: an id or a word is used twice');
const hide=g=>{const w=g.t.replace(/\(.*?\)/g,'').split(/[\s/-]+/).filter(x=>x.length>3).map(x=>x.replace(/\W/g,'')).filter(Boolean);return w.length?g.d.replace(new RegExp('\\b('+w.join('|')+')\\w*','gi'),' '):g.d};
const left=g=>new Set(hide(g).toLowerCase().match(/[a-z]{3,}|\d+/g)?.filter(w=>!/^(the|and|that|for|from|with|this|are|its|than|has|into|which|not|used)$/.test(w)));
for(const g of G){const w=`Words, "${g.t}"`,to=g.r&&g.d.match(/^See (?:also )?(.+?)\.?$/)?.[1];no(!/[:;,.]$/.test(g.t)&&even(g.t+g.d),`${w}: untidy title, or a bracket or quote mark without its partner`);
  if(to)no(names.has(bare(to))||names.has(to.toLowerCase())||names.has(to.toLowerCase()+'.'),`${w}: there's no word called "${to}"`);if(g.v)no(gi.get(g.v)?.c===g.c&&g.v!==g.i,`${w}: "v" should be the id of another word in the same chapter`);
  if(g.q)no(left(g).size>=3,`${w}: hardly any meaning is left once the word itself is hidden`)}
const quiz=G.filter(g=>g.q).map(g=>[g,left(g)]);for(const[a,x]of quiz)for(const[b,y]of quiz)if(a.i<b.i&&a.c===b.c&&a.v!==b.i&&b.v!==a.i){const n=[...x].filter(w=>y.has(w)).length,nums=s=>[...s].filter(w=>/\d/.test(w)).sort().join();no(n/(x.size+y.size-n)<.8||nums(x)!==nums(y),`Words, "${a.t}" and "${b.t}": so alike that a question could have two right answers`)}

/* stories */
for(const c in byCh){no(S[c]?.length===2,`Chapter ${c} needs two story scenes`);for(const s of S[c]||[])no([0,1,2].every(r=>s.o.filter(o=>o[1]===r).length===1)&&s.o.every(o=>o[0]&&o[2]),`Chapter ${c}: a scene needs one good, one so-so and one poor choice, each with an outcome`)}

/* hands-on challenges */
for(const k in D){const seen=new Set(),er=m=>seen.add(`Challenge "${k}": ${m}`);for(let i=0;i<2000;i++){const x=D[k].make();
  if(x.m==='opts'&&(new Set(x.o).size!==x.o.length||x.o.length<4||!x.o.includes(x.a)))er('repeated or missing choices');
  if(x.m==='tap'&&[].concat(x.a).some(a=>!x.svg.includes(`data-z="${a}"`)))er('the answer isn\'t in the picture');
  if(x.m==='num'&&(!Number.isInteger(x.a)||x.a<0))er('the answer should be a whole number, zero or more');
  if(x.m==='slide'&&(x.lo<x.min||x.hi>x.max||x.v>=x.lo&&x.v<=x.hi))er('the slider starts on the answer or can\'t reach it');
  if(/undefined|NaN/.test(JSON.stringify(x)+(D[k].draw?D[k].draw(x,x.m==='load'?[-1,0,1,2]:5):'')))er('something is missing')}bad.push(...seen)}

/* capital cities: [city, country, latitude, longitude, note]. The 193 countries in the UN, with Kosovo, Palestine, Taiwan and Vatican City. A few have more than one */
const CAPS=read('capitals.json');{const on=new Set(CAPS.map(c=>c[1]));no(new Set(CAPS.map(c=>c[0])).size===CAPS.length,'capitals.json names a city twice');no(on.size===197,`capitals.json has ${on.size} countries, not 197`);
  for(const[n,c,la,lo,note]of CAPS)no(n&&c&&Math.abs(la)<=90&&Math.abs(lo)<=180&&(la||lo)&&/\.$/.test(note||'')&&note.length<=85,`capitals.json: something's wrong with ${n}. Each one needs a note, 85 letters at most, that ends in a full stop`);
  for(const c of on)no(CAPS.filter(x=>x[1]===c).length===1||CAPS.filter(x=>x[1]===c).every(x=>x[4]),`${c} has more than one capital, so each needs a note saying why`)}

/* the airfields where small planes fill up. They're places on the same map, so no name can be both */
const FIELDS=read('fields.json');{const seen=new Set(CAPS.map(c=>c[0]));for(const f of FIELDS){const[n,c,la,lo]=f;no(f.length===5&&n&&c&&Math.abs(la)<=90&&Math.abs(lo)<=180&&(la||lo),`fields.json: something's wrong with ${n}. It's name, country, latitude, longitude, time zone`);no(!seen.has(n),`fields.json: there's already a place called ${n}`);seen.add(n)}}

/* clocks and daylight. Every place needs a time zone, and what the clocks say has to be near enough to what the sun says. Tonga, Samoa and Morocco are the furthest out */
{const P=[...CAPS.map(([n,c,la,lo,,z])=>({n,c,la,lo,z})),...FIELDS.map(([n,c,la,lo,z])=>({n,c,la,lo,z,f:1}))],get=n=>P.find(p=>p.n===n),Y=[Date.UTC(2026,0,10,1),Date.UTC(2026,2,20,9),Date.UTC(2026,5,21,17)];
  for(const p of P)for(const t of Y){const o=WN.off(p,t)/60-p.lo/15,d=Math.abs(((o+12)%24+24)%24-12);no(!WN.odd.has(p.z)&&d<2.8,`${p.n}: ${p.z||'no time zone'} can't be right for a place at ${p.lo} degrees`)}
  for(const[n,a,b]of[['Canberra',660,600],['Coober Pedy',630,570],['Darwin',570,570],['Birdsville',600,600],['Dili',540,540],['Wellington',780,720],['Kathmandu',345,345],['New Delhi',330,330],['London',0,60],['Washington DC',-300,-240],['Santiago',-180,-240]])no(WN.off(get(n),Y[0])===a&&WN.off(get(n),Y[2])===b,`${n}'s clocks are ${WN.off(get(n),Y[0])} and ${WN.off(get(n),Y[2])} minutes from Zulu, not ${a} and ${b}`);
  /* the worked example in the CASA guide, page 112: last light at Echuca on 20 November is 0940 UTC */
  {const e=WN.edges({la:-36.15,lo:144.767,z:'Australia/Melbourne'},Date.UTC(2021,10,20,2)),m=Math.abs(e.last-Date.UTC(2021,10,20,9,40))/6e4;no(m<=2,`last light at Echuca is ${m} minutes out from the CASA guide`)}
  no(WN.days(get('Suva'),{n:'Honolulu',la:21.3,lo:-157.9,z:'Pacific/Honolulu'},Date.UTC(2026,5,21,20),Date.UTC(2026,5,22,2))===-1,'crossing the date line should land you the day before');
  /* every hop a small plane could make to a capital: there's always a time that works, it starts on one that doesn't, and every sum has one right answer that's really right */
  let asked=0,quiet=0,lines=0;const C=P.filter(p=>!p.f),near=(a,b)=>Math.acos(Math.min(1,Math.sin(a.la*Math.PI/180)*Math.sin(b.la*Math.PI/180)+Math.cos(a.la*Math.PI/180)*Math.cos(b.la*Math.PI/180)*Math.cos((a.lo-b.lo)*Math.PI/180)))*10800/Math.PI;
  for(const t of Y)for(const a of P)for(const b of C){const d=near(a,b),fly=Math.round(d/130*60),w=`${a.n} to ${b.n}`;if(d>1500||fly<20)continue;const p=WN.plan(a,b,fly,t);if(!p){quiet++;continue}asked++;
    no(!p.ok(p.late)&&p.late>=p.lo&&p.late<=p.hi&&(p.late-p.lo)%15===0,`${w}: the clock starts at ${WN.say(p.late)}`);const e=WN.edges(b,p.land(p.late));no(e.first!=null&&e.last!=null,`${w}: it can't say when it's dark`);
    const k=p.good[asked%p.good.length],u=p.land(k),end=WN.clock(b,u);no(WN.light(b,u),`${w}: leaving at ${WN.say(k)} lands in the dark`);
    for(const[i,q]of[...WN.steps(a,b,p.at(k),fly),WN.solo(a,b,p.at(k),fly)].entries()){no(q.o.length===3&&new Set(q.o).size===3&&q.h.every((h,j)=>!h===(j===q.a)),`${w}, step ${i+1}: the answers are ${q.o}`);if(i>1)no(q.o[q.a]===end,`${w}, step ${i+1}: ${q.o[q.a]} is marked right, but it's ${end}`)}
    const h=WN.hops(a,b,p.at(k),u);if(h){lines++;no(WN.mins(b,p.at(k))===((WN.mins(a,p.at(k))+h*60)%1440+1440)%1440,`${w}: hopping the lines gives the wrong time`)}}
  no(asked>9000&&lines>1000,`only ${asked} hops ask when to leave, and ${lines} can be done with the lines`);console.log(`When to leave: ${asked} hops ask, ${quiet} just go, and ${lines} can hop the lines.`)}

/* ---------- the app's own files ---------- */
const text=f=>fs.readFileSync(at(f),'utf8'),html=text('index.html'),app=text('app.js'),scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]),filesOf=sw=>new Function(sw.match(/const FILES=[\s\S]*?\];/)[0]+'return FILES')().filter(f=>f!=='./'),FILES=filesOf(text('sw.js')),ST=require('./stamp.js');
for(const f of FILES)no(fs.existsSync(at(f)),`sw.js saves ${f}, but there's no such file, so no phone could install the app`);
for(const f of new Set([...scripts,...[...html.matchAll(/url\(([^)]+)\)|rel="manifest" href="([^"]+)"/g)].map(m=>m[1]||m[2]),...scripts.flatMap(s=>[...text(s).matchAll(/'([\w-]+\.json)'/g)].map(m=>m[1]))]))no(FILES.includes(f),`${f} isn't in FILES in sw.js, so it would be missing in flight mode`);
/* the number on the opening screen has to be the real one, and phones go by the fingerprints */
{const v=+/const VERSION=(\d+);/.exec(app)?.[1],n=ST.numOf(text('sw.js')),S=new Function(text('sw.js').match(/const SUMS=\{[\s\S]*?\};/)[0]+'return SUMS')(),off=FILES.filter(f=>fs.existsSync(at(f))&&S[f]!==ST.sum(fs.readFileSync(at(f))));no(v===n,`app.js says it's version ${v} but sw.js says ${n}. Run: node tools/stamp.js`);no(!off.length&&Object.keys(S).length===FILES.length,`${off.join(', ')||'A file in SUMS'} changed since sw.js was stamped, so phones couldn't update. Run: node tools/stamp.js`)}
no(!FILES.some(f=>f.startsWith('reference')||f.startsWith('tools')),'reference and tools don\'t belong in FILES in sw.js');no(scripts.at(-1)==='app.js','app.js should be the last script in index.html');no(!fs.readdirSync(at('reference')).some(f=>/casa.*\.pdf$/i.test(f)),'the CASA PDF can\'t go in this repository');
/* how much fuel. Every plane, bare and with all her parts, on every hop she can make to a capital: there's always an amount that works, full tanks never do, and each sum has one right answer that's really right */
{const LD=require(at('load.js')),FT=require(at('fleet.js')),SP=read('specs.json'),P=[...CAPS.map(([n,c,la,lo])=>({n,la,lo})),...FIELDS.map(([n,c,la,lo])=>({n,la,lo,f:1}))],C=P.filter(p=>!p.f),hash=t=>{let h=7;for(const x of t)h=(h*31+x.codePointAt(0))>>>0;return h},near=(a,b)=>Math.abs(a-b)<.01;
  /* the handbook, page 11-15: a tenth heavier is a fifth further. And air at 5,000 feet is 86% as thick as it is by the sea (page 11-3) */
  {const p={to:1000,max:1000};no(near(LD.roll(p,1000),1000)&&near(LD.roll(p,1100),1210),'a tenth heavier should take 21% more runway');no(Math.abs(LD.thick(1524)-.8617)<.002,`air at 5,000 feet is ${LD.thick(1524)} as thick, not 0.8617`)}
  for(const[n,[m,h]]of Object.entries(LD.RUNWAY))no(CAPS.some(c=>c[0]===n)&&m>1200&&m<5000&&h>=0&&h<4500,`load.js: the runway for ${n} can't be right, or it isn't a capital`);
  const mute=[],seen={};let asked=0,tight=0,n=0;
  for(const p of FT.ALL)for(const fit of[[],[...'eptch']]){const s=SP.find(x=>x.id===p.id),st=FT.stats(p.i,fit),q=LD.plane(p,st,s,fit);if(!q){if(!fit.length)mute.push(p.id);continue}no(Math.abs(q.full/q.burn-st.r/st.v)<st.r/st.v*.06,`${p.n}: ${q.burn} an hour doesn't fit her tanks and range`);
    for(const a of P)for(const b of C){if(a===b)continue;const d=FT.dist(a,b);if(d>st.r||n++%5)continue;const L=LD.plan(q,d,hash(a.n+b.n+p.id),a.f?null:LD.RUNWAY[a.n]);if(!L)continue;asked++;seen[p.id]=1;const w=`${p.n}, ${a.n} to ${b.n}`;
      no(LD.how(L,L.mid)==='ok'&&LD.how(L,L.low)==='ok'&&LD.how(L,L.high)==='ok'&&L.mid%L.step===0,`${w}: ${L.mid} should be in the middle of ${L.low} and ${L.high}`);no(LD.how(L,L.most)==='heavy'&&LD.how(L,L.low-1)!=='ok'&&LD.how(L,0)==='dry',`${w}: full tanks or empty ones get through`);
      no(LD.weight(L,L.high)<=L.max+.5&&L.cargo>0&&L.cargo<=L.lift&&LD.left(L,L.low)>=L.hold&&LD.left(L,Math.floor(L.way)-1)<1,`${w}: ${L.cargo} kg of cargo and ${L.low} to ${L.high} of fuel doesn't add up`);
      if(L.short){tight++;no(LD.needs(L,L.high)<=L.rw[0]+5&&LD.needs(L,L.most)>L.rw[0],`${w}: the runway's ${L.rw[0]} and she needs ${LD.needs(L,L.high)} to ${LD.needs(L,L.most)}`)}
      const[t,lo,hi]=LD.steps(L),so=LD.solo(L);for(const[i,x]of[t,lo,hi,so].entries())no(x.o.length===3&&new Set(x.o).size===3&&x.h.every((h,j)=>!h===(j===x.a))&&x.n.every((v,j)=>!j||v>x.n[j-1]),`${w}, sum ${i+1}: the answers are ${x.o}`);
      no(lo.n[lo.a]>=L.low&&lo.n[lo.a]<=L.high&&lo.n.every((v,j)=>j===lo.a||v<L.low||v>lo.n[lo.a]*1.02),`${w}: the least is ${L.low}, out of ${lo.o}`);if(!L.short)no(hi.n[hi.a]<=L.high&&hi.n.every((v,j)=>j===hi.a||v<hi.n[hi.a]*.97||v>L.high),`${w}: the most is ${L.high}, out of ${hi.o}`);
      no(so.n.every((v,j)=>(LD.how(L,v)==='ok')===(j===so.a)),`${w}: on your own, ${so.o.filter((_,j)=>LD.how(L,so.n[j])==='ok')} would all do`)}}
  no(mute.join()==='mustang,spitfire,hondajet,c130,t38,guppy',`these planes can't be asked about fuel: ${mute}. If a figure's gone from specs.json, put it back. If one's been found, take her off this list`);no(FT.ALL.every(p=>seen[p.id]||mute.includes(p.id)),'never asked about fuel: '+FT.ALL.filter(p=>!seen[p.id]&&!mute.includes(p.id)).map(p=>p.n));
  no(asked>1.4e5&&tight>3500,`only ${asked} hops ask about fuel, and ${tight} of them for a short runway`);console.log(`How heavy: ${asked} of the ${Math.ceil(n/5)} hops tried ask about fuel, ${tight} for a short runway.`)}

/* reminders: when sw.js speaks up, and what it says. Each line is a change to the note app.js leaves, the last day it said something, the time now, and the words that should come out */
{const SW=new Function('self','location',text('sw.js')+';return nudge')({addEventListener(){}},{}),N={on:1,from:'21:00',to:'07:00',seen:'2026-03-10',day:'2026-03-10',run:5,upto:'2026-03-10',rest:0,all:0,due:[]},hot='Your 5 day streak\'s waiting',cold='Time to fly';
for(const[what,n,said,t,want]of[['the day after flying',{},'','2026-03-11T18:00',hot],['a day already flown',{},'','2026-03-10T18:00'],['turned off',{on:0},'','2026-03-11T18:00'],['late at night',{},'','2026-03-11T21:00'],['early morning',{},'','2026-03-11T06:59'],['the end of quiet hours',{},'','2026-03-11T07:00',hot],
  ['quiet hours in the daytime',{from:'09:00',to:'17:00'},'','2026-03-11T12:00'],['no quiet hours',{from:'00:00',to:'00:00'},'','2026-03-11T00:00',hot],['already told today',{},'2026-03-11','2026-03-11T18:00'],['told yesterday',{},'2026-03-11','2026-03-12T18:00',cold],['a missed day with a rest day in hand',{rest:1},'','2026-03-12T18:00',hot],['more missed days than rest days',{rest:1},'','2026-03-13T18:00',cold],
  ['a short streak a rest day can\'t save',{run:2,rest:1},'','2026-03-12T18:00',cold],['no streak',{run:0},'','2026-03-11T18:00',cold],['four days away, told yesterday',{},'2026-03-13','2026-03-14T18:00'],['a week since the last one',{},'2026-03-13','2026-03-20T18:00',cold],['a month away',{},'','2026-04-10T18:00'],['a clock that was wrong',{},'2027-01-01','2026-03-11T18:00',hot],['over new year',{seen:'2026-12-31',day:'2026-12-31',upto:'2026-12-31'},'','2027-01-01T18:00',hot],['when daylight saving ends',{seen:'2026-04-04',day:'2026-04-04',upto:'2026-04-04'},'','2026-04-05T18:00',hot]])
  {const got=SW({...N,...n},said,new Date(t))?.title;no(got===want,`reminder, ${what}: it should say ${want?`"${want}"`:'nothing'}, not ${got?`"${got}"`:'nothing'}`)}
const T=new Date('2026-03-11T18:00'),b=d=>SW({...N,due:d},'',T).body;no(b([1,+T,+T+1])==='2 questions are ready to review.'&&b([1])==='1 question is ready to review.','the reminder counts the wrong questions as ready');no(SW(undefined,'',T)===undefined,'a phone that never turned reminders on would get one')}
for(const f of['index.html','app.webmanifest','sw.js',...scripts])no(!/(?:src|href)="?https?:|url\(["']?https?:|(?:fetch|import|importScripts)\(["'`]https?:|@import/.test(text(f)),`${f} loads something from another website`);

/* saved progress: every field in fresh() has to survive norm() and merge(), whichever phone it was on. A new field needs an example here */
{const eg={v:1,ep:0,days:{'2026-01-02':90},les:{d329257:{n:2,b:80}},srs:{'1f96141':[3,9e12,5]},tests:{3:90},fail:{3:{q:['1f96141'],t:5,ok:0}},own:{'hat:akubra':1},eq:{t:5,hat:'akubra'},dr:{asi:{n:1,b:2}},rd:{dep:{n:2,b:1,s:94,t:5}},rp:{t:5,a:[1,0,1,2,3],d:'2026-01-02'},rest:{'2026-01-03':1},earn:{'2026-01-04':1},calls:{3:2},gm:{3:1},sky:{t:5,c:'Wellington',to:'Suva',at:40,n:90},vis:{Wellington:2},mv:{when:3,heavy:2},job:{d:'2099-01-01',p:{leg:1},paid:{leg:1}},ex:[{t:5,n:20,s:75}],mc:9,hi:1,h:{n:3,t:9e12},set:{t:5,goal:400,snd:0,hearts:0,open:1}};
  no(app.includes("KEY='gale-ground-school-1'"),'KEY in app.js has changed, so everyone would lose their progress');
  const code=app.slice(app.indexOf('const fresh='),app.indexOf('let seen=')),{fresh,norm,merge}=new Function('G','now',code+';return{fresh,norm,merge}')({HEARTS:5},()=>1),holds=(got,want)=>want&&typeof want==='object'?Object.keys(want).every(k=>holds(got?.[k],want[k])):got===want;
  for(const k in fresh()){if(!(k in eg)){no(0,`Saved field "${k}" is new: add an example of it to eg in tools/check.js`);continue}for(const[how,o]of[['loading an old save',norm({[k]:eg[k]})],['merging in from another phone',merge(fresh(),{...fresh(),[k]:eg[k]})],['merging with another phone',merge({...fresh(),[k]:eg[k]},fresh())]])no(holds(o[k],eg[k]),`Saved field "${k}" is lost when ${how}: see norm() and merge() in app.js`)}
  try{merge({},{});norm(null)}catch{no(0,'An empty save breaks norm() or merge()')}}

/* the radio: every call can be got right, by tapping or out loud, every trap is caught, and everything that's said has a recording */
{const R=require(at('radio.js')),J=JSON.parse(text('radio.json')),bin=fs.readFileSync(at('radio.bin')),want=R.lines(),keys=new Set(want.map(l=>R.key(...l))),where=[];no(keys.size===want.length,'two radio lines have the same key in radio.js, so one would play for the other');
  for(const[w,t]of want){const c=J[R.key(w,t)];if(!c){no(0,`the radio has no recording of "${t}": run tools/voice.py`);continue}where.push(c);no(c[1]>1500&&bin[c[0]]===0xff&&(bin[c[0]+1]&0xe0)===0xe0,`the recording of "${t}" is broken: run tools/voice.py --all`)}
  where.sort((a,b)=>a[0]-b[0]);no(where.length<want.length||where.reduce((at,c)=>c[0]===at?at+c[1]:-1,0)===bin.length,'radio.json and radio.bin don\'t match, or hold old recordings: run tools/voice.py');no(Object.keys(J).every(k=>keys.has(k)),'radio.json has recordings nothing uses: run tools/voice.py');
  for(const f in R.F){const s=R.F[f].v;for(const k in s)no(s[k].length===3,`${f}: {${k}} needs three versions`);for(let n=0;n<R.F[f].c.length;n++)for(let i=0;i<3;i++){let y;try{y=R.call(f,n,i)}catch(e){no(0,`${f}, call ${n+1}: ${e.message}`);continue}
    const all=y.r?[...y.r,...y.x].map(p=>p.t):[y.a,...y.w],on=`${y.id}, "${y.t}"`,crit=l=>l.some(x=>x.c);no(new Set(all).size===all.length,`${on}: two of the choices say the same thing`);no(!/\{\w+\}|undefined/.test(JSON.stringify(y)),`${on}: a gap wasn't filled in`);no(R.spot(y.m)&&(!y.tr||R.spot(y.tr)),`${on}: ${y.m} or ${y.tr} isn't on the map`);no(y.n&&y.p>=98&&y.p<=422,`${on}: needs a reason and a page of the CASA guide`);if(!y.r)continue;
    const good=y.r.map(p=>p.t);no(!R.mark(y,good).length,`${on}: the right call is marked wrong`);for(const s of[y.a,R.spoken(y.a)])no(!R.hear(y,s).length,`${on}: "${s}" is marked wrong when it's said out loud: ${R.hear(y,s)[0]?.h}`);
    no(crit(R.mark(y,['Roger'])),`${on}: "Roger" gets through`);no(crit(R.hear(y,'Roger, Bravo Romeo Uniform')),`${on}: "Roger" gets through out loud`);
    const brief=a=>R.typed(a.replace(/Bravo Romeo Uniform/g,'BRU').replace(/runway /gi,'rwy ').replace(/\b(point|information|taxiway) ([A-Z])[a-z]+/g,'$1 $2').replace(/[,.](?!\d)/g,'').toLowerCase());no(!R.hear(y,brief(y.a)).length,`${on}: the right call is marked wrong when it's typed in shorthand: ${R.hear(y,brief(y.a))[0]?.h}`);no(crit(R.hear(y,brief('Roger BRU'))),`${on}: "Roger BRU" gets through`);
    y.r.forEach((p,k)=>{const less=good.filter(t=>t!==p.t);no(R.mark(y,less).some(x=>!!x.c===!!p.c),`${on}: nobody notices if the ${p.w} is left out`);if(p.c&&y.o!=='all')no(crit(R.hear(y,less.join(', '))),`${on}: nobody notices out loud if the ${p.w} is left out`)});
    for(const x of y.x){const k=y.r.findIndex(p=>p.w===x.w);no(x.w?k>=0:x.n,`${on}: the trap "${x.t}" needs a reason, or a piece it's the wrong one of`);const said=k<0?[...good,x.t]:good.with?.(k,x.t)??good.map((t,j)=>j===k?x.t:t);no(R.mark(y,said).length,`${on}: "${x.t}" gets through`);if(k>=0&&y.r[k].c)no(crit(R.hear(y,said.join(', '))),`${on}: "${x.t}" gets through out loud`)}}}
  for(const f of['strip','dep','arr','ff','del','ifr','sos'])no(R.F[f],`the radio flight "${f}" has gone, so people would lose their stars for it`)}

/* the planes, their parts and what a side trip costs */
const SP=read('specs.json'),FL=require(at('fleet.js')),RK=require(at('rockets.js'));{const A=FL.ALL,C=CAPS.map(([n,c,la,lo])=>({n,c,la,lo})),P=[...C,...FIELDS.map(([n,c,la,lo])=>({n,c,la,lo,f:1}))],HOME=P.find(p=>p.n==='Coober Pedy'),fig=[['v',60,2200],['r',300,10000],['l',200,160000],['c',13000,90000]];no(new Set([...A.map(p=>p.id),...FL.SPACE.map(p=>p[0])]).size===A.length+FL.SPACE.length,'fleet.js uses an id twice');
  for(const p of A){for(const[k,a,b]of fig)no(p[k]>=a&&p[k]<=b,`${p.n}: ${FL.STAT[k][0].toLowerCase()} can't be ${p[k]}`);no(!p.y||p.y>1930&&p.y<2030,`${p.n}: what year is ${p.y}?`);for(const k of['b','w','f'])no(/[.!?]$/.test(p[k])&&p[k].length<=150,`${p.n}: "${p[k]}" is too long or stops short`);
    const n={};for(const c of C){const s=FL.loot(c.n,p.i);n[s]=(n[s]||0)+1}for(const s of FL.SLOTS){no(n[s]>=20,`${p.n}: only ${n[s]||0} cities have part ${s}`);const a=FL.stats(p.i),b=FL.stats(p.i,[s]),q=FL.part(p.i,s);no(q.n&&/\.$/.test(q.d),`${p.n}: part ${s} has no name or reason`);for(const k in a)no(FL.UP[s][k]?b[k]>a[k]:b[k]===a[k],`${p.n}: ${q.n} does the wrong thing to ${FL.STAT[k][0]}`)}
    /* fit her out from Coober Pedy, always going to the closest city that helps, and never further than one tank at a time. A clean leg is about 80 gold. The two with the shortest legs take longest, all that way from anywhere */
    let at=HOME,sum=0;const fit=[];while(fit.length<5){const r=FL.stats(p.i,fit).r,m=FL.plan(r,at,P),w=C.filter(c=>c!==at&&m.has(c.n)&&!fit.includes(FL.loot(c.n,p.i))).map(c=>{const l=FL.path(m,c);return[c,l,FL.tour(p.i,fit,at,l)]}).sort((a,b)=>a[2]-b[2])[0];if(!w){no(0,`${p.n} can't reach the rest of her parts from ${at.n}`);break}
      for(const[k,b]of w[1].entries()){const a=k?w[1][k-1]:at,q=FL.quote(p.i,fit,a,b);no(q.d<=r,`${p.n} flew ${q.d} nautical miles from ${a.n} to ${b.n} on a ${r} mile tank`);no(q.need>0&&q.pay>0&&q.pay<q.need*1.5,`${p.n}: a hop to ${b.n} takes ${q.need} gold and pays ${q.pay}`)}sum+=w[2];fit.push(FL.loot(w[0].n,p.i));at=w[0]}no(sum>=200&&sum<=(p.r<405?1000:800),`${p.n} takes ${sum} gold to fit out, which is too ${sum<200?'quick':'slow'}`);
    /* wherever the last plane left you, this one can get to all five parts, or there's a ship to somewhere she can */
    {const r=p.r,m=FL.plan(r,C[0],P),ok=(m,a)=>FL.SLOTS.every(s=>C.some(c=>c.n!==a.n&&m.has(c.n)&&FL.loot(c.n,p.i)===s));for(const a of P){if(m.has(a.n)&&ok(m,a))continue;const b=FL.boat(p.i,[],a,P);no(b?ok(FL.plan(r,b,P),b):ok(FL.plan(r,a,P),a),`${p.n} is stuck at ${a.n}`)}}
    if(A[p.i+1])no(FL.worth(p.i,5)-FL.cost(p.i+1)===FL.PROFIT,`selling the ${p.n} doesn't pay for the next plane`)}
  {const n=r=>{const m=FL.plan(r,HOME,P);return C.filter(c=>m.has(c.n)).length};no(n(A[0].r)>=195,`a new ${A[0].n} can only get to ${n(A[0].r)} capitals`);no(n(FL.stats(0,['t']).r)===C.length,`long-range tanks don't get a ${A[0].n} to every capital`);const far=FIELDS.filter(f=>!FL.plan(FL.stats(0,['t']).r,HOME,P).has(f[0]));no(!far.length,`fields.json: nobody can get to ${far.map(f=>f[0])}`);
    for(const f of['Coober Pedy','Birdsville','Darwin','Denver','Miami','Kitty Hawk','Sydney'])no(P.some(p=>p.n===f),`the run stops at ${f}, but it isn't on the map for side trips`)}
  for(const[id]of FL.SPACE){const d=RK[id];no(d?.s.length>4,`rockets.js has no drawing of ${id}`);if(d)no(!d.s.some(([k,x])=>!'abgkmw'.includes(k)||/NaN|undefined|Infinity/.test(x)||[...x.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].some(m=>m[1]<-9||m[1]>150||m[2]<-7||m[2]>63)),`the drawing of ${id} is broken or runs off the edge`)}
  /* specs.json is the rest of the table and her history. What's in fleet.js isn't repeated there, so the two have to add up */
  no(SP.map(s=>s.id).join()===A.map(p=>p.id).join(),'specs.json and fleet.js don\'t have the same planes in the same order');
  for(const s of SP){const p=A.find(p=>p.id===s.id);if(!p)continue;const[e,m]=s.w,y=s.h.map(x=>x[0]).filter(x=>x>0),odd=(ok,w)=>no(ok,`specs.json, ${p.n}: ${w}`);odd(['of','s','e','p','n'].every(k=>s[k]&&!/\.$/.test(s[k])),'which one, seats, engine, power or how many is missing, or ends in a full stop');
    odd(s.z.length===4&&s.z.every((x,i)=>x>[5,6,1.5,10][i]&&x<[75,81,25,900][i]||i===3&&!x)&&s.z[2]<s.z[0]/2,`her size can't be ${s.z}`);odd(m>400&&m<6e5&&(!e||e>m*.3&&e+p.l<m*1.02),`${e} kg empty and ${p.l} kg of load don't fit in ${m} kg`);if(p.u&&e&&p.id!=='otter')odd(e+p.l>m*.98,`with nothing in her but her load she should weigh about ${m} kg, not ${e+p.l}`);
    odd(!s.vt||s.vt>=p.v,'her top speed is slower than her cruise');odd(!s.vs||s.vs>30&&s.vs<p.v*.6,`she can't stall at ${s.vs}`);odd(!s.cl||s.cl>500&&s.cl<4e4,`she can't climb at ${s.cl}`);odd((s.fu?.[0]*.7||s.fk||0)<m-(e||0),`${s.fu||s.fk} litres of fuel weighs more than she can lift`);for(const r of[s.to,s.ld])odd(!r||r[0]>100&&r[0]<4000&&'rof'.includes(r[1]),`that runway's wrong: ${r}`);
    odd(s.h.length>2&&s.h.length<7,'her history needs 3 to 6 lines');odd(y.every((x,i)=>x>1930&&x<2030&&(!i||x>=y[i-1])),'her history is out of order');for(const[a,t]of s.h)odd(/[.!?]$/.test(t)&&t.length<=240&&String(a).length<6,`"${t}" is too long or stops short`)}
  no(Object.keys(RK).length===FL.SPACE.length,'rockets.js draws something fleet.js doesn\'t have');
  /* sides.bin has every plane side on, and planes/ has a file for each one with her model and her parts. planes-src makes both. The fingerprint is how a phone knows it got the right file */
  const box=f=>{const b=fs.readFileSync(at(f)),n=b.readUInt32LE(0);return{b,at:([o,l])=>b.subarray(4+n+o,4+n+o+l),...JSON.parse(b.toString('utf8',4,4+n))}},webp=b=>b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP'&&b.readUInt32LE(4)+8<=b.length+1,SD=box('sides.bin'),zlib=require('zlib');
  no(Object.keys(SD.p).sort().join()===A.map(p=>p.id).sort().join(),'sides.bin and fleet.js don\'t have the same planes: see planes-src/README.md');no(fs.readdirSync(at('planes')).sort().join()===A.map(p=>p.id+'.bin').sort().join(),'planes/ and fleet.js don\'t have the same planes');no(!FILES.some(f=>f.startsWith('planes')),'the files in planes don\'t belong in FILES in sw.js, or every phone would download all of them');
  for(const p of A){const q=SD.p[p.id];if(!q||!fs.existsSync(at(`planes/${p.id}.bin`)))continue;const m=box(`planes/${p.id}.bin`),w=`${p.n} (planes/${p.id}.bin)`;no(ST.sum(m.b)===q.pack[0]&&m.b.length===q.pack[1],`${w} isn't the file sides.bin expects, so no phone would use it. Run planes-src/pack.py again`);no(m.id===p.id&&m.b.length<7e5,`${w} is the wrong plane, or too big`);
    no(webp(SD.at(q.n))&&webp(SD.at(q.m))&&q.own.every(c=>/^#[0-9a-f]{6}$/.test(c)),`${p.n}: her side view or her own colours are broken`);no('js'.includes(p.k)?!q.props.length:q.props.length&&q.bl[0]>1&&q.props.every(([x,y,r])=>r>15&&r<140&&x>0&&x<q.w+20&&y<0),`${p.n}: the propeller in her side view is missing or in the wrong place`);
    {const pr=SP.find(s=>s.id===p.id)?.pr;no(!pr||+pr[0]===q.bl[0],`${p.n}: specs.json says ${pr}, but she's drawn with ${q.bl[0]}`)}const raw=zlib.gunzipSync(m.at(m.geo)),z=m.big?4:2;let top=0;for(let i=0;i<m.ni;i++)top=Math.max(top,raw.readUIntLE(m.nv*10+i*z,z));no(raw.length===m.nv*13+m.ni*z&&m.mesh.every(([,,,f,c])=>f+c<=m.ni)&&top<m.nv,`${w} has a broken shape`);no(m.skins.every(s=>!s||s.every(b=>webp(m.at(b))))&&m.mesh.every(([,,k])=>!k.startsWith('skin')||m.skins[k.slice(4)]),`${w} is missing some of her paint`);
    for(const s of FL.SLOTS)no(m.side[s]||s==='p'&&q.bl[1]&&(q.bl[1]!==q.bl[0]||q.grow>1),`${p.n}: her ${FL.part(p.i,s).n.toLowerCase()} doesn't show on her side view`);for(const s of FL.SLOTS)no(m.mesh.some(x=>x[0]===s)||s==='p'&&p.k==='s',`${p.n}: there's no 3D ${FL.part(p.i,s).n.toLowerCase()}`)}}

/* the fonts only hold some letters. Anything else shows in the phone's own font, or as a box */
{const zlib=require('zlib'),has=f=>{const b=fs.readFileSync(at(f)),n=b.readUInt16BE(12);for(let i=0;i<n;i++){const e=44+i*20;if(b.toString('latin1',e,e+4)!=='cmap')continue;const o=b.readUInt32BE(e+4),z=b.readUInt32BE(e+8),len=b.readUInt32BE(e+12),raw=b.subarray(o,o+z),c=z<len?zlib.inflateSync(raw):raw,S=new Set();
    for(let j=0;j<c.readUInt16BE(2);j++){const s=c.readUInt32BE(8+j*8);if(c.readUInt16BE(s)===4){const x=c.readUInt16BE(s+6);for(let k=0;k<x;k+=2){const hi=c.readUInt16BE(s+14+k),lo=c.readUInt16BE(s+16+x+k);for(let q=lo;q<=hi&&q<65535;q++)S.add(q)}}}return S}};
  const fonts=['barlow-500.woff','barlow-700.woff','barlow-condensed-700.woff'].map(has),where={'lessons.json':L,'glossary.json':G,'stories.json':S,'capitals.json':CAPS,'fields.json':FIELDS,'specs.json':SP};
  const strings=o=>typeof o==='string'?o:o&&typeof o==='object'?Object.values(o).map(strings).join(' '):'';for(const f of scripts)where[f]=text(f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\\u([0-9a-f]{4})/gi,'');
  for(const f in where){const odd=[...new Set(strings(where[f]))].filter(c=>c>' '&&!fonts.every(s=>s.has(c.codePointAt(0))));no(!odd.length,`${f}: the fonts don't have ${odd.slice(0,8).join(' ')}. Draw it as an icon in art.js or use words`)}}

/* what's changed since the live version. Set BASE to compare with something other than main */
{const git=(...a)=>require('child_process').execFileSync('git',a,{cwd:at('.'),maxBuffer:1e8,stdio:['ignore','pipe','ignore']}),base=process.env.BASE||'origin/main';let was=null;try{git('rev-parse','--verify',base+'^{commit}');was=f=>{try{return git('show',`${base}:${f}`)}catch{return null}}}catch{console.log(`(Couldn't compare with ${base}, so the version number and question ids weren't checked.)`)}
  if(was){const num=s=>+/brumby-core-(\d+)/.exec(s)?.[1],a=num(was('sw.js')),b=num(text('sw.js')),moved=FILES.filter(f=>{const o=was(f);return!o||!o.equals(fs.readFileSync(at(f)))});
    no(b>=a,`CORE in sw.js went down from ${a} to ${b}`);if(b===a)no(!moved.length&&was('sw.js').equals(fs.readFileSync(at('sw.js'))),`${moved.join(', ')||'sw.js'} changed, so it needs a new version number, or phones will never get it. Run: node tools/stamp.js`);
    const old=JSON.parse(was('lessons.json')),nowL=new Set(L.map(l=>l.id)),key=x=>x.k+(x.q||x.t||JSON.stringify(x.m)),byQ=new Map(L.flatMap(l=>l.x.map(x=>[key(x),x.i])));
    for(const l of old){no(nowL.has(l.id)||!L.some(x=>x.t===l.t),`"${l.t}": its lesson id changed from ${l.id}, so people would lose it`);for(const x of l.x)if(x.k!=='t'&&!ids.has(x.i)&&byQ.has(key(x)))no(0,`"${l.t}": question id ${x.i} changed to ${byQ.get(key(x))}, so people would lose their reviews of it`)}
    /* stamps are saved under a city's name, where she's parked under a place's, and parts under a plane's id */
    const P0=new Set([...CAPS,...FIELDS].map(c=>c[0]));
    for(const[n,c]of JSON.parse(was('capitals.json')||'[]'))no(CAPS.some(x=>x[0]===n)||!CAPS.some(x=>x[1]===c),`${n} has gone from capitals.json, so people would lose their stamp for it`);
    for(const[n]of JSON.parse(was('fields.json')||'[]'))no(P0.has(n),`${n} has gone from fields.json, so anyone parked there would find their plane somewhere else`);
    const f=was('fleet.js');if(f){const m={};new Function('module',f)(m);for(const p of m.exports.ALL)no(FL.IDX.has(p.id),`the plane id "${p.id}" has gone from fleet.js, so people would lose that plane and its parts`)}}}

console.log(`${L.length} lessons, ${ex} exercises, ${G.length??Object.keys(G).length} glossary terms, ${Object.keys(D).length} challenges, ${Object.values(S).flat().length} story scenes`);
if(bad.length){console.log(`\n${bad.length} to fix:\n- ${bad.join('\n- ')}`);process.exitCode=1}else console.log('All good.');
