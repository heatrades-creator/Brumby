/* Side trips. Pick a capital, and all the gold you earn from then on flies you there. Find it on the globe to land, and you get a stamp and a part for the plane. Five parts and she's done, so sell up and fly the next one.
   fleet.js has the planes and the sums. In the save, sky is the trip you're on, vis is the stamps, and own has the planes (air:id) and their parts (fit:id.slot).
   Gold is only counted here, never spent, and nothing here touches a question. */
const TRIPS=g=>{
const{$,esc,ic,plural,sheet,shut,snd,now}=g,F=FLEET,ALL=F.ALL,ICON={e:'bolt',p:'prop',t:'drum',c:'climb',h:'crate'},LEG=80,FIND=10,SPARE=20,GO=3,num=n=>n.toLocaleString('en-AU');
let CAPS=[],AT=new Map(),want='',miss=[];
const use=c=>{CAPS=c.map(([n,c,la,lo,note])=>({n,c,la,lo,note}));AT=new Map(CAPS.map(c=>[c.n,c]))};
/* the furthest plane you've bought is the one you fly */
const mine=()=>ALL.reduce((a,p,i)=>g.S.own['air:'+p.id]?i:a,0),fit=(i=mine())=>F.SLOTS.filter(s=>g.S.own[`fit:${ALL[i].id}.${s}`]),full=()=>fit().length===F.SLOTS.length,next=()=>ALL[mine()+1];
const base=()=>AT.get(g.S.sky.c)||CAPS[0],place=c=>c.n===c.c?c.n:`${c.n}, ${c.c}`;
/* the trip you're on. A capital that isn't on the map any more just ends it */
function going(){const s=g.S.sky,to=s.to&&AT.get(s.to);if(!to)return null;const got=Math.max(0,Math.min(s.n,g.total()-s.at));return{to,from:base(),need:s.n,got,left:s.n-got,there:got>=s.n,s:F.loot(to.n,mine())}}
const side=()=>{const t=going();return t&&{a:[t.from.lo,t.from.la],b:[t.to.lo,t.to.la],f:t.got/t.need,na:t.from.n,nb:t.to.n}};
const news=()=>{const t=going();return!t?'':t.there?`You're over ${t.to.n}. Find it on the globe to land`:`Side trip: ${t.left} gold to go to ${t.to.n}`};

/* ---------- bits of screen ---------- */
const ship=(i=mine())=>MODELS.side(ALL[i].id,g.eq().paint,fit(i).join('')),big=(i=mine(),add='')=>MODELS.place(ALL[i].id,g.eq().paint,fit(i).join(''),esc(ALL[i].n),add);
/* gets her model ready for flight mode. The next one's fetched early too, in case there's no signal when you trade up */
const stock=()=>{for(const i of fit().length>3&&next()?[mine(),mine()+1]:[mine()])MODELS.get(ALL[i].id).catch(e=>navigator.onLine&&g.note(e))};
const rise=(i,s)=>{const f=fit(i).filter(x=>x!==s),a=F.stats(i,f),b=F.stats(i,[...f,s]);return Object.keys(F.UP[s]).map(k=>`${F.STAT[k][0]} ${num(a[k])} to ${num(b[k])} ${F.STAT[k][1]}`).join('. ')};
const prize=(s,i=mine())=>{const p=F.part(i,s),had=fit(i).includes(s);return `<div class="pz ${had?'had':''}"><i>${ic(ICON[s])}</i><span><b>${p.n}</b>${had?`You've got one, so it sells for ${SPARE} gold`:rise(i,s)}</span></div>`};
const pips=(i=mine())=>{const f=fit(i);return `<div class="pips" role="img" aria-label="${f.length} of 5 parts fitted">${F.SLOTS.map(s=>`<i class="${f.includes(s)?'on':''}">${ic(ICON[s])}</i>`).join('')}</div>`};
const bars=(i,f=fit(i))=>{const p=ALL[i],o=F.stats(i,f);return `<div class="sts">${Object.entries(F.STAT).map(([k,[n,u]])=>{const a=F.bar(k,p[k])*100,b=F.bar(k,o[k])*100;return `<div><span>${n}</span><div><i style="width:${a.toFixed(1)}%"></i>${o[k]>p[k]?`<i class="up" style="width:${Math.max(3,b-a).toFixed(1)}%"></i>`:''}</div><b>${num(o[k])} ${u}${o[k]>p[k]?`<em>+${num(o[k]-p[k])}</em>`:''}</b></div>`}).join('')}</div>`};
const about=p=>`<div class="pc"><p>${ic('plus')}<span>${esc(p.b)}</span></p><p>${ic('minus')}<span>${esc(p.w)}</span></p><p>${ic('star')}<span>${esc(p.f)}</span></p></div>`;
const legs=n=>n<LEG*.6?'under a leg':n<LEG*1.5?'about a leg':`about ${Math.round(n/LEG)} legs`;
/* a passport stamp. Its shape, colour and lean come from the city's name, so it's always the same one. Gold means you found it first go */
const tag=c=>{let h=7;for(const x of c.n)h=(h*31+x.codePointAt(0))>>>0;return h};
function stamp(c,gold){const h=tag(c),k=gold?'#ffc25a':['#ff9a7a','#8ff5e6','#a9cf9c','#f0a3b8','#9fc4f5'][h%5],q=(t,w,m)=>Math.min(m,w/(t.length*.5)).toFixed(1),rim=['<rect x="5" y="7" width="110" height="66" rx="8"/><rect x="9" y="11" width="102" height="58" rx="5" stroke-width="1"/>','<ellipse cx="60" cy="40" rx="56" ry="35"/><ellipse cx="60" cy="40" rx="52" ry="31" stroke-width="1"/>','<path d="M22 6h76l18 34-18 34H22L4 40z"/><path d="M25 10h70l16 30-16 30H25L9 40z" stroke-width="1"/>','<path d="M5 7h110v14a6 6 0 0 0 0 12v14a6 6 0 0 0 0 12v14H5V59a6 6 0 0 0 0-12V33a6 6 0 0 0 0-12z"/>'][(h>>>4)%4],up=c.n.toUpperCase();
  return `<svg class="stp" viewBox="0 0 120 80" role="img" aria-label="${esc(place(c))}${gold?', found first go':''}"><g transform="rotate(${(h>>>7)%11-5} 60 40)" fill="none" stroke="${k}" stroke-width="2.500">${rim}<g fill="${k}" stroke="none" text-anchor="middle" style="font-family:var(--h);font-weight:700"><path transform="translate(${gold?41:52} 13) scale(.66)" d="${ART.icons.plane}"/>${gold?`<path transform="translate(63 13) scale(.66)" d="${ART.icons.star}"/>`:''}<text x="60" y="48" font-size="${q(up,88,19)}">${esc(up)}</text><text x="60" y="62" font-size="${q(c.c,72,11)}">${esc(c.c)}</text></g></g></svg>`}

/* ---------- on Learn ---------- */
function card(){const t=going(),i=mine(),p=ALL[i],n=fit().length,top=(a,b)=>`<div class="mt">${ship()}<div><small>${a}</small><h2>${b}</h2></div></div>`;
  if(t)return `<div class="box trip">${top('Side trip',`${esc(t.from.n)} to ${esc(t.to.n)}`)}${t.there?`<p>You're overhead. Find it on the globe to land and pick up your loot.</p>`:`<div class="bar"><i style="width:${t.got/t.need*100}%"></i></div><p>${t.got} of ${t.need} gold. Anything you earn flies you closer.</p>`}${prize(t.s)}${t.there?`<button class="btn" data-a="sland">${ic('plane')}Land at ${esc(t.to.n)}</button>`:`<button class="lnk" data-a="sky">See it on the globe</button>`}</div>`;
  if(full()&&next())return `<div class="box trip">${top(`${esc(p.n)}, all five parts`,'She\'s as good as she gets')}<p>Time to sell up and buy the next one: ${/^[AEIOU]/.test(next().n)?'an':'a'} ${esc(next().n)}.</p><button class="btn" data-a="ssell">${ic('gold')}See what she's worth</button><button class="lnk" data-a="sky">Keep flying her for now</button></div>`;
  return `<div class="box trip">${top(`Your ${esc(p.n)}, ${n} of 5 parts`,Object.keys(g.S.vis).length?`Parked in ${esc(base().n)}`:'Side trips')}<p>${Object.keys(g.S.vis).length?'Pick a capital, and your next lessons fly you there.':'Pick a capital, and your lessons fly you there. Each one has a part for your plane, and you can see which before you go.'}</p><button class="btn alt" data-a="sky">${ic('map')}Pick a side trip</button></div>`}

/* ---------- the big globe ---------- */
/* what the card under the globe says about a city, or about the trip if there isn't one */
function where(c){const e=$('#ac'),t=going();if(!e)return;c=c&&AT.get(c.n);
  if(!c)return void(e.innerHTML=t?`<h2>${esc(t.from.n)} to ${esc(t.to.n)}</h2><p>${t.there?'You\'re overhead.':`${t.left} gold to go. Lessons, reviews and the radio all count.`}</p>${prize(t.s)}${t.there?`<button class="btn" data-a="sland">Land at ${esc(t.to.n)}</button>`:''}`:`<p>Tap a city to see what's waiting there. To hunt for a part, tap it at the top and every city with one lights up.</p>`);
  const i=mine(),a=base(),here=a.n===c.n,on=t?.to.n===c.n,q=F.quote(i,fit(),a,c),s=F.loot(c.n,i),been=g.S.vis[c.n];
  e.innerHTML=`<h2>${esc(c.n)}</h2><p><b>${esc(c.c)}</b>${been?`<em>${ic('stamp')}${been>1?'Found first go':'Stamped'}</em>`:''}</p>${c.note?`<p>${esc(c.note)}</p>`:''}${here&&!t?'<p>This is where you\'re parked.</p>':here?'<p>This is where you set out from.</p>':
  `${prize(s)}<p>${num(q.d)} nautical miles${q.stops?`, ${plural(q.stops,'fuel stop')}`:', no fuel stops'}. The load pays ${q.pay} gold.</p>${on?`<p><b>${t.there?'You\'re overhead.':`You're on your way. ${t.left} gold to go.`}</b></p>${t.there?'<button class="btn" data-a="sland">Land</button>':''}`:`<button class="btn" data-a="sgo" data-n="${esc(c.n)}">${ic('plane')}${t?'Go here instead':'Fly there'}: ${q.need} gold</button><p class="fine">That's ${legs(q.need)} of lessons. You keep the gold.</p>`}`}`}
const chips=()=>{const i=mine(),f=fit();return F.SLOTS.map(s=>`<button data-a="swant" data-s="${s}" aria-pressed="${want===s}">${ic(f.includes(s)?'tick':ICON[s])}${F.part(i,s).short}</button>`).join('')};
/* every city that has the part you're after, in gold */
function light(){const i=mine(),a=base().n;Globe.mark(want?Object.fromEntries(CAPS.filter(c=>c.n!==a&&F.loot(c.n,i)===want).map(c=>[c.n,'#ffc25a'])):null)}
const lost=e=>{g.note(e);if($('#ac'))$('#ac').innerHTML='<p>The map didn\'t load. Check your connection, then open it again.</p>'};
const zooms={zoomed(out,more){$('[data-a=zout]').disabled=!out;$('[data-a=zin]').disabled=!more}};
function frame(name,label,extra,row){const e=$('#page');e.setAttribute('aria-label',name);e.classList.add('on');e.innerHTML=`<div class="pt"><button data-a="pclose" aria-label="Close globe">${ic('x')}</button><b>${name}</b>${extra}</div><div class="at"><canvas id="atlas" aria-label="${label}"></canvas>${row}<div class="az"><button data-a="zin" aria-label="Zoom in">${ic('plus')}</button><button data-a="zout" aria-label="Zoom out">${ic('minus')}</button></div><div id="ac" role="status"></div></div>`;e.querySelector('button').focus({preventScroll:true})}
/* the globe on its own, with every capital. It opens where the handbook pages do, so Back and Escape close it the same way */
function atlas(c,at){frame('Capital cities','Globe with every capital city. The arrow keys spin it, and plus and minus zoom. Search has the same cities in a list.',`<button data-a="sfind" aria-label="Search for a city">${ic('zoom')}</button>`,`<div class="fx" role="group" aria-label="Light up the cities with this part">${chips()}</div>`);
  where(c);const m=Globe.mount($('#atlas'),g.trip(),{big:1,tap:where,city:c,at,...zooms});light();m.then(()=>$('#atlas')&&light()).catch(lost)}

/* ---------- search ---------- */
const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function list(q=$('#fq')?.value||''){const i=mine(),f=fit(),a=base(),k=flat(q.trim()),l=CAPS.filter(c=>c.n!==a.n&&(!k||flat(c.n+' '+c.c).includes(k))).map(c=>({c,s:F.loot(c.n,i),q:F.quote(i,f,a,c)})).filter(x=>!want||x.s===want).sort((x,y)=>x.q.need-y.q.need),N=30;
  $('#fl').innerHTML=l.slice(0,N).map(({c,s,q})=>`<button class="row ${f.includes(s)?'had':''}" data-a="ssee" data-n="${esc(c.n)}"><i>${ic(ICON[s])}</i><div><b>${esc(c.n)}</b><small>${esc(c.c)}. ${F.part(i,s).n}</small></div><span>${ic(f.includes(s)?'tick':'gold')}${q.need}</span></button>`).join('')+(l.length>N?`<p class="fine">${l.length-N} more, further away. Type a name to find one.</p>`:l.length?'':`<p>${want&&k&&CAPS.some(c=>flat(c.n+' '+c.c).includes(k))?`No ${F.part(i,want).n.toLowerCase()} there. Tap ${F.part(i,want).short} again to see what they do have.`:'Nothing matches. Try a shorter word.'}</p>`)}
function find(){sheet(`<h2>Where to?</h2><input type="search" id="fq" placeholder="City or country" aria-label="Search for a city or country" autocomplete="off"><div class="fx" role="group" aria-label="Only show this part">${chips()}</div><p class="fine">Closest first. The number is how much gold you earn on the way.</p><div id="fl"></div><button class="btn alt" data-a="shut">Close</button>`);list('')}

/* ---------- landing ---------- */
/* a globe with no names on it. It opens over the city you left, so it doesn't give the answer away */
function land(){const t=going();if(!t?.there)return;miss=[];frame(`Find ${esc(t.to.n)}`,'Globe with a dot for every capital and no names. Show me, below, lands without finding it.','','');
  ask();Globe.mount($('#atlas'),g.trip(),{big:1,hide:1,tap:guess,at:[t.from.lo,t.from.la],z:1.15,...zooms}).catch(lost)}
const ask=(say='Which dot is it? Spin the globe, zoom in and tap one.')=>{const t=going();$('#ac').innerHTML=`<h2>${esc(place(t.to))}</h2><p>${say}</p><button class="lnk" data-a="sshow">Show me</button>`};
function found(say,first){const t=going();Globe.mark({...Object.fromEntries(miss.map(n=>[n,'#ff9a7a'])),[t.to.n]:'#7be0a8'});Globe.pick(t.to.n,3);$('#ac').innerHTML=`<h2>${say}</h2><p>${esc(place(t.to))}.${first?` ${FIND} extra gold for finding it first go.`:' You\'ll know it next time.'}</p><button class="btn" data-a="stouch" data-f="${first?1:0}">${ic('plane')}Bring her down</button>`;$('#ac .btn').focus({preventScroll:true})}
function guess(c){const t=going();if(!t||$('#ac .btn'))return;if(!c)return ask('No dot there. Zoom in and tap one.');const d=F.dist(c,t.to);
  if(d<=30){snd('ok');return found(miss.length?'Got it':'Spot on',!miss.length)} /* Rome and Vatican City are the same dot, near enough */
  if(miss.includes(c.n))return;miss.push(c.n);snd('no');if(miss.length>=GO)return found('Here it is',0);
  Globe.mark(Object.fromEntries(miss.map(n=>[n,'#ff9a7a'])));ask(`That's ${esc(place(c))}. Go ${num(d)} nautical miles ${F.way(c,t.to)}. ${plural(GO-miss.length,'more go').replace('gos','goes')}.`)}
function arrive(first){const t=going();if(!t?.there)return;const i=mine(),had=fit().includes(t.s),q=F.quote(i,fit(),t.from,t.to),p=F.part(i,t.s),up=rise(i,t.s),pay=q.pay+(first?FIND:0)+(had?SPARE:0),end=g.S.sky.at+t.need+pay;
  const r=g.pay(pay,{},()=>{g.S.own[`fit:${ALL[i].id}.${t.s}`]=1;g.S.vis[t.to.n]=Math.max(g.S.vis[t.to.n]||0,first?2:1);g.S.sky={t:now(),c:t.to.n,e:end}});
  g.leave();g.draw();stock();const done=full();sheet(`<div class="won">${stamp(t.to,first)}<h2>Landed in ${esc(t.to.n)}</h2>${had?'':big(i,t.s)}<div class="pz"><i>${ic(ICON[t.s])}</i><span><b>${p.n}${had?'':' fitted'}</b>${had?`You had one already, so you sold it for ${SPARE} gold`:up}</span></div>${had?'':`<p>${p.d}</p>`}${pips()}<p><b>+${pay} gold</b> for the load${first?', and for finding it first go':''}.</p>${r.up?`<p class="pro"><b>Promoted to ${r.up}</b></p>`:''}${r.notes.length?`<ul class="notes">${r.notes.map(n=>`<li>${ic('tick')}${esc(n)}</li>`).join('')}</ul>`:''}</div>${done&&next()?`<p>That's all five parts. She's as good as she gets.</p><button class="btn" data-a="ssell">${ic('gold')}See what she's worth</button>`:`<button class="btn" data-a="snext">${ic('map')}Pick the next one</button>`}<button class="btn alt" data-a="shut">Done for now</button>`);
  snd('win');g.party()}

/* ---------- selling up ---------- */
function sell(){const i=mine(),n=next(),p=ALL[i];if(!n||!full())return;const w=F.worth(i,5),c=F.cost(i+1);
  sheet(`<div class="won">${ship()}<h2>Sell the ${esc(p.n)}?</h2></div><div class="sum"><p><span>With all five parts, she sells for</span><b>${num(w)}</b></p><p><span>${esc(n.n)}, no extras</span><b>-${num(c)}</b></p><p><span>Left in your pocket</span><b>${num(w-c)}</b></p></div><button class="btn" data-a="sbuy">Shake on it</button><button class="btn alt" data-a="shut">Not yet</button>`)}
function buy(){const n=next();if(!n||!full())return;const was=ALL[mine()],r=g.pay(0,{},()=>{g.S.own['air:'+n.id]=1}),i=mine(),notes=r.notes.filter(m=>m!==news());g.draw();stock();want='';
  sheet(`<div class="won">${n.ch!==was.ch?`<small>New chapter: ${esc(n.ch)}</small>`:''}<h2>${esc(n.n)}</h2>${big()}<small>Plane ${i+1} of ${ALL.length}${n.y?`. ${n.y}`:''}</small></div>${bars(i)}${about(n)}${notes.length?`<ul class="notes">${notes.map(m=>`<li>${ic('tick')}${esc(m)}</li>`).join('')}</ul>`:''}<button class="btn" data-a="snext">${ic('map')}Take her somewhere</button><button class="btn alt" data-a="shut">Have a look around her first</button>`);snd('win');g.party()}

/* ---------- in the hangar ---------- */
const TABS=[['plane','Your plane'],['road','The long road'],['pass','Passport']];
const loadNote=p=>p.u?'Load is everything aboard: people, bags and fuel.':'Load is what she can carry on top of her fuel.',shapeNote=p=>F.SHAPE[p.id]?`<p>${F.SHAPE[p.id]}</p>`:'';
function vPlane(){const i=mine(),p=ALL[i],f=fit();return `<div class="box"><div class="mh"><h2>${esc(p.n)}</h2>${p.y?`<small>${p.y}</small>`:''}</div>${bars(i)}<p>${f.length?'Green is what your parts add.':'These are the real figures.'} ${loadNote(p)}</p>${about(p)}${shapeNote(p)}</div>
<div class="box"><h2>${f.length===5?'All five parts fitted':`${f.length} of 5 parts fitted`}</h2><p>Tap a part to see it on her.</p>${F.SLOTS.map(s=>{const q=F.part(i,s),on=f.includes(s);return `<div class="pz ${on?'got':''}"><button class="pk" data-a="speek" data-s="${s}" aria-label="See it on her: ${q.n}"><i>${ic(ICON[s])}</i><span><b>${q.n}</b>${on?q.d:rise(i,s)}</span></button>${on?ic('tick'):`<button data-a="shunt" data-s="${s}" aria-label="Find a city with: ${q.n}">Find one</button>`}</div>`}).join('')}${f.length===5?next()?`<button class="btn" data-a="ssell">${ic('gold')}See what she's worth</button>`:'<p>That\'s the last aeroplane on the road. The rockets aren\'t ready to fly yet.</p>':''}</div><p class="fine">The figures for each plane are real, from makers, air forces and flying magazines. Real planes get upgrades like these too, but how much each part adds is made up for the game. So is flying a 152 across an ocean.</p>`}
function vRoad(){const i=mine();return `<p class="fine">You've flown ${i+1} of ${ALL.length}. Tap one to read about her.</p>${F.L.map(([ch],k)=>`<h2 class="sec">${k+1}. ${ch}</h2><div class="road">${ALL.filter(p=>p.g===k).map(p=>`<button data-a="splane" data-i="${p.i}" class="${p.i<i?'was':p.i===i?'on':'to'}">${ship(p.i)}<b>${esc(p.n)}</b><small>${p.i<i?'Flown':p.i===i?'Yours':ic('lock')}</small></button>`).join('')}</div>`).join('')}<h2 class="sec">${F.L.length+1}. Space</h2><p class="fine">The end of the road. These aren't ready to fly yet.</p><div class="road">${F.SPACE.map((p,k)=>`<button data-a="srocket" data-i="${k}" class="to">${HANGAR.rocket(p[0])}<b>${p[1]}</b><small>Coming later</small></button>`).join('')}</div>`}
function vPass(){const l=CAPS.filter(c=>g.S.vis[c.n]),n=new Set(l.map(c=>c.c)).size;return `<div class="box"><h2>${l.length} of ${CAPS.length} capitals</h2>${l.length?`<p>${plural(n,'country').replace('countrys','countries')} so far. A gold stamp means you found it first go. Land there again to turn a stamp gold.</p><div class="pass">${l.map(c=>stamp(c,g.S.vis[c.n]>1)).join('')}</div>`:'<p>Not a stamp in it yet. Land at a capital and you\'ll get your first.</p><button class="btn alt" data-a="sky">Pick a side trip</button>'}</div>`}
const hangar=k=>({plane:vPlane,road:vRoad,pass:vPass})[k]();
/* the hangar used to sell made-up planes. Their gold comes back by itself, so just say so, once */
function refund(){const o=g.S.own,n=Object.keys(HANGAR.WAS).reduce((a,k)=>a+(o['plane:'+k]?HANGAR.WAS[k]:0),0);if(!n||o['told:planes'])return 0;o['told:planes']=1;g.save();sheet(`<h2>Real planes in the hangar</h2><p>The old made-up ones are gone, and the ${num(n)} gold you spent on them is back in your purse. You've got a Cessna 152 now. Fly side trips to fit her out, then trade up. There are ${ALL.length} planes on the road ahead.</p><button class="btn" data-a="shut">Beauty</button>`);return 1}

const A={
sky(){atlas()},sfind(){find()},
snext(){shut();atlas()},
shunt(e){want=e.dataset.s;find()},
speek(e){if(MODELS.look(e.dataset.s)){$('#hgr')?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});snd('tap')}},
swant(e){want=want===e.dataset.s?'':e.dataset.s;for(const b of document.querySelectorAll('.fx button'))b.setAttribute('aria-pressed',b.dataset.s===want);if($('#atlas'))light();if($('#fl'))list();snd('tap')},
ssee(e){const c=AT.get(e.dataset.n);shut();if($('#atlas')){Globe.pick(c.n,2.5);light();where(c)}else atlas(c,[c.lo,c.la])},
/* gold you earned while you were parked gives you a head start, up to half way. Changing your mind keeps what you've already flown */
sgo(e){const c=AT.get(e.dataset.n),s=g.S.sky,t=going(),a=base(),q=F.quote(mine(),fit(),a,c),lead=t?0:Math.min(q.need>>1,s.e==null?0:Math.max(0,g.total()-s.e));
  g.S.sky=t?{...s,t:now(),to:c.n,n:q.need}:{t:now(),c:a.n,to:c.n,at:g.total()-lead,n:q.need};g.save();snd('combo');want='';for(const b of document.querySelectorAll('.fx button'))b.setAttribute('aria-pressed','false');light();Globe.side(side());const n=going();
  $('#ac').innerHTML=`<h2>${n.there?`You're already over ${esc(c.n)}`:`Off to ${esc(c.n)}`}</h2>${prize(n.s)}<p>${n.there?'Find it to land.':`${lead?`You earned ${lead} gold while you were parked, so you've got a head start. `:''}${n.left} gold to go. Lessons, reviews and the radio all fly you closer.`}</p>${n.there?'<button class="btn" data-a="sland">Land</button>':'<button class="btn" data-a="soff">Back to the lessons</button>'}`},
soff(){g.leave();g.learn()},
sland(){shut();g.leave();land()},sshow(){found('Here it is',0)},stouch(e){arrive(e.dataset.f==='1')},
ssell(){shut();sell()},sbuy(){buy()},
splane(e){const i=+e.dataset.i,p=ALL[i],m=mine();sheet(`<div class="won">${i>m?ship(i):big(i)}<h2>${esc(p.n)}</h2><small>${esc(p.ch)}${p.y?`. ${p.y}`:''}</small></div>${bars(i,i>m?[]:fit(i))}<p class="fine">${loadNote(p)}</p>${about(p)}${shapeNote(p)}${i>m?`<p><b>${i-m<2?'She\'s next.':`${plural(i-m-1,'plane')} to fly first.`}</b></p>`:''}<button class="btn" data-a="shut">Close</button>`)},
srocket(e){const p=F.SPACE[e.dataset.i];sheet(`<div class="won">${HANGAR.rocket(p[0])}<h2>${p[1]}</h2><small>${p[2]}</small></div><p>${esc(p[3])}</p><p><b>You can't fly this one yet.</b></p><button class="btn" data-a="shut">Close</button>`)}};
return{A,use,mine,going,side,news,card,atlas,list,hangar,refund,TABS,get plane(){return ALL[mine()].id},get fit(){return fit().join('')},/* what's on her in the air: nobody flies with the cargo door open */
get aloft(){return fit().filter(s=>s!=='h'||!/Hold|Nose|Ramp/.test(F.part(mine(),s).short)).join('')},get name(){return ALL[mine()].n},stock,ready:()=>!!going()?.there}};
