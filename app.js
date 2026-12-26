/* Brumby's Run: learn pilot theory by flying cargo around the globe. Plain script, no build step.
   Hearts (here: cargo), combo, streak, Leitner review and sound cues are adapted from LearnPlay (MIT, see LICENSES.txt). */
{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const DAY=864e5, now=()=>Date.now();
const dk=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const back=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return dk(d)};

const IN_CLAUDE=!!window.claude; /* inside claude.ai progress syncs to the account; on its own site it stays on the phone */
const ALONE=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
const {runner,asset,ic}=ART;

/* ---------- game rules ---------- */
const G={HEARTS:5,REGEN:10*60e3,FIRST:10,RETRY:5,COMBO_SHOW:3,COMBO_X2:5,BOX:{1:1,2:2,3:4,4:7,5:14}};
const COL=[['#b8441f','#842c10'],['#1f7a70','#125049'],['#7446ab','#4f2b7c'],['#9a5f12','#6b3f06'],['#2d64a8','#1b427a']];
/* the world run: every unit is one leg, with a cargo to deliver. [place, latitude, longitude, cargo art, cargo name, line] */
const HOME=['Coober Pedy',-29.01,134.75];
const RUN={3:['Birdsville',-25.9,139.35,'opals','Raw opals','Start small. Some opals, a dirt strip and a cold drink at the other end.'],4:['Darwin',-12.46,130.84,'trophy','The Birdsville Cup','Solid gold, that cup. Don\'t drink out of it.'],5:['Singapore',1.35,103.8,'pearls','South Sea pearls','Smooth air for the pearls, please. They\'re worth more than the plane.'],6:['Kathmandu',27.7,85.3,'rescue','Mountain rescue gear','Big hills, thin air. Those climbers are waiting on us.'],7:['Dubai',25.2,55.3,'engine','A V12 race engine','Race is on Sunday. The engine\'s with us. No pressure.'],8:['Zurich',47.4,8.5,'watch','A royal chronometer','Swiss clients. If we\'re a minute late, they\'ll know.'],9:['London',51.5,-0.1,'atlas','A first-edition atlas','Three hundred years old. Keep your sandwich away from it.'],10:['Reykjavik',64.1,-21.9,'ice','Glacier ice cores','Ten thousand years of ice. Load it right and keep it cold.'],11:['Denver',39.7,-105,'fossil','A giant ammonite','High airfield, heavy rock. This is where the numbers matter.'],12:['Miami',25.8,-80.2,'radar','Storm-chasing radar','They want it before the hurricane. We go round the storm, not through it.'],17:['La Paz',-16.5,-68.1,'oxygen','Medical oxygen','Two miles up. You\'ll want to know what thin air does to you.'],2:['Ushuaia',-54.8,-68.3,'samples','Antarctic samples','Bottom of the world. Good decisions only down here.'],16:['Easter Island',-27.1,-109.4,'compass','A navigator\'s compass','One tiny island in a lot of ocean. Miss it and we\'re swimming.'],1:['Kitty Hawk',36.06,-75.7,'prop','An original propeller','Where it all started. Show some respect.'],13:['Anchorage',61.2,-149.9,'balloon','Weather balloons','They read the sky for a living up there. So will you.'],14:['Tokyo',35.55,139.78,'robot','A prototype robot','Busiest airport you\'ll ever see. Eyes out, ears on.'],15:['Sydney',-33.95,151.18,'sapphire','The Southern Cross sapphire','Last one, and it\'s the big one. Let\'s take her home.']};
const RANK=[[0,'Rookie'],[500,'Swaggie'],[1500,'Bush hand'],[4000,'Bush pilot'],[8000,'Cargo runner'],[15000,'Long hauler'],[25000,'Ace'],[40000,'Legend of the run']];
const LINES={ok:['Too easy','Ripper','Beauty','Spot on','Bang on','Good as gold','You little ripper'],no:['Nah, mate','Not this time','Strewth, no','Close, but no','Have another crack']};
const say=k=>LINES[k][Math.random()*LINES[k].length|0];
const START={1:16,2:40,3:72,4:88,5:98,6:149,7:161,8:203,9:231,10:245,11:257,12:285,13:311,14:335,15:376,16:388,17:423,A:453,B:461,C:473,end:477};
const CH={1:'Introduction to flying',2:'Aeronautical decision-making',3:'Aircraft construction',4:'Principles of flight',5:'Aerodynamics of flight',6:'Flight controls',7:'Aircraft systems',8:'Flight instruments',9:'Flight manuals and documents',10:'Weight and balance',11:'Aircraft performance',12:'Weather theory',13:'Aviation weather services',14:'Airport operations',15:'Airspace',16:'Navigation',17:'Aeromedical factors',A:'Performance data',B:'Acronyms and abbreviations',C:'Airport signs and markings'};
const CK=['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','A','B','C'];
const pdfOf=l=>{const[c,n]=l.split('-');return START[c]+ +n-1};
const labOf=n=>{let k='1';for(const c of CK)if(START[c]<=n)k=c;return k+'-'+(n-START[k]+1)};

/* ---------- state: one object, merged across devices ---------- */
const KEY='gale-ground-school-1'; /* first name of the app; kept so saved progress still loads */
const fresh=()=>({v:1,ep:0,days:{},les:{},srs:{},tests:{},h:{n:G.HEARTS,t:now()},set:{t:0,goal:200,snd:1,hearts:1,open:0}});
let S=fresh(), db=null, me=null, docRef=null, ready=false, remote='', busy=false, tmr=0;
const norm=o=>{const f=fresh();if(!o||typeof o!=='object')return f;return{...f,...o,days:{...o.days},les:{...o.les},srs:{...o.srs},tests:{...o.tests},h:{...f.h,...o.h},set:{...f.set,...o.set}}};
function merge(a,b){a=norm(a);b=norm(b);if(a.ep!==b.ep)return a.ep>b.ep?a:b;
  const r=norm(a);
  for(const k in b.days)r.days[k]=Math.max(r.days[k]||0,b.days[k]);
  for(const k in b.les){const x=r.les[k],y=b.les[k];r.les[k]=x?{n:Math.max(x.n,y.n),b:Math.max(x.b,y.b)}:y}
  for(const k in b.srs){const x=r.srs[k],y=b.srs[k];if(!x||y[2]>x[2])r.srs[k]=y}
  for(const k in b.tests)r.tests[k]=Math.max(r.tests[k]||0,b.tests[k]);
  if(b.h.t>r.h.t)r.h=b.h;if(b.set.t>r.set.t)r.set=b.set;return r}
try{S=norm(JSON.parse(localStorage.getItem(KEY)))}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}clearTimeout(tmr);tmr=setTimeout(push,1200)}
const canon=o=>o&&typeof o==='object'?Array.isArray(o)?'['+o.map(canon)+']':'{'+Object.keys(o).sort().map(k=>k+':'+canon(o[k]))+'}':JSON.stringify(o);
async function push(){if(!docRef||!ready||busy)return;const j=canon(S);if(j===remote)return;busy=true;
  try{await docRef.set(JSON.parse(JSON.stringify(S)));remote=j}catch(e){console.warn('save failed',e)}
  busy=false;if(canon(S)!==remote){clearTimeout(tmr);tmr=setTimeout(push,4000)}}
async function connect(){try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;
  me=await u.id();if(!me)return;db=d;docRef=db.doc('data/users/'+me+'/progress');
  docRef.onSnapshot(s=>{if(s.metadata?.fromCache)return;ready=true;const r=s.exists?s.data():null;
    if(r){const m=merge(S,r);remote=canon(norm(r));if(canon(m)!==canon(S)){S=m;try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}if(!L)draw(true)}}
    push()},e=>console.warn('sync',e))}catch(e){console.warn('sync off',e)}}

const today=()=>S.days[dk()]||0;
function streak(){let n=0,i=S.days[dk()]?0:1;while(S.days[back(i)]){n++;i++}return n}
function best(){let b=0,run=0,p=null;for(const k of Object.keys(S.days).filter(k=>S.days[k]).sort()){const t=Date.UTC(+k.slice(0,4),k.slice(5,7)-1,+k.slice(8));run=p!==null&&t-p===DAY?run+1:1;p=t;b=Math.max(b,run)}return b}
const addXP=x=>{const k=dk();S.days[k]=(S.days[k]||0)+x};
function hearts(){const h=S.h;if(h.n<G.HEARTS){const g=Math.floor(Math.max(0,now()-h.t)/G.REGEN);if(g>0){h.n=Math.min(G.HEARTS,h.n+g);h.t=h.n>=G.HEARTS?now():h.t+g*G.REGEN}}return h.n}
function loseHeart(){const full=hearts()>=G.HEARTS;S.h.n=Math.max(0,S.h.n-1);if(full)S.h.t=now()}
function srs(id,ok){const b=S.srs[id]?.[0]??1,n=ok?Math.min(5,b+1):1;S.srs[id]=[n,now()+G.BOX[n]*DAY,now()]}
const due=()=>Object.keys(S.srs).filter(id=>S.srs[id][1]<=now()&&item(id)).sort((a,b)=>S.srs[a][0]-S.srs[b][0]||S.srs[a][1]-S.srs[b][1]);

/* ---------- sound ---------- */
let ac;
function tone(f,at,d,g,t='triangle'){const n=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.type=t;o.frequency.value=f;v.gain.setValueAtTime(.0001,n);v.gain.exponentialRampToValueAtTime(g,n+.015);v.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(v);v.connect(ac.destination);o.start(n);o.stop(n+d+.02)}
const CUE={ok:[[523,0,.11],[659,.08,.16]],no:[[240,0,.14,'sine'],[196,.09,.18,'sine']],combo:[[587,0,.09],[740,.07,.09],[880,.14,.18]],win:[[523,0,.12],[659,.1,.12],[784,.2,.14],[1046,.32,.28]],tap:[[420,0,.05]]};
function snd(c){if(!S.set.snd)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();for(const[f,a,d,t]of CUE[c])tone(f,a,d,.11,t)}catch{}try{navigator.vibrate?.(c==='no'?[30,40,30]:c==='tap'?8:18)}catch{}}

/* ---------- pictures from the handbook, packed one file per chapter ---------- */
let PK=null;const packs={},urls={};
const mb=n=>(n/1048576).toFixed(n<1e6?1:0)+' MB';
function pack(f){return packs[f]??=fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.blob()}).catch(e=>{delete packs[f];throw e})}
async function pic(f){const c=f.split('-')[0],[o,n]=PK.pics[f];return urls['f'+f]??=URL.createObjectURL((await pack(`pics-${c}.bin`)).slice(o,o+n,'image/webp'))}
async function leaf(l){const[c,n]=l.split('-'),[o,z]=PK.book[c][n-1];return urls['p'+l]??=URL.createObjectURL((await pack(`book-${c}.bin`)).slice(o,o+z,'image/webp'))}
const hydrate=()=>{for(const i of $$('img[data-f]')){const f=i.dataset.f;i.removeAttribute('data-f');pic(f).then(u=>i.src=u).catch(()=>{i.alt='Picture not available offline yet'})}};

/* ---------- data ---------- */
let D=[],U=[],W=[],IX=new Map(),LX=new Map(),tab='learn',L=null,openCh=null;
const item=id=>IX.get(id)||(id[0]==='g'?vocab(id):null);
function vocab(id){const g=W.find(w=>w.i===id&&w.q);if(!g)return null;
  const pool=shuf(W.filter(w=>w.q&&w.i!==id&&w.c===g.c));const more=pool.length<3?shuf(W.filter(w=>w.q&&w.i!==id)):[];
  const mask=new RegExp('\\b('+g.t.replace(/\(.*?\)/g,'').split(/[\s/-]+/).filter(x=>x.length>3).map(x=>x.replace(/[^\w]/g,'')).filter(Boolean).join('|')+')\\w*','gi');
  const d=g.t.replace(/\(.*?\)/g,'').split(/[\s/-]+/).some(x=>x.length>3)?g.d.replace(mask,'…'):g.d;
  return{k:'q',i:id,q:'Which word means this?',sub:d,a:g.t,w:[...pool,...more].slice(0,3).map(w=>w.t),s:g.t+': '+g.d,gl:1}}
const uOf=c=>U.find(u=>u.c===c);
const doneL=id=>!!S.les[id];
const openL=(u,i)=>S.set.open||i===0||doneL(u.l[i-1].id)||doneL(u.l[i].id);
function nextLesson(){for(const u of U)for(let i=0;i<u.l.length;i++)if(!doneL(u.l[i].id))return u.l[i];return null}

/* ---------- screens ---------- */
const TABS=[['learn','Learn','path'],['review','Review','loop'],['words','Words','abc'],['book','Handbook','book'],['me','Me','me']];
const total=()=>Object.values(S.days).reduce((a,b)=>a+b,0);
const rank=()=>{const t=total();let i=0;while(RANK[i+1]&&t>=RANK[i+1][0])i++;return i};
function hud(){const s=streak(),h=hearts();$('#hud').innerHTML=`<button data-go="me" aria-label="${s} day streak">${ic('flame')}${s}</button><button data-go="me" aria-label="${total()} gold">${ic('gold')}${total().toLocaleString()}</button><span class="sp"></span>${S.set.hearts?`<button data-a="hearts" aria-label="${h} cargo left">${ic('crate')}${h}</button>`:''}<button data-a="units" aria-label="All runs">${ic('list')}Runs</button>`;
  const n=due().length;$('#nav').innerHTML=TABS.map(([k,t,i])=>`<button data-go="${k}" ${tab===k?'aria-current="page"':''}>${ic(i)}${t}${k==='review'&&n?`<b>${n>99?'99+':n}</b>`:''}</button>`).join('')}
function draw(keep){hud();const v=$('#view'),y=v.scrollTop;v.innerHTML=({learn:vLearn,review:vReview,words:vWords,book:vBook,me:vMe})[tab]();if(tab==='words')words('');if(tab==='learn'){tracks();globe()}v.scrollTop=keep?y:0}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

const flown=u=>u.l.filter(l=>doneL(l.id)).length;
const from=k=>k?RUN[U[k-1].c]:HOME;
function here(){const n=nextLesson(),k=n?U.findIndex(u=>u.c===n.c):U.length;return{n,k,u:U[k]}}
function globe(){const{k,u}=here();Globe.mount($('#globe'),{stops:[HOME,...U.map(x=>RUN[x.c])],done:U.map(x=>flown(x)===x.l.length),at:k,f:u?flown(u)/u.l.length:1})}
let askInstall=null,noAsk=0;try{noAsk=+localStorage.getItem('brumby-noask')||0}catch{}
const UA=navigator.userAgent,ANDROID=/android/i.test(UA),SAMSUNG=/samsungbrowser/i.test(UA),INAPP=/; wv\)/.test(UA)||document.referrer.startsWith('android-app://');
const CHROME=`intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
const installBox=me=>{if(IN_CLAUDE||ALONE||noAsk&&!me)return'';
  const wrong=ANDROID&&!askInstall&&(SAMSUNG||INAPP);
  return `<div class="box"><h2>Put it on your phone</h2>${askInstall?`<p>Then it works in flight mode, like any other app.</p><button class="btn" data-a="install">${ic('down')}Install app</button>`:
  /iphone|ipad/i.test(UA)?'<p>In Safari, tap Share, then Add to Home Screen.</p>':
  wrong?`<p>${SAMSUNG?'You\'re in Samsung\'s browser':'You\'re inside another app'}. Open this page in Chrome to install it.</p><a class="btn" href="${CHROME}">Open in Chrome</a><button class="btn alt" data-a="addr">Copy the address</button>`:
  `<p>In Chrome, tap the three dots and scroll down. Tap <b>Install and create shortcut</b> or <b>Add to Home screen</b>, then <b>Install</b>.</p>`}${me?'':'<button class="lnk" data-a="noask">Not now</button>'}</div>`};

/* ---------- saving everything for flight mode ----------
   sw.js saves the lessons and pictures. The handbook pages are saved from here, one chapter at a time, and carry on where they stopped. */
const BOOKS='brumby-book-1',O={core:0,have:[],run:0,err:'',part:0};
const bsize=c=>PK.book[c].reduce((s,x)=>s+x[1],0);
const saved=()=>O.have.reduce((s,c)=>s+bsize(c),0);
const meter=()=>{const n=navigator.connection;return !!n&&(n.type==='cellular'||n.saveData)};
function offHTML(){if(!canSW||!PK)return'';const got=saved(),left=PK.size-got,all=O.have.length===CK.length;
  if(O.core&&all)return `<div class="offl ok">${ic('tick')}<div><b>Ready for flight mode</b><small>Every leg and handbook page is saved on this phone.</small></div></div>`;
  if(O.run){const p=Math.min(99,Math.round((got+O.part)/PK.size*100));return `<div class="offl"><div><b>Saving for flight mode: ${p}%</b><div class="bar"><i style="width:${p}%"></i></div><small>Keep the app open until this says it's ready. You can fly legs while it saves.</small></div></div>`}
  return `<div class="offl"><div><b>${O.err||(O.core?'Lessons are saved. The handbook isn\'t yet.':'Not saved for flight mode yet')}</b><small>${O.err?'What\'s already saved is kept.':'Save the rest before you fly.'}</small><button class="btn alt" data-a="offline">${ic('down')}Save ${all?'the lessons':`the rest (${mb(left)}${meter()?' of mobile data':''})`}</button></div></div>`}
const offBox=st=>canSW?`<div data-off style="${st||''}">${offHTML()}</div>`:'';
const offPaint=()=>{for(const d of $$('[data-off]'))d.innerHTML=offHTML()};
async function offScan(){if(!canSW)return;try{const k=(await(await caches.open(BOOKS)).keys()).map(r=>new URL(r.url)).filter(u=>!u.search).map(u=>u.pathname.split('/').pop());O.have=CK.filter(c=>k.includes(`book-${c}.bin`))}catch{}offPaint()}
function coreOn(){return navigator.serviceWorker.register('sw.js').then(()=>{navigator.serviceWorker.ready.then(()=>{if(!O.core){O.core=1;offPaint()}})}).catch(e=>console.warn('offline off',e))}
async function offSave(){if(!canSW||!PK||O.run)return;O.run=1;O.err='';O.part=0;offPaint();
  try{navigator.storage?.persist?.().catch(()=>{})}catch{}
  if(!O.core)coreOn();
  let tries=0,last=0;
  while(1){try{const box=await caches.open(BOOKS);
      for(const c of CK){if(O.have.includes(c))continue;O.part=0;
        const r=await fetch(`book-${c}.bin?save`,{cache:'no-store'});if(!r.ok)throw Error('http '+r.status);
        const count=new TransformStream({transform(x,k){O.part+=x.length;if(now()-last>250){last=now();offPaint()}k.enqueue(x)}});
        await box.put(`book-${c}.bin`,new Response(r.body.pipeThrough(count),{headers:{'Content-Type':'application/octet-stream'}}));
        if(O.part!==bsize(c)){await box.delete(`book-${c}.bin`);throw Error('short file')}
        O.have.push(c);O.part=0;tries=0;offPaint()}
      for(let i=0;!O.core&&i<60;i++)await new Promise(r=>setTimeout(r,1000));
      if(!O.core)O.err='The lessons didn\'t finish saving';break}
    catch(e){O.part=0;if(e?.name==='QuotaExceededError'){O.err='Your phone is short on space. Free up '+mb(PK.size-saved()+2e7);break}
      if(++tries>3||!navigator.onLine){O.err='Saving stopped. Check your connection';break}
      await new Promise(r=>setTimeout(r,tries*2500))}}
  O.run=0;offPaint()}
/* an installed app saves itself, except on mobile data, where it asks first */
const offAuto=()=>{if(canSW&&PK&&ALONE&&navigator.onLine&&!meter()&&!O.run&&!(O.core&&O.have.length===CK.length))offSave()};

function vLearn(){const g=S.set.goal,t=today(),{n,k,u}=here(),r=u&&RUN[u.c],fr=u&&from(k),ready=ALONE?O.core&&O.have.length===CK.length:noAsk||IN_CLAUDE;
return `<div class="hero"><canvas id="globe" aria-label="Globe showing your route"></canvas><h1 class="wm">Brumby's<br>Run</h1>${runner(u?'idle':'happy','bust')}</div>${ready?'':`<div class="pre">${ALONE?offBox():installBox()}</div>`}
<div class="mis">${u?`<div class="mt">${asset(r[3])}<div><small>Run ${k+1} of ${U.length}: ${esc(fr[0])} to ${esc(r[0])}</small><h2>${esc(r[4])}</h2></div></div><p>"${esc(r[5])}"</p><button class="btn" data-a="node" data-l="${n.id}">${ic('plane')}${flown(u)||k?'Fly the next leg':'Fly the first leg'}</button>`:`<h2>Every run delivered</h2><p>"Right round the world. Not bad for a rookie." Keep your reviews going so it all sticks.</p>`}
<div class="day"><span>${t>=g?'Daily goal done':`Today: ${t} of ${g} gold`}</span><div class="bar"><i style="width:${Math.min(100,t/g*100)}%"></i></div></div></div>${ready&&ALONE?offBox('margin:12px 14px 0'):''}
${U.map((u,k)=>{const[c,d]=COL[k%5],r=RUN[u.c],nx=n,dl=S.tests[u.c];
return `<section class="unit" id="u${u.c}" style="--uc:${c};--ud:${d}"><div class="uh"><div><h2>${k+1}. ${esc(u.u)}</h2><p>${esc(r[4])} to ${esc(r[0])}. ${flown(u)} of ${u.l.length} legs flown</p>${u.us?'<span class="us">American rules, with Australian notes</span>':''}</div><button data-a="read" data-c="${u.c}" aria-label="Read handbook chapter ${u.c}">${ic('book')}</button></div>
<div class="path"><svg aria-hidden="true"></svg>${u.l.map((l,i)=>{const o=openL(u,i),dn=doneL(l.id),cur=nx&&nx.id===l.id;
return `<div class="nd ${dn?'done':''} ${o?'':'lock'} ${cur?'now':''}" style="--x:${Math.round(Math.sin(i*1.05+k)*78)}px">${cur?'<div class="go">Next leg</div>':''}<button data-a="node" data-l="${l.id}" aria-label="${esc(l.t)}${dn?', done':o?'':', locked'}">${ic(dn?'tick':o?(cur?'plane':'star'):'lock')}</button><span>${esc(l.t)}</span></div>`}).join('')}
<div class="nd drop" style="--x:0px"><button data-a="test" data-c="${u.c}" aria-label="Deliver the cargo: unit test">${asset(r[3],!dl)}</button><span>${dl?`Delivered: ${dl}%`:'Deliver the cargo'}</span></div></div></section>`}).join('')}<div style="height:30px"></div>`}
function tracks(){for(const p of $$('.path')){const s=p.querySelector('svg'),b=p.getBoundingClientRect(),pt=[...p.querySelectorAll('.nd>button')].map(n=>{const r=n.getBoundingClientRect();return[r.left-b.left+r.width/2,r.top-b.top+r.height/2]});if(!pt.length)continue;
  let d='M'+pt[0];for(let i=1;i<pt.length;i++){const[a,c]=pt[i-1],[e,f]=pt[i],m=(c+f)/2;d+=`C${a} ${m} ${e} ${m} ${e} ${f}`}
  s.innerHTML=`<path d="${d}" fill="none" style="stroke:var(--track)" stroke-width="4" stroke-dasharray="12 12" stroke-linecap="round"/>`}}

function vReview(){const d=due(),all=Object.keys(S.srs).filter(item),weak=all.filter(i=>S.srs[i][0]===1),ms=all.filter(i=>S.srs[i][0]>=5).length;
return `<div class="pg"><h1>Review</h1><div class="say">${runner(d.length?'idle':'happy')}<div>${!all.length?'Fly a leg first. Then I\'ll throw questions back at you, right before you forget them.':d.length?`${plural(d.length,'question')} to go over. Boring? Maybe. But it\'s how it sticks.`:'All squared away. Come back tomorrow, or have a quick quiz.'}</div></div>
<button class="btn" data-a="due" ${d.length?'':'disabled'}>${d.length?`Review ${Math.min(12,d.length)} now`:'Nothing due yet'}</button>
<button class="btn alt" data-a="weak" ${weak.length?'':'disabled'}>Fix my mistakes (${weak.length})</button>
<button class="btn alt" data-a="quiz" ${all.length?'':'disabled'}>Quick quiz on what I've learnt</button>
<div class="big"><div><b>${all.length}</b><small>seen</small></div><div><b>${weak.length}</b><small>shaky</small></div><div><b>${ms}</b><small>mastered</small></div></div>
<div class="box"><h2>How review works</h2><p>Get a question right and it comes back after 2, 4, 7, then 14 days. Get it wrong and you'll see it again tomorrow.</p></div></div>`}

function vWords(){const q=W.filter(w=>w.q),k=q.filter(w=>S.srs[w.i]?.[0]>=3).length;
return `<div class="pg"><h1>Words</h1><button class="btn" data-a="vocab" >Practise 10 words</button><p style="color:var(--soft)">${k} of ${q.length} practice words learnt.</p><input type="search" id="wq" placeholder="Search ${W.length} terms" aria-label="Search the glossary" autocomplete="off"><div id="wl"></div></div>`}
function words(s){s=s.trim().toLowerCase();const r=(s?W.filter(w=>w.t.toLowerCase().includes(s)).sort((a,b)=>a.t.toLowerCase().indexOf(s)-b.t.toLowerCase().indexOf(s)).concat(s.length>3?W.filter(w=>!w.t.toLowerCase().includes(s)&&w.d.toLowerCase().includes(s)):[]):W);
  $('#wl').innerHTML=r.slice(0,s?60:40).map(w=>`<div class="gl"><b>${esc(w.t)}</b><p>${esc(w.d)}</p></div>`).join('')+(r.length>(s?60:40)?`<p style="padding:14px 0;color:var(--soft)">Search to find the other ${r.length-(s?60:40)}.</p>`:r.length?'':'<p style="padding:14px 0">No match. Try one word, or the American spelling, such as "airfoil".</p>')}

function vBook(){return `<div class="pg"><h1>Handbook</h1><p style="color:var(--soft)">The real pages, to read alongside your lessons.</p>${offBox()}${CK.map((c,i)=>`<button class="row" data-a="read" data-c="${c}" style="--uc:${COL[i%5][0]}"><i>${c}</i><div><b>${CH[c]}</b><small>${plural(START[CK[i+1]||'end']-START[c],'page')}${[1,13,14,15].includes(+c)?', American rules':''}</small></div>${ic('r')}</button>`).join('')}
<p style="color:var(--soft);font-size:14px">Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, from the US Federal Aviation Administration. Brumby is made up. This app isn't made by the FAA or CASA.</p></div>`}

function vMe(){const s=streak(),d=Array.from({length:7},(_,i)=>back(6-i)),mx=Math.max(S.set.goal,...d.map(k=>S.days[k]||0)),tot=total(),nl=D.filter(l=>doneL(l.id)).length,r=rank(),nr=RANK[r+1];
const wd=k=>'SMTWTFS'[new Date(k+'T12:00').getDay()],first=new Date(back(27)+'T12:00').getDay();
const sw=(k,t)=>`<button class="sw" role="switch" aria-checked="${!!S.set[k]}" data-a="set" data-k="${k}"><span>${t}</span><i></i></button>`;
return `<div class="pg"><div class="rk">${runner('idle')}<div><small>Rank</small><h1>${RANK[r][1]}</h1>${nr?`<div class="bar"><i style="width:${(tot-RANK[r][0])/(nr[0]-RANK[r][0])*100}%"></i></div><p>${(nr[0]-tot).toLocaleString()} gold to ${nr[1]}</p>`:'<p>Top of the tree.</p>'}</div></div>
<div class="big"><div><b>${s}</b><small>day streak</small></div><div><b>${best()}</b><small>best streak</small></div><div><b>${nl}</b><small>of ${D.length} legs</small></div></div>
${installBox(1)}${offBox()}<div class="box"><h2>The vault</h2><p>${Object.keys(S.tests).length} of ${U.length} cargoes delivered.</p><div class="vault">${U.map(u=>{const k=RUN[u.c],on=S.tests[u.c];return `<div class="${on?'on':''}">${asset(k[3],!on)}<span>${esc(k[4])}</span></div>`}).join('')}</div></div>
<div class="box"><h2>This week</h2><div class="bars">${d.map(k=>`<div><span>${S.days[k]||''}</span><i style="height:${(S.days[k]||0)/mx*78}px"></i><span>${wd(k)}</span></div>`).join('')}</div></div>
<div class="box"><h2>Last four weeks</h2><div class="cal">${'<span></span>'.repeat(first)}${Array.from({length:28},(_,i)=>back(27-i)).map(k=>`<i class="${S.days[k]?'on':''} ${k===dk()?'td':''}">${+k.slice(8)}</i>`).join('')}</div></div>
<div class="box"><h2>Daily goal</h2><div class="seg">${[100,200,400].map(g=>`<button data-a="goal" data-g="${g}" aria-pressed="${S.set.goal===g}">${g}</button>`).join('')}</div><p>One leg is worth roughly 100 gold.</p></div>
<div class="box"><h2>Settings</h2>${sw('snd','Sounds')}${sw('hearts','Cargo damage (mistakes cost you)')}${sw('open','Unlock every leg')}</div>
<div class="box"><h2>Move your progress</h2><p>${IN_CLAUDE?'Copy a code here, then load it in the app on your phone.':'Progress is kept on this phone. Copy a code now and then as a backup, or to move to a new phone.'}</p><button class="btn alt" data-a="copy">Copy my progress code</button><button class="btn alt" data-a="load">Load a progress code</button></div>
<button class="btn alt" data-a="reset" style="color:var(--no)">Start over</button></div>`}
async function squash(t){const s=new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'));const b=new Uint8Array(await new Response(s).arrayBuffer());let o='';for(const c of b)o+=String.fromCharCode(c);return 'BR1.'+btoa(o)}
async function unsquash(c){c=c.trim();if(!c.startsWith('BR1.'))throw Error('code');const b=Uint8Array.from(atob(c.slice(4).replace(/\s/g,'')),x=>x.charCodeAt(0));return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text())}

/* ---------- lesson player ---------- */
function start(kind,items,o={}){if(!items.length)return;
  L={kind,q:items.map(x=>x.id?x:prep(x)),n:items.length,done:0,seen:{},combo:0,xp:0,right:0,graded:0,tests:0,...o};snd('tap');$('#lesson').classList.add('on');step()}
function prep(x){const y={...x};if(x.k==='q'||x.k==='f')y.o=shuf([x.a,...x.w]);if(x.k==='m'){y.lx=shuf(x.m.map((_,i)=>i));y.rx=shuf(x.m.map((_,i)=>i))}if(x.k==='o'){do y.o=shuf(x.n);while(y.o.join()===x.n.join())}return y}
let cur=null,pick=null,mt=null;
function step(){cur=L.q[0];pick=cur?.k==='o'?[]:null;mt={a:null,ok:[],bad:0};if(!cur)return finish();
  const needHeart=S.set.hearts&&L.kind==='lesson'&&cur.k!=='t';if(needHeart&&hearts()<=0)return noHearts();
  paint()}
const fig=x=>x.f?`<button class="fig" data-a="fig" data-p="${x.p}" aria-label="Open the page with this picture"><span style="aspect-ratio:${x.r[0]}/${x.r[1]};width:min(100%,${Math.min(560,x.r[0])}px,${Math.round(34*x.r[0]/x.r[1])}vh)"><img data-f="${x.f}" alt="Handbook figure ${x.f}"></span></button>`:'';
function top(){return `<div class="lt"><button data-a="quit" aria-label="Leave lesson">${ic('x')}</button><div class="bar" role="progressbar" aria-valuenow="${L.done}" aria-valuemax="${L.n}"><i style="width:${L.done/L.n*100}%"></i></div>${S.set.hearts&&L.kind==='lesson'?`<div class="ht" aria-label="${hearts()} cargo left">${ic('crate')}${hearts()}</div>`:''}</div>`}
function paint(){const x=cur;let b='';
  if(x.k==='t')b=`<h2>${esc(x.t)}</h2>${fig(x)}<div class="say">${runner()}<div>${esc(x.b)}</div></div>`;
  else if(x.k==='q')b=`${fig(x)}<h2>${esc(x.q)}</h2>${x.sub?`<p>${esc(x.sub)}</p>`:''}<div class="ops">${x.o.map((o,i)=>`<button class="op" data-o="${i}"><i>${i+1}</i>${esc(o)}</button>`).join('')}</div>`;
  else if(x.k==='b')b=`<p class="k">True or false?</p><h2>${esc(x.q)}</h2><div class="tf"><button class="op" data-o="1">True</button><button class="op" data-o="0">False</button></div>`;
  else if(x.k==='f'){const[a,c]=x.q.split('___');b=`<p class="k">Fill the gap</p><h2 style="line-height:1.5">${esc(a)}<span class="blank" id="bl">&nbsp;</span>${esc(c)}</h2><div class="two">${x.o.map((o,i)=>`<button class="op" data-o="${i}">${esc(o)}</button>`).join('')}</div>`}
  else if(x.k==='m')b=`<h2>Tap the matching pairs</h2><div class="two">${x.lx.map((l,i)=>`<button class="op" data-m="l${l}">${esc(x.m[l][0])}</button><button class="op" data-m="r${x.rx[i]}">${esc(x.m[x.rx[i]][1])}</button>`).join('')}</div>`;
  else if(x.k==='o')b=`<p class="k">Tap them in order</p><h2>${esc(x.q)}</h2><div class="ops">${x.o.map((o,i)=>`<button class="op" data-s="${i}"><i></i>${esc(o)}</button>`).join('')}</div>`;
  $('#lesson').innerHTML=top()+`<div class="lb pop">${L.redo&&L.seen[x.i]?'<p class="k">Another crack at this one</p>':''}${b}</div><div class="lf">${x.k==='t'?'<button class="btn" data-a="cont">Got it</button>':x.k==='m'?'':'<button class="btn" id="chk" data-a="check" disabled>Check</button>'}</div>`;hydrate()}
function choose(el){if(el.closest('.lf')||L.lock)return;const x=cur;
  if(el.dataset.o!=null){pick=+el.dataset.o;$$('.lb .op').forEach(e=>e.classList.toggle('sel',e===el));if(x.k==='f')$('#bl').textContent=x.o[pick];$('#chk').disabled=false;snd('tap')}
  else if(el.dataset.s!=null){const i=+el.dataset.s,p=pick.indexOf(i);p>=0?pick.splice(p,1):pick.push(i);$$('.lb .op').forEach(e=>{const n=pick.indexOf(+e.dataset.s);e.classList.toggle('sel',n>=0);e.querySelector('i').textContent=n>=0?n+1:''});$('#chk').disabled=pick.length!==x.n.length;snd('tap')}
  else if(el.dataset.m){const m=el.dataset.m,s=m[0],i=+m.slice(1);if(mt.ok.includes(i)&&el.disabled)return;
    if(!mt.a||mt.a.s===s){$$('.lb .op.sel').forEach(e=>e.classList.remove('sel'));mt.a={s,i,el};el.classList.add('sel');snd('tap');return}
    const a=mt.a;mt.a=null;a.el.classList.remove('sel');
    if(a.i===i||x.m[a.i][s==='l'?1:0]===x.m[i][s==='l'?1:0]&&0){mt.ok.push(i);for(const e of[a.el,el]){e.classList.add('ok');e.disabled=true;setTimeout(()=>e.classList.add('dim'),350)}snd('tap');if(mt.ok.length===x.m.length)grade(!mt.bad,true)}
    else{mt.bad++;for(const e of[a.el,el]){e.classList.add('no','shake');setTimeout(()=>e.classList.remove('no','shake'),420)}snd('no')}}}
function check(){const x=cur;if(L.lock)return;let ok;
  if(x.k==='q'||x.k==='f')ok=x.o[pick]===x.a;else if(x.k==='b')ok=!!pick===x.a;else if(x.k==='o')ok=pick.every((p,i)=>x.o[p]===x.n[i]);
  $$('.lb .op').forEach(e=>{e.disabled=true;if(e.dataset.o!=null){const v=+e.dataset.o,r=x.k==='b'?!!v===x.a:x.o[v]===x.a;e.classList.remove('sel');if(v===pick&&!ok)e.classList.add('no');else if(r)e.classList.add('ok');else e.classList.add('dim')}});
  grade(ok)}
function grade(ok,pass){const x=cur,first=!L.seen[x.i];L.lock=1;L.last=ok||pass;
  if(first){L.graded++;if(ok)L.right++;srs(x.i,ok)}
  if(ok){L.combo++;const x2=L.combo>=G.COMBO_X2;if(L.kind!=='test'||first)L.xp+=(first?G.FIRST:G.RETRY)*(x2?2:1);if(L.combo>=G.COMBO_SHOW&&L.combo%2)combo(x2?`${L.combo} in a row: double gold`:`${L.combo} in a row`);snd(x2?'combo':'ok')}
  else if(pass){L.combo=0;L.xp+=G.RETRY;snd('ok')}
  else{L.combo=0;snd('no');if(S.set.hearts&&L.kind==='lesson'){loseHeart();const h=$('.ht');if(h){h.innerHTML=ic('crate')+hearts();h.classList.add('shake')}}}
  L.seen[x.i]=1;save();
  const ans=x.k==='b'?(x.a?'True':'False'):x.k==='o'?x.n.join(', then '):x.a,good=ok||pass;
  $('#lesson .lf').className='lf pop '+(good?'ok':'no');
  $('#lesson .lf').innerHTML=`<h3>${ic(good?'tick':'x')}${ok?say('ok'):pass?'All matched':say('no')}</h3>${good?'':`<p><b>Answer:</b> ${esc(ans)}</p>`}${x.s?`<blockquote>${x.gl?'':'Handbook: '}“${esc(x.s)}”</blockquote>`:''}${x.p&&x.k!=='m'&&!x.gl?`<button class="pgl" data-a="page" data-p="${x.p}">See page ${x.p}</button>`:''}${x.au?`<p class="au"><b>Australian note.</b> ${esc(x.au)}</p>`:''}<button class="btn" data-a="cont" style="--c:var(--${good?'ok':'no'});--d:var(--${good?'okd':'nod'})">Continue</button>`;
  $('#lesson .lf .btn').focus({preventScroll:true})}
function cont(){const x=L.q.shift();const good=x.k==='t'||L.last;L.lock=0;if(good||L.kind==='test')L.done++;else{L.redo=1;L.q.push(prep(x))}step()}
function combo(t){$$('.combo').forEach(e=>e.remove());const e=document.createElement('div');e.className='combo';e.textContent=t;$('#app').append(e);setTimeout(()=>e.remove(),1300)}
function finish(){const acc=L.graded?Math.round(L.right/L.graded*100):100,was=streak(),had=today();let xp=Math.max(L.xp,G.FIRST),title='Leg flown',msg='',mood='happy',art='';
  if(L.kind==='lesson'){const e=S.les[L.id];S.les[L.id]={n:(e?.n||0)+1,b:Math.max(e?.b||0,acc)};title=acc===100?'Flawless':'Leg flown';msg=acc===100?`${L.t}. Not a scratch on the cargo.`:L.t}
  if(L.kind==='test'){const pass=acc>=80,u=uOf(L.c);title=pass?'Cargo delivered':'Cargo refused';mood=pass?'happy':'sad';art=pass?asset(RUN[L.c][3]):'',msg=pass?`${RUN[L.c][4]}, safe in ${RUN[L.c][0]}. It's in your vault.`:'You need 80%. Fly a few more legs of this run, then have another go.';if(pass){S.tests[L.c]=Math.max(S.tests[L.c]||0,acc);for(const l of u.l)S.les[l.id]??={n:1,b:acc}}}
  if(L.kind==='review'||L.kind==='vocab'){title='Review done';msg='Those will stay put for a while.';if(S.set.hearts&&hearts()<G.HEARTS){S.h.n++;msg='You earned a crate back.'}}
  const r0=rank();addXP(xp);save();snd(mood==='happy'?'win':'no');const st=streak(),r1=rank();
  $('#lesson').innerHTML=`<div></div><div class="lb end pop">${runner(mood)}${art}<h1>${title}</h1><p>${esc(msg)}</p><div class="big" style="width:100%"><div><b>+${xp}</b><small>gold</small></div><div><b>${acc}%</b><small>first try</small></div><div><b>${st}</b><small>day streak</small></div></div>${r1>r0?`<p class="pro"><b>Promoted to ${RANK[r1][1]}</b></p>`:''}${!had&&st>was?`<p><b>${st===1?'You started a streak. Come back tomorrow to keep it.':`Streak extended to ${st} days.`}</b></p>`:had<S.set.goal&&today()>=S.set.goal?'<p><b>Daily goal reached.</b></p>':''}</div><div class="lf"><button class="btn" data-a="close">Continue</button></div>`;
  if(mood==='happy'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<34;i++){const c=document.createElement('i');c.className='cf';c.style.cssText=`left:${Math.random()*100}%;background:${['#f0a02c','#e0562f','#35b07f','#8f5fd0','#fbeedd'][i%5]};animation-delay:${Math.random()*.7}s`;$('#lesson').append(c)}
  L.over=1}
function noHearts(){$('#lesson').innerHTML=top()+`<div class="lb end pop">${runner('sad')}<h1>Cargo's wrecked</h1><p>One crate gets patched up every 10 minutes. A short review fixes one now.</p></div><div class="lf"><button class="btn" data-a="earn">Review to fix a crate</button><button class="btn alt" data-a="nohearts">Turn damage off and keep going</button><button class="btn alt" data-a="close">Stop for now</button></div>`}
function close(){L=null;cur=null;$('#lesson').classList.remove('on');$('#lesson').innerHTML='';draw(true)}
const reviewSet=()=>{const d=due();const a=d.length?d:shuf(Object.keys(S.srs).filter(item));return a.slice(0,12).map(item)};

/* ---------- sheets and handbook pages ---------- */
function sheet(h){$('#sheet').innerHTML='<div class="pop">'+h+'</div>';$('#sheet').classList.add('on');$('#sheet button')?.focus({preventScroll:true})}
const shut=()=>$('#sheet').classList.remove('on');
let pn=16,pz=1;
function page(n){pn=Math.max(16,Math.min(476,n));const l=labOf(pn),c=l.split('-')[0],me=pn;$('#page').classList.add('on');
  $('#page').innerHTML=`<div class="pt"><button data-a="pclose" aria-label="Close page">${ic('x')}</button><b>${/\d/.test(c)?'':'Appendix '}${l}: ${CH[c]}</b><button data-a="pzoom" aria-label="Zoom">${ic('zoom')}</button></div><div id="pscr"><p id="pw">Getting ${/\d/.test(c)?'chapter':'appendix'} ${c} (${mb(PK.book[c].reduce((a,b)=>a+b[1],0))})</p><span style="width:${pz*100}%"><img alt="Handbook page ${l}"></span></div><div class="pb"><button class="btn alt" data-a="pprev" ${pn<=16?'disabled':''}>${ic('l')}Back</button><button class="btn" data-a="pnext" ${pn>=476?'disabled':''}>Next${ic('r')}</button></div>`;
  leaf(l).then(u=>{if(pn===me&&$('#pscr img')){$('#pscr img').src=u;$('#pw').remove()}}).catch(()=>{if(pn===me&&$('#pw'))$('#pw').textContent='This chapter isn\'t saved on your phone yet. Connect to the internet and try again.'})}

/* ---------- actions ---------- */
const A={
hearts(){sheet(`<h2>${plural(hearts(),'crate')} in one piece</h2><p>Each mistake in a lesson damages one. A crate gets patched up every 10 minutes, or do a review to fix one.</p><button class="btn" data-a="shut">OK</button>`)},
units(){sheet(`<h2>All runs</h2>${U.map((u,k)=>`<button class="row" data-a="jump" data-c="${u.c}" style="--uc:${COL[k%5][0]}"><i>${k+1}</i><div><b>${esc(u.u)}</b><small>${esc(RUN[u.c][0])}. ${flown(u)} of ${u.l.length} legs</small></div>${asset(RUN[u.c][3],!S.tests[u.c])}</button>`).join('')}<button class="btn alt" data-a="shut">Close</button>`)},
jump(e){shut();if(tab!=='learn'){tab='learn';draw()}$('#u'+e.dataset.c)?.scrollIntoView()},
node(e){const l=LX.get(e.dataset.l),u=uOf(l.c),i=u.l.indexOf(l);if(!openL(u,i))return sheet(`<h2>${esc(l.t)}</h2><p>Finish "${esc(u.l[i-1].t)}" first, or deliver the cargo to skip ahead.</p><button class="btn" data-a="test" data-c="${u.c}">Go to delivery</button><button class="btn alt" data-a="shut">Close</button>`);
  const q=l.x.filter(x=>x.k!=='t').length,s=S.les[l.id];sheet(`<h2>${esc(l.t)}</h2><p>${plural(q,'question')}, about ${Math.max(2,Math.round(q*.4))} minutes.${s?` Your best is ${s.b}%.`:''}</p><button class="btn" data-a="go" data-l="${l.id}">${s?'Fly it again':'Take off'}</button><button class="btn alt" data-a="shut">Close</button>`)},
go(e){shut();const l=LX.get(e.dataset.l);if(l.x.some(x=>x.f))pack(`pics-${l.c}.bin`).catch(()=>{});start('lesson',l.x,{id:l.id,t:l.t})},
test(e){shut();const u=uOf(+e.dataset.c);sheet(`<div style="width:96px;margin:auto">${asset(RUN[u.c][3])}</div><h2>Deliver: ${esc(RUN[u.c][4])}</h2><p>12 questions from "${esc(u.u)}". Get 80% and it's in your vault, with every leg of this run ticked off. Mistakes don't damage cargo here.</p><button class="btn" data-a="gotest" data-c="${u.c}">Start delivery</button><button class="btn alt" data-a="shut">Not now</button>`)},
gotest(e){shut();const c=+e.dataset.c;start('test',shuf(uOf(c).l.flatMap(l=>l.x.filter(x=>x.k!=='t'&&x.k!=='m'))).slice(0,12),{c})},
due(){start('review',reviewSet())},weak(){start('review',shuf(Object.keys(S.srs).filter(i=>S.srs[i][0]===1&&item(i))).slice(0,12).map(item))},quiz(){start('review',shuf(Object.keys(S.srs).filter(item)).slice(0,10).map(item))},
vocab(){const q=W.filter(w=>w.q),d=q.filter(w=>S.srs[w.i]&&S.srs[w.i][1]<=now()),cs=new Set(D.filter(l=>doneL(l.id)).map(l=>l.c)),nw=q.filter(w=>!S.srs[w.i]),near=shuf(nw.filter(w=>cs.has(w.c)));
  start('vocab',[...d.slice(0,5),...near,...shuf(nw),...shuf(q)].filter((w,i,a)=>a.indexOf(w)===i).slice(0,10).map(w=>vocab(w.i)))},
read(e){pz=1;page(START[e.dataset.c])},page(e){page(pdfOf(e.dataset.p))},fig(e){page(pdfOf(e.dataset.p))},
pclose(){$('#page').classList.remove('on');$('#page').innerHTML=''},pprev(){page(pn-1)},pnext(){page(pn+1)},pzoom(){pz=pz===1?1.7:pz===1.7?2.500:1;const s=$('#pscr'),i=s.querySelector('span');const f=s.scrollTop/s.scrollHeight;i.style.width=pz*100+'%';s.scrollTop=f*s.scrollHeight},
check(){check()},cont(){cont()},close(){close()},shut(){shut()},
quit(){if(L&&!L.over&&L.done)sheet('<h2>Turn back now?</h2><p>Your answers are saved for review, but this leg won\'t count.</p><button class="btn" data-a="shut">Keep going</button><button class="btn alt" data-a="leave">Leave</button>');else close()},leave(){shut();close()},
earn(){const r=reviewSet().slice(0,6);if(r.length)start('review',r);else close()},nohearts(){S.set.hearts=0;S.set.t=now();save();step()},
set(e){const k=e.dataset.k;S.set[k]=S.set[k]?0:1;S.set.t=now();save();draw(true)},goal(e){S.set.goal=+e.dataset.g;S.set.t=now();save();draw(true)},
reset(){sheet('<h2>Start over?</h2><p>This clears your legs, streak, gold and vault. It can\'t be undone.</p><button class="btn" data-a="shut">Keep my progress</button><button class="btn alt" data-a="wipe" style="color:var(--no)">Clear everything</button>')},install(){askInstall?.prompt();askInstall=null;draw(true)},noask(){noAsk=1;try{localStorage.setItem('brumby-noask','1')}catch{}draw(true)},
async copy(b){try{const c=await squash(JSON.stringify(S));await navigator.clipboard.writeText(c);b.textContent='Copied. Paste it somewhere safe'}catch{try{const c=await squash(JSON.stringify(S));sheet(`<h2>Your progress code</h2><textarea id="pcode" rows="6" readonly aria-label="Progress code">${esc(c)}</textarea><p>Press and hold the text to copy it.</p><button class="btn" data-a="shut">Done</button>`);$('#pcode').select()}catch{b.textContent='Couldn\'t make a code on this phone'}}},
load(){sheet('<h2>Load a progress code</h2><p>This adds to what you already have. Nothing is lost.</p><textarea id="pcode" rows="6" placeholder="Paste your code here" aria-label="Progress code"></textarea><p id="perr" role="status"></p><button class="btn" data-a="doload">Load it</button><button class="btn alt" data-a="shut">Cancel</button>')},
async doload(){try{const o=norm(await unsquash($('#pcode').value));o.ep=S.ep;S=merge(S,o);save();shut();draw()}catch{$('#perr').textContent='That code doesn\'t look right. Copy the whole thing, starting with BR1.'}},
offline(){offSave()},
async addr(b){const u=location.origin+location.pathname;try{await navigator.clipboard.writeText(u);b.textContent='Copied. Now paste it in Chrome'}catch{sheet(`<h2>The address</h2><p style="user-select:all;-webkit-user-select:all">${esc(u)}</p><p>Press and hold it to copy.</p><button class="btn" data-a="shut">Done</button>`)}},
wipe(){const set=S.set;S=fresh();S.ep=now();S.set=set;save();shut();draw()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target.id==='sheet')return shut();if(!b||b.disabled)return;
  if(b.dataset.go){tab=b.dataset.go;return draw()}if(b.dataset.a)return A[b.dataset.a](b);if(b.classList.contains('op'))choose(b)});
document.addEventListener('input',e=>{if(e.target.id==='wq')words(e.target.value)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#sheet').classList.contains('on'))shut();else if($('#page').classList.contains('on'))A.pclose()}
  if($('#page').classList.contains('on')){if(e.key==='ArrowRight')page(pn+1);if(e.key==='ArrowLeft')page(pn-1);return}
  if(L&&!$('#sheet').classList.contains('on')&&/^[1-6]$/.test(e.key))$$('.lb .op')[e.key-1]?.click();if(L&&e.key==='Enter'&&e.target.tagName!=='BUTTON')$('#lesson .lf .btn:not(:disabled)')?.click()});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(tab==='learn'){tracks();Globe.resize()}},150)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)push();else if(!L&&D.length)hud()});
setInterval(()=>{if(!L&&D.length)hud()},60e3);

/* ---------- boot ---------- */
async function boot(h){try{const[a,g,pk]=await Promise.all(['lessons.json','glossary.json','packs.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()})));
  PK=pk;D=a;W=g.sort((x,y)=>x.t.localeCompare(y.t,'en',{sensitivity:'base'}));for(const l of D){let u=uOf(l.c);if(!u)U.push(u={c:l.c,u:l.u,d:l.d,us:l.us,l:[]});u.l.push(l);LX.set(l.id,l);for(const x of l.x)if(x.k!=='t')IX.set(x.i,x)}
  if(canSW){O.core=navigator.serviceWorker.controller?1:O.core;await Promise.race([offScan(),new Promise(r=>setTimeout(r,500))])}
  if(h?.tab)tab=h.tab;draw();if(h?.L){L=h.L;L.lock=0;$('#lesson').classList.add('on');L.over?finishBack():step()}
  offScan().then(offAuto);connect()}
  catch(e){console.error(e);$('#view').innerHTML='<div class="pg"><h1>Couldn\'t load the lessons</h1><p>Check your connection, then try again.</p><button class="btn" id="again">Try again</button></div>';$('#again').onclick=()=>boot()}}
const finishBack=()=>close();
/* installing, offline use and the phone's back button: only on its own site */
const canSW=!IN_CLAUDE&&'serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost');
if(canSW){const had=!!navigator.serviceWorker.controller;coreOn();
  addEventListener('online',offAuto);document.addEventListener('visibilitychange',()=>{if(!document.hidden)offAuto()});
  /* a new version has arrived: show it straight away, unless a leg, page or message is open */
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!L&&!$('#sheet').classList.contains('on')&&!$('#page').classList.contains('on'))location.reload()})}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();askInstall=e;if(!L&&D.length&&tab==='learn')draw(true)});
addEventListener('appinstalled',()=>{askInstall=null;A.noask();offSave();sheet('<h2>Installing</h2><p>Brumby\'s Run will show up with your other apps. That can take a minute. Open it from there.</p><button class="btn" data-a="shut">Got it</button>')});
if(!IN_CLAUDE){history.replaceState({b:0},'');history.pushState({b:1},'');addEventListener('popstate',()=>{let stay=1;
  if($('#sheet').classList.contains('on'))shut();else if($('#page').classList.contains('on'))A.pclose();else if(L)A.quit();else if(tab!=='learn'){tab='learn';draw()}else stay=0;
  if(stay)history.pushState({b:1},'');else history.back()})}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({tab,L:L&&!L.over?L:null}));
hot?.ready?hot.ready(boot):boot(hot?.data);
}
