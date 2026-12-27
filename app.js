/* Brumby's Run: learn pilot theory by flying cargo around the globe. Plain script, no build step.
   Hearts (here: cargo), combo, streak, Leitner review and sound cues are adapted from LearnPlay (MIT, see LICENSES.txt). */

/* the version this code is. It shows on the opening screen, so a screenshot says what's on a phone. tools/stamp.js raises it */
const VERSION=25;

/* ---------- half an old version ----------
   Versions 1 to 7 swapped saved files for newer ones, one at a time. A phone that still has one can end up with an old page running this code, and nothing opens.
   If anything breaks while one of those is about, this fetches the whole new version and starts again. It can't count on the page, the styles or any other file. Progress isn't touched. */
const MEND=(()=>{let on=0;const old=async()=>(await caches.keys()).filter(k=>/^brumby-core-[1-7]$/.test(k));
const show=(t,b,btn)=>{let d=document.getElementById('mend');if(!d){d=document.createElement('div');d.id='mend';d.setAttribute('role','status');d.style.cssText='position:fixed;inset:0;z-index:99;background:#1b0f2b;color:#fbeedd;font:500 18px/1.45 Barlow,system-ui,sans-serif;padding:24px;display:grid;align-content:center;justify-items:center;text-align:center';document.body.append(d)}
  d.innerHTML=`<div style="max-width:340px"><h2 style="font-size:28px;line-height:1.15;margin:0 0 10px">${t}</h2><p style="margin:0 0 22px">${b} Your progress is safe.<br><small>version: ${VERSION}</small></p>${btn?'<button style="min-height:54px;width:100%;border:0;border-radius:12px;background:#f0a02c;color:#2a1230;font:700 20px Barlow,system-ui,sans-serif">Try again</button>':''}</div>`;const x=d.querySelector('button');if(x)x.onclick=()=>location.reload()};
const count=n=>{try{const c=n??(+sessionStorage.mend||0)+1;sessionStorage.mend=c;return c}catch{return 1}};
async function go(){if(on||!window.caches||!navigator.serviceWorker)return;on=1;try{if(!(await old()).length)return void(on=0)}catch{return void(on=0)}
  const sw=navigator.serviceWorker,again=()=>location.reload(),stuck=()=>navigator.onLine?show('The update didn\'t finish','Check your connection, then try again.',1):show('I need a signal','Your phone\'s halfway through an update. Connect to the internet and it\'ll finish.',1);show('Nearly there','Your phone\'s halfway through an update, so I\'m getting the rest. That can take a minute. Keep the app open and it\'ll start by itself.');
  sw.addEventListener('controllerchange',again);addEventListener('online',again);let r;
  try{r=await sw.register('sw.js');await r.update()}catch(e){console.warn('mend',e);return stuck()}
  const w=r.installing||r.waiting,drop=async()=>{if(count()>1)for(const k of await old())await caches.delete(k)}; /* twice means it's not the signal. It may be short on space, so let go of the old one and run from the internet */
  if(w)w.addEventListener('statechange',()=>{if(w.state==='activated')again();if(w.state==='redundant')drop().then(stuck)});else drop().then(again)}
addEventListener('error',go);return go})();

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
const SUPPORT=''; /* a tip-jar address. While this is empty, no tip button shows anywhere. */
const REPO='https://github.com/heatrades-creator/Brumby';

/* ---------- when something breaks ----------
   Nobody gets left on a dead screen, and the last few errors go with a report. Only the message and the place in our own files are kept, never an address or an answer. */
const BUGS=[];let broke=0;
function note(e){const m=(e instanceof Error?`${e.name}: ${e.message} ${(e.stack?.match(/[\w-]+\.js:\d+:\d+/g)||[]).slice(0,3).join(' < ')}`:String(e)).replace(/\w+:\/\/\S+/g,'(link)').trim().slice(0,260);if(BUGS.at(-1)!==m)BUGS.push(m);if(BUGS.length>5)BUGS.shift()}
function oops(e){note(e);console.error(e);broke=1;sheet(`<h2>Something went wrong</h2><p>That's our fault, not yours.${noSave?'':' Every answer so far is saved.'}</p><button class="btn" data-a="shut">Carry on</button><button class="btn alt" data-a="report">Tell us what happened</button>`)}
const safe=f=>e=>{try{f(e)}catch(x){oops(x)}};
addEventListener('error',e=>note(e.error||e.message));addEventListener('unhandledrejection',e=>note(e.reason));

/* ---------- game rules ---------- */
const G={HEARTS:5,REGEN:10*60e3,FIRST:10,RETRY:5,COMBO_SHOW:3,COMBO_X2:5,BOX:{1:1,2:2,3:4,4:7,5:14}};
const COL=[['#b8441f','#842c10'],['#1f7a70','#125049'],['#7446ab','#4f2b7c'],['#9a5f12','#6b3f06'],['#2d64a8','#1b427a']];
/* the world run: every unit is one leg, with a cargo to deliver. [place, latitude, longitude, cargo art, cargo name, line] */
const HOME=['Coober Pedy',-29.01,134.75];
const RUN={3:['Birdsville',-25.9,139.35,'opals','Raw opals','Start small. Some opals, a dirt strip and a cold drink at the other end.'],4:['Darwin',-12.46,130.84,'trophy','The Birdsville Cup','Solid gold, that cup. Don\'t drink out of it.'],5:['Singapore',1.35,103.8,'pearls','South Sea pearls','Smooth air for the pearls, please. They\'re worth more than the plane.'],6:['Kathmandu',27.7,85.3,'rescue','Mountain rescue gear','Big hills, thin air. Those climbers are waiting on us.'],7:['Dubai',25.2,55.3,'engine','A V12 race engine','Race is on Sunday. The engine\'s with us. No pressure.'],8:['Zurich',47.4,8.5,'watch','A royal chronometer','Swiss clients. If we\'re a minute late, they\'ll know.'],9:['London',51.5,-0.1,'atlas','A first-edition atlas','Three hundred years old. Keep your sandwich away from it.'],10:['Reykjavik',64.1,-21.9,'ice','Glacier ice cores','Ten thousand years of ice. Load it right and keep it cold.'],11:['Denver',39.7,-105,'fossil','A giant ammonite','High airfield, heavy rock. This is where the numbers matter.'],12:['Miami',25.8,-80.2,'radar','Storm-chasing radar','They want it before the hurricane. We go round the storm, not through it.'],17:['La Paz',-16.5,-68.1,'oxygen','Medical oxygen','Two miles up. You\'ll want to know what thin air does to you.'],2:['Ushuaia',-54.8,-68.3,'samples','Antarctic samples','Bottom of the world. Good decisions only down here.'],16:['Easter Island',-27.1,-109.4,'compass','A navigator\'s compass','One tiny island in a lot of ocean. Miss it and we\'re swimming.'],1:['Kitty Hawk',36.06,-75.7,'prop','An original propeller','Where it all started. Show some respect.'],13:['Anchorage',61.2,-149.9,'balloon','Weather balloons','They read the sky for a living up there. So will you.'],14:['Tokyo',35.55,139.78,'robot','A prototype robot','Busiest airport you\'ll ever see. Eyes out, ears on.'],15:['Sydney',-33.95,151.18,'sapphire','The Southern Cross sapphire','Last one, and it\'s the big one. Let\'s take her home.']};
/* [gold earned, name, cargoes delivered]. Flying everything once earns about 14,000, so the top is reachable by finishing the run and keeping up reviews. */
const RANK=[[0,'Rookie',0],[300,'Swaggie',0],[1000,'Bush hand',0],[2500,'Bush pilot',0],[4500,'Cargo runner',0],[7000,'Long hauler',0],[10000,'Ace',12],[14000,'Legend of the run',17]];
const LINES={ok:['Too easy','Ripper','Beauty','Spot on','Bang on','Good as gold','You little ripper'],call:['Got away with it','That was close','Lucky'],no:['Nah, mate','Not this time','Strewth, no','Close, but no','Have another crack']};
const say=k=>LINES[k][Math.random()*LINES[k].length|0];
const START={1:16,2:40,3:72,4:88,5:98,6:149,7:161,8:203,9:231,10:245,11:257,12:285,13:311,14:335,15:376,16:388,17:423,A:453,B:461,C:473,end:477};
const CH={1:'Introduction to flying',2:'Aeronautical decision-making',3:'Aircraft construction',4:'Principles of flight',5:'Aerodynamics of flight',6:'Flight controls',7:'Aircraft systems',8:'Flight instruments',9:'Flight manuals and documents',10:'Weight and balance',11:'Aircraft performance',12:'Weather theory',13:'Aviation weather services',14:'Airport operations',15:'Airspace',16:'Navigation',17:'Aeromedical factors',A:'Performance data',B:'Acronyms and abbreviations',C:'Airport signs and markings'};
const CK=['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','A','B','C'];
const pdfOf=l=>{const[c,n]=l.split('-');return START[c]+ +n-1};
const labOf=n=>{let k='1';for(const c of CK)if(START[c]<=n)k=c;return k+'-'+(n-START[k]+1)};

/* ---------- state: one object, merged across devices ---------- */
const KEY='gale-ground-school-1'; /* first name of the app; kept so saved progress still loads */
const fresh=()=>({v:1,ep:0,days:{},les:{},srs:{},tests:{},fail:{},own:{},eq:{t:0},dr:{},rd:{},rp:{t:0},rest:{},earn:{},calls:{},gm:{},sky:{t:0},vis:{},mv:{},job:{d:'',p:{},paid:{}},ex:[],mc:0,hi:0,h:{n:G.HEARTS,t:now()},set:{t:0,goal:200,snd:1,hearts:1,open:0,txt:0}});
let S=fresh(), db=null, me=null, docRef=null, ready=false, remote='', busy=false, tmr=0;
const norm=o=>{const f=fresh();if(!o||typeof o!=='object')return f;const r={...f,...o};for(const k of['days','les','srs','tests','fail','own','eq','dr','rd','rp','rest','earn','calls','gm','sky','vis','mv','h','set'])r[k]={...f[k],...o[k]};
  if(!o.gm)for(const c in r.tests)if(r.tests[c]>=100&&r.calls[c]>=2)r.gm[c]=1; /* saves from before gold medals were kept on their own */
  r.job={...f.job,...o.job,p:{...o.job?.p},paid:{...o.job?.paid}};r.ex=Array.isArray(o.ex)?[...o.ex]:[];return r};
function merge(a,b){a=norm(a);b=norm(b);if(a.ep!==b.ep)return a.ep>b.ep?a:b;
  const r=norm(a);
  for(const k in b.days)r.days[k]=Math.max(r.days[k]||0,b.days[k]);
  for(const k in b.les){const x=r.les[k],y=b.les[k];r.les[k]=x?{n:Math.max(x.n,y.n),b:Math.max(x.b,y.b)}:y}
  for(const k in b.srs){const x=r.srs[k],y=b.srs[k];if(!x||y[2]>x[2])r.srs[k]=y}
  for(const k in b.tests)r.tests[k]=Math.max(r.tests[k]||0,b.tests[k]);
  for(const k in b.calls)r.calls[k]=Math.max(r.calls[k]||0,b.calls[k]);
  for(const k in b.vis)r.vis[k]=Math.max(r.vis[k]||0,b.vis[k]);for(const k in b.mv)r.mv[k]=Math.max(r.mv[k]||0,b.mv[k]);if(b.sky.t>r.sky.t)r.sky=b.sky; /* side trips: the stamps, and the trip you're on */
  for(const k in b.dr){const x=r.dr[k],y=b.dr[k];r.dr[k]=x?{n:Math.max(x.n,y.n),b:Math.max(x.b,y.b)}:y}
  for(const k in b.rd){const x=r.rd[k],y=b.rd[k];r.rd[k]=x?Object.fromEntries(['n','b','s','t'].map(f=>[f,Math.max(x[f]||0,y[f]||0)])):y}if(b.rp.t>r.rp.t)r.rp=b.rp;
  for(const k in b.fail)if(!r.fail[k]||b.fail[k].t>r.fail[k].t)r.fail[k]=b.fail[k];
  Object.assign(r.own,b.own);Object.assign(r.gm,b.gm);Object.assign(r.rest,b.rest);Object.assign(r.earn,b.earn);
  if(b.eq.t>r.eq.t)r.eq=b.eq;r.mc=Math.max(r.mc,b.mc);r.hi=r.hi||b.hi;
  if(b.job.d===r.job.d){for(const k in b.job.p)r.job.p[k]=Math.max(r.job.p[k]||0,b.job.p[k]);Object.assign(r.job.paid,b.job.paid)}else if(b.job.d>r.job.d)r.job=b.job;
  r.ex=[...r.ex,...b.ex.filter(e=>!r.ex.some(x=>x.t===e.t))].sort((x,y)=>x.t-y.t).slice(-30);
  if(b.h.t>r.h.t)r.h=b.h;if(b.set.t>r.set.t)r.set=b.set;return r}
let seen=null,noSave=0,told=0; /* seen: the save as this window last knew it. noSave: the phone won't let us save */
try{seen=localStorage.getItem(KEY);S=norm(JSON.parse(seen))}catch{}
/* the installed app and a browser tab share one save. If the other has saved since we last looked, add the two together, so neither wipes the other out */
function sync(){let j=null;try{j=localStorage.getItem(KEY)}catch{}if(!j||j===seen)return 0;seen=j;try{S=merge(S,JSON.parse(j));return 1}catch{return 0}}
function store(){sync();const j=JSON.stringify(S);try{localStorage.setItem(KEY,j);seen=j;noSave=0}catch(e){noSave=1;note(e)}}
function save(){store();clearTimeout(tmr);tmr=setTimeout(push,1200)}
const canon=o=>o&&typeof o==='object'?Array.isArray(o)?'['+o.map(canon)+']':'{'+Object.keys(o).sort().map(k=>k+':'+canon(o[k]))+'}':JSON.stringify(o);
async function push(){if(!docRef||!ready||busy)return;const j=canon(S);if(j===remote)return;busy=true;
  try{await docRef.set(JSON.parse(JSON.stringify(S)));remote=j}catch(e){console.warn('save failed',e)}
  busy=false;if(canon(S)!==remote){clearTimeout(tmr);tmr=setTimeout(push,4000)}}
async function connect(){try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;
  me=await u.id();if(!me)return;db=d;docRef=db.doc('data/users/'+me+'/progress');
  docRef.onSnapshot(s=>{if(s.metadata?.fromCache)return;ready=true;const r=s.exists?s.data():null;
    if(r){const m=merge(S,r);remote=canon(norm(r));if(canon(m)!==canon(S)){S=m;store();if(!L)draw(true)}}
    push()},e=>console.warn('sync',e))}catch(e){console.warn('sync off',e)}}

const today=()=>S.days[dk()]||0;
/* a rest day keeps a streak alive but doesn't add to it */
function streak(){let n=0,i=S.days[dk()]?0:1;for(;;i++){const k=back(i);if(S.days[k])n++;else if(!S.rest[k])return n}}
function best(){let b=0,run=0,p=null;for(const k of[...new Set([...Object.keys(S.days).filter(k=>S.days[k]),...Object.keys(S.rest)])].sort()){const t=Date.UTC(+k.slice(0,4),k.slice(5,7)-1,+k.slice(8));if(p===null||t-p!==DAY)run=0;if(S.days[k])run++;p=t;b=Math.max(b,run)}return b}
const restLeft=()=>Math.max(0,Object.keys(S.earn).length-Object.keys(S.rest).length);
/* one rest day for every 7 days of streak, two in hand at most, used by themselves when a day is missed */
function useRest(){const gap=[];let i=1;while(i<=2&&!S.days[back(i)]&&!S.rest[back(i)])gap.push(back(i++));if(!gap.length||gap.length>restLeft()||!S.days[back(i)]&&!S.rest[back(i)])return 0;
  for(const k of gap)S.rest[k]=1;if(streak()<3){for(const k of gap)delete S.rest[k];return 0}save();return gap.length}
function earnRest(notes){const st=streak();if(today()&&st%7===0&&!S.earn[dk()]&&restLeft()<2){S.earn[dk()]=1;notes.push(`${st} days straight. You've earned a rest day.`)}return st}
const addXP=x=>{const k=dk();S.days[k]=(S.days[k]||0)+x};
function hearts(){const h=S.h;h.t=Math.min(h.t,now());if(h.n<G.HEARTS){const g=Math.floor(Math.max(0,now()-h.t)/G.REGEN);if(g>0){h.n=Math.min(G.HEARTS,h.n+g);h.t=h.n>=G.HEARTS?now():h.t+g*G.REGEN}}return h.n}
function loseHeart(){const full=hearts()>=G.HEARTS;S.h.n=Math.max(0,S.h.n-1);if(full)S.h.t=now()}
/* A right answer only moves a question up a box when it's due. The one exception is box 1: putting a mistake right counts straight away.
   So "mastered" takes at least 13 days of spaced reviews, however many quizzes you do today. Reviews fall due at the start of the day. */
function srs(id,ok){if(!item(id))return;const r=S.srs[id],b=r?.[0]??1;if(ok&&r&&b>1&&r[1]>now())return;const n=ok?Math.min(5,b+1):1,d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+G.BOX[n]);S.srs[id]=[n,+d,now()]}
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
let D=[],U=[],W=[],ST={},IX=new Map(),LX=new Map(),tab='learn',lib='book',cat='plane',L=null;
const item=id=>IX.get(id)||(id[0]==='g'?vocab(id):null);
function vocab(id){const g=W.find(w=>w.i===id&&w.q);if(!g)return null;
  const twin=w=>w.v===id||g.v===w.i; /* means nearly the same, so it could be right too */
  const pool=shuf(W.filter(w=>w.q&&w.i!==id&&w.c===g.c&&!twin(w)));const more=pool.length<3?shuf(W.filter(w=>w.q&&w.i!==id&&!twin(w)&&!pool.includes(w))):[];
  const mask=new RegExp('\\b('+g.t.replace(/\(.*?\)/g,'').split(/[\s/-]+/).filter(x=>x.length>3).map(x=>x.replace(/[^\w]/g,'')).filter(Boolean).join('|')+')\\w*','gi');
  const d=g.t.replace(/\(.*?\)/g,'').split(/[\s/-]+/).some(x=>x.length>3)?g.d.replace(mask,'…'):g.d;
  return{k:'q',i:id,q:'Which word means this?',sub:d,a:g.t,w:[...pool,...more].slice(0,3).map(w=>w.t),s:g.t+': '+g.d,gl:1}}
const uOf=c=>U.find(u=>u.c===c);
const doneL=id=>!!S.les[id];
const openL=(u,i)=>S.set.open||i===0||doneL(u.l[i-1].id)||doneL(u.l[i].id);
/* what to do next: the first leg not flown, or the delivery once every leg of a run is done */
function here(){for(let k=0;k<U.length;k++){const u=U[k],n=u.l.find(l=>!doneL(l.id));if(n)return{n,k,u};if(!S.tests[u.c])return{n:null,k,u,dl:1}}return{n:null,k:U.length}}
const owes=c=>{const f=S.fail[c];return f&&!f.ok?f.q.filter(item):[]}; /* questions to go over before another try */

/* ---------- gold, the hangar and daily jobs ---------- */
const spent=()=>Object.keys(S.own).reduce((a,k)=>a+HANGAR.price(k),0),gold=()=>Math.max(0,total()-spent());
const eq=()=>{const o={...HANGAR.FREE};for(const k in o){const v=S.eq[k];if(v&&HANGAR.CAT[k][1][v]&&S.own[k+':'+v])o[k]=v}o.plane=SKY.plane;o.fit=SKY.fit;o.n=SKY.name;return o}; /* the plane is whichever one you've got to on side trips */
const lookOf=e=>({hat:e.hat,shades:HANGAR.SHADES[e.shades].c,jacket:HANGAR.JACKET[e.jacket].c}),dress=()=>ART.wear(lookOf(eq()));
const JOB={leg:['Fly a leg',1],clean:['Fly a leg without a mistake',1],right:['Get 25 questions right first time',25],combo:['Get 8 right in a row',8],rev:['Finish a review',1],drill:['Finish a hands-on challenge or a radio flight',1],words:['Practise 10 words',1]};
function jobs(){const d=dk();if(S.job.d!==d)S.job={d,p:{},paid:{}};let h=7;for(const c of d)h=(h*31+c.charCodeAt(0))%9973;return[['leg','clean'][h%2],['right','combo'][(h>>1)%2],['rev','drill','words'][h%3]]}
const JP=30,JALL=50;
/* counts towards today's jobs and pays for any that are done. Returns lines for the end screen. */
function work(k){const out=[],js=jobs(),p=S.job.p;for(const j in k)p[j]=j==='combo'?Math.max(p[j]||0,k[j]):(p[j]||0)+k[j];
  for(const j of js)if((p[j]||0)>=JOB[j][1]&&!S.job.paid[j]){S.job.paid[j]=1;addXP(JP);out.push(`Job done: ${JOB[j][0].toLowerCase()}. +${JP} gold`)}
  if(js.every(j=>S.job.paid[j])&&!S.job.paid.all){S.job.paid.all=1;addXP(JALL);out.push(`All three jobs done. +${JALL} gold`)}const n=SKY.news();if(n)out.push(n);return out}
const medal=c=>{const a=S.tests[c];return!a?0:S.gm[c]?3:a<90?1:2},MEDAL=['','Bronze','Silver','Gold'],MC=['','#c98a4b','#cfd6de','#ffc25a'];
const PATCH=[['plane','First flight','Fly a leg',()=>Object.values(S.les).some(l=>l.n>0)],['crate','Special delivery','Deliver a cargo',()=>Object.keys(S.tests).length>0],['star','Spotless','Fly a leg without a mistake',()=>Object.values(S.les).some(l=>l.b===100)],['star','Steady hands','Fly 25 legs without a mistake',()=>Object.values(S.les).filter(l=>l.b===100).length>=25],['flame','On a roll','Get 15 right in a row',()=>S.mc>=15],['flame','Seven days','Keep a 7 day streak',()=>best()>=7],['flame','A month of it','Keep a 30 day streak',()=>best()>=30],['hand','Hands-on','Get 3 stars in a challenge',()=>Object.values(S.dr).some(d=>d.b===3)],['hand','Good on the tools','Get 3 stars in every challenge',()=>Object.keys(DRILLS).every(k=>S.dr[k]?.b===3)],
  ['mic','Loud and clear','Pass a flight on the radio',()=>Object.values(S.rd).some(r=>r.b>0)],['tower','Readability five','Pass every radio flight at real speed',()=>Object.keys(RADIO.F).every(f=>S.rd[f]?.b>1)],['me','Cool head','Make two good calls on 8 deliveries',()=>Object.values(S.calls).filter(n=>n>=2).length>=8],['loop','It stuck','Master 100 questions',()=>Object.values(S.srs).filter(r=>r[0]>=5).length>=100],['clock','Exam ready','Score 80% in a 50 question practice exam',()=>S.ex.some(e=>e.n>=50&&e.s>=80)],['hangar','House proud','Buy something for the hangar',()=>Object.keys(S.own).some(k=>k.startsWith('decor:'))],['stamp','First stamp','Land a side trip',()=>Object.keys(S.vis).length>0],['stamp','Frequent flyer','Land at 25 capitals',()=>Object.keys(S.vis).length>=25],['map','Dead reckoning','Find 10 capitals first go',()=>Object.values(S.vis).filter(v=>v>1).length>=10],['prop','Trading up','Sell a plane and buy the next',()=>SKY.mine()>0],['path','Halfway home','Deliver 9 cargoes',()=>Object.keys(S.tests).length>=9],['path','Right round the world','Deliver all 17 cargoes',()=>U.length>0&&U.every(u=>S.tests[u.c])],['medal','Gilded vault','Win 17 gold medals',()=>U.length>0&&U.every(u=>medal(u.c)===3)]];
const patches=()=>PATCH.filter(p=>p[3]()).map(p=>p[1]);

/* ---------- screens ---------- */
const TABS=[['learn','Learn','path'],['review','Practise','loop'],['hangar','Hangar','hangar'],['lib','Library','book'],['me','Me','me']];
const total=()=>Object.values(S.days).reduce((a,b)=>a+b,0);
const rank=()=>{const t=total();let i=0;const n=Object.keys(S.tests).length;while(RANK[i+1]&&t>=RANK[i+1][0]&&n>=RANK[i+1][2])i++;return i};
function hud(){const s=streak(),h=hearts();$('#hud').innerHTML=`<button data-go="me" aria-label="${s} day streak">${ic('flame')}${s}</button><button data-go="hangar" aria-label="${gold()} gold to spend">${ic('gold')}${gold().toLocaleString()}</button><span class="sp"></span>${S.set.hearts?`<button data-a="hearts" aria-label="${h} cargo left">${ic('crate')}${h}</button>`:''}<button data-a="units" aria-label="All runs">${ic('list')}Runs</button>`;
  const n=due().length;$('#nav').innerHTML=TABS.map(([k,t,i])=>`<button data-go="${k}" ${tab===k||tab==='radio'&&k==='review'?'aria-current="page"':''}>${ic(i)}${t}${k==='review'&&n?`<b>${n>99?'99+':n}</b>`:''}</button>`).join('')}
let drawn='';
function draw(keep){try{show(keep)}catch(e){note(e);MEND();console.error(e);$('#view').innerHTML='<div class="pg"><h1>This page won\'t open</h1><p>That\'s our fault, not yours. The rest of the app should still work.</p><button class="btn" data-a="again">Try again</button><button class="btn alt" data-a="report">Tell us what happened</button></div>'}}
function show(keep){drawn=dk();dress();hud();const v=$('#view'),y=v.scrollTop;v.innerHTML=({learn:vLearn,review:vReview,radio:T.view,hangar:vHangar,lib:vLib,me:vMe})[tab]();if(tab==='lib'&&lib==='words')words('');if(tab==='learn'){tracks();globe()}v.scrollTop=keep?y:0}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

const flown=u=>u.l.filter(l=>doneL(l.id)).length;
const from=k=>k?RUN[U[k-1].c]:HOME;
const trip=()=>{const{k,u}=here();return{stops:[HOME,...U.map(x=>RUN[x.c])],done:U.map(x=>!!S.tests[x.c]),at:k,f:u?flown(u)/u.l.length:1,paint:HANGAR.PAINT[eq().paint].a,side:SKY.side(),park:SKY.park()}};
function globe(){if(!$('#atlas'))Globe.mount($('#globe'),trip(),{tap:SKY.atlas}).catch(note)}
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
function coreOn(){return navigator.serviceWorker.register('sw.js').then(r=>{reg=r;r.addEventListener('updatefound',()=>follow(r.installing));follow(r.installing);swap(r.waiting);look();navigator.serviceWorker.ready.then(()=>{if(!O.core){O.core=1;offPaint()}if(ALONE&&r.periodicSync)waking().then(hush,e=>{asleep=1;note(e)})})}).catch(e=>console.warn('offline off',e))}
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

/* ---------- new versions ----------
   A phone can keep the app alive for days, so look for a new version each time someone comes back to it, not just when it starts.
   One that lands as the app opens, or while the opening screen's sitting there, is shown straight away. Otherwise you're asked, because you might be halfway through something.
   The line at the top of the opening screen says which version this is and how the next one's going, so nobody has to guess. */
let reg=null,ver='',newer=0,looked=0,touched=0,getting='',coming=[];const opened=now();
const look=()=>{if(!reg||!navigator.serviceWorker.controller||!navigator.onLine||now()-looked<15e3)return;looked=now();reg.update().catch(()=>{})};
const verLine=()=>{const n=coming.at(-1);return `version: ${VERSION}${{get:`, getting ${n||'a new one'}`,ready:`, ${n||'a new one'} ready`,fail:`, ${n||'update'} failed`}[getting]||''}`},verPaint=()=>{for(const e of $$('.ver'))e.textContent=verLine()};
async function version(){try{const l=(await caches.keys()).map(k=>+/^brumby-core-(\d+)$/.exec(k)?.[1]).filter(Boolean).sort((a,b)=>a-b);ver=l[0]||'';coming=l.filter(n=>n>VERSION)}catch{}verPaint()}
/* follows a new version while it downloads. If it doesn't finish, what's saved is kept, and it tries again by itself */
/* now and then the phone has the new version ready and doesn't swap it in until the old one nods off, which takes half a minute. Asking again does it */
const swap=(w,n=9)=>{if(w?.state==='installed'&&n){w.postMessage('swap');setTimeout(swap,2e3,w,n-1)}};
function follow(w){if(!w||!navigator.serviceWorker.controller)return;getting='get';version();setTimeout(version,600);w.addEventListener('statechange',()=>{if(w.state==='installed')setTimeout(swap,1e3,w);if(w.state!=='redundant'||newer||reg.installing)return;getting='fail';version().then(()=>{if(tab==='me'&&!L)draw(true)});setTimeout(look,3e4)})}
const strip=on=>{$('#new').innerHTML=on?`<button data-a="restart">New version ready. <u>Restart</u></button><button data-a="later" aria-label="Later">${ic('x')}</button>`:'';$('#new').classList.toggle('on',!!on)};
function landed(){newer=1;getting='ready';version();const idle=tab==='learn'&&now()-touched>5e3&&$('#view').scrollTop<40;if((now()-opened<15e3||idle)&&!L&&!$('#sheet').classList.contains('on')&&!$('#page').classList.contains('on'))location.reload();else strip(1)}

/* ---------- backups ----------
   Progress lives on one phone. BK remembers the last backup, OLD keeps what "Start over" cleared for 30 days. */
const BK='brumby-backup',OLD='brumby-before',KEEP=30,NUDGE=15;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put=(k,v)=>{try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k);return 1}catch{return 0}};
const legs=()=>Object.keys(S.les).length,before=()=>{const o=get(OLD);return o?.s&&now()-o.t<KEEP*DAY?o:null};
const ago=k=>{const n=Math.round((Date.parse(dk())-Date.parse(k))/DAY);return n<1?'today':n===1?'yesterday':n+' days ago'};
const onDay=t=>new Date(t).toLocaleDateString('en-AU',{day:'numeric',month:'long'});
/* hand over a file: the phone's share sheet if it takes files, or a download. Returns 0 if they changed their mind */
async function give(name,type,text){const f=new File([text],name,{type});try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return 1}}catch(e){if(e?.name==='AbortError')return 0}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return 1}
const saveBox=()=>noSave&&!docRef?`<div class="box warn"><h2>Your progress isn't saving</h2><p>This phone won't let the app save. It may be out of space, or this may be a private window. Copy your progress code before you close the app, or you'll lose it.</p><button class="btn" data-a="copy">Copy my progress code</button></div>`:'';
const backBox=()=>!IN_CLAUDE&&!noSave&&legs()-(get(BK)?.n||0)>=NUDGE?`<div class="box" style="margin:12px 14px 0"><h2>Back up your progress</h2><p>${get(BK)?.d?`You've flown ${plural(legs()-get(BK).n,'leg')} since your last backup.`:`You've flown ${plural(legs(),'leg')}, and they're only on this phone.`} Save a file somewhere else, in case you lose it.</p><button class="btn alt" data-a="backup">Save a backup</button><button class="lnk" data-a="nobackup">Not now</button></div>`:'';

/* ---------- reminders ----------
   sw.js sends them, when the phone wakes it. This side asks permission, keeps the settings and leaves it a note. They're about this phone, so they aren't part of the save. */
const BELL='brumby-bell',bell=()=>({on:0,from:'21:00',to:'07:00',...get(BELL)});let asleep=0; /* the phone won't wake the app */
const waking=()=>reg.periodicSync.register('day',{minInterval:432e5});
const bellState=()=>!canSW||asleep||!('Notification'in window&&'PeriodicSyncManager'in window)?'no':!ALONE?'install':Notification.permission==='denied'?'blocked':Notification.permission==='granted'&&bell().on?'on':'ask';
async function jot(){if(!canSW||!D.length||!get(BELL))return;try{const t=today();await(await caches.open(BELL)).put('note',new Response(JSON.stringify({...bell(),seen:dk(),day:t?dk():'',run:streak(),upto:t?dk():back(1),rest:restLeft(),all:here().u?0:1,due:Object.keys(S.srs).filter(item).map(i=>S.srs[i][1])})))}catch(e){note(e)}}
const hush=()=>{reg?.getNotifications?.().then(l=>l.forEach(n=>n.close())).catch(note)}; /* they're here now, so take the reminder down */
const bellBox=()=>{const s=bellState(),b=bell();return `<div class="box"><h2>Daily reminder</h2>${s==='on'||s==='ask'?`<button class="sw" role="switch" aria-checked="${s==='on'}" data-a="bell"><span>Remind me to fly</span><i></i></button><p>On a day you haven't flown, you'll get one nudge at most. Your phone picks when, and might skip a day.${s==='on'?' It stays quiet during these hours.':''}</p>${s==='on'?`<label class="tm"><span>Quiet from</span><input type="time" data-q="from" value="${b.from}" required></label><label class="tm"><span>Until</span><input type="time" data-q="to" value="${b.to}" required></label><button class="btn alt" data-a="ding">Send me a test</button>`:''}`:
  `<p>${{install:'Put the game on your phone first. Then it can remind you by itself.',blocked:'Notifications are turned off for the game. In your phone\'s Settings, find Brumby\'s Run under Apps, open Notifications and turn them on.',no:'This phone or browser won\'t let the game remind you by itself, but your calendar can.'}[s]}</p>`}
<p><b>Want it at a set time?</b> Put a repeating reminder in your calendar.</p><label class="tm"><span>Remind me at</span><input type="time" id="rt" value="19:00" required></label><button class="btn alt" data-a="gcal">Add to Google Calendar</button><button class="btn alt" data-a="ics">Use another calendar</button></div>`};
const bellAsk=()=>bellState()==='ask'&&!get(BELL)&&streak()>1?`<div class="box" style="margin:12px 14px 0"><h2>Keep your streak going</h2><p>Want a nudge on days you haven't flown?</p><button class="btn alt" data-a="bell">Turn on reminders</button><button class="lnk" data-a="nobell">No thanks</button></div>`:'';

/* the other way: a reminder kept by the phone's own calendar */
function daily(at){const[h,m]=at.split(':').map(Number),d=new Date();d.setHours(h,m,0,0);if(+d<=now())d.setDate(d.getDate()+1);const p=n=>String(n).padStart(2,'0'),f=x=>`${dk(x).replace(/-/g,'')}T${p(x.getHours())}${p(x.getMinutes())}00`;
  return{from:f(d),to:f(new Date(+d+6e5)),url:location.origin+location.pathname,t:"Fly a leg with Brumby"}}

function vLearn(){const g=S.set.goal,t=today(),{n,k,u,dl}=here(),at=k,r=u&&RUN[u.c],fr=u&&from(k),ready=ALONE?O.core&&O.have.length===CK.length:noAsk||IN_CLAUDE,flew=D.some(l=>doneL(l.id)),pre=`<div class="pre">${ALONE?offBox():installBox()}</div>`; /* installing comes first until you've flown a leg, then it moves down */
return `<div class="hero"><canvas id="globe" aria-label="Globe showing your route and the world's capital cities"></canvas><h1 class="wm">Brumby's<br>Run</h1><small class="ver">${verLine()}</small>${runner(u?'idle':'happy','bust')}<button class="xp" data-a="atlas">${ic('zoom')}Explore</button></div>${saveBox()&&`<div class="pre">${saveBox()}</div>`}${ready||flew?'':pre}
<div class="mis">${u?`<div class="mt">${asset(r[3])}<div><small>Run ${k+1} of ${U.length}: ${esc(fr[0])} to ${esc(r[0])}</small><h2>${esc(r[4])}</h2></div></div><p>"${esc(r[5])}"</p>${dl?`<button class="btn" data-a="test" data-c="${u.c}">${ic(owes(u.c).length?'loop':'crate')}${owes(u.c).length?'Get ready for another try':'Deliver the cargo'}</button>`:`<button class="btn" data-a="node" data-l="${n.id}">${ic('plane')}${flown(u)||k?'Fly the next leg':'Fly the first leg'}</button>`}`:`<h2>Every run delivered</h2><p>"Right round the world. Not bad for a rookie." ${U.every(u=>medal(u.c)===3)?'And a vault full of gold medals.':`You have ${U.filter(u=>medal(u.c)===3).length} of ${U.length} gold medals. Deliver a cargo again to win the rest.`}</p><button class="btn" data-a="exam">${ic('clock')}Take a practice exam</button>`}${due().length>=5?`<button class="btn alt" data-a="due">${ic('loop')}Review ${Math.min(12,due().length)} questions</button>`:''}
<div class="day"><span>${t>=g?'Daily goal done':`Today: ${t} of ${g} gold`}</span><div class="bar"><i style="width:${Math.min(100,t/g*100)}%"></i></div></div></div>${flew?SKY.card():''}${jobBox()}<div style="margin:12px 14px 0">${T.row()}</div>${backBox()||bellAsk()}${!ready&&flew?pre:''}${ready&&ALONE?offBox('margin:12px 14px 0'):''}
${U.map((u,k)=>{const[c,d]=COL[k%5],r=RUN[u.c],nx=n,got=S.tests[u.c];
return `<section class="unit" id="u${u.c}" style="--uc:${c};--ud:${d}"><div class="uh"><div><h2>${k+1}. ${esc(u.u)}</h2><p>${esc(r[4])} to ${esc(r[0])}. ${flown(u)} of ${u.l.length} legs flown</p>${u.us?'<span class="us">American rules, with Australian notes</span>':''}</div><button data-a="read" data-c="${u.c}" aria-label="Read handbook chapter ${u.c}">${ic('book')}</button></div>
<div class="path"><svg aria-hidden="true"></svg>${u.l.map((l,i)=>{const o=openL(u,i),dn=doneL(l.id),cur=nx&&nx.id===l.id;
return `<div class="nd ${dn?'done':''} ${o?'':'lock'} ${cur?'now':''}" style="--x:${Math.round(Math.sin(i*1.05+k)*78)}px">${cur?'<div class="go">Next leg</div>':''}<button data-a="node" data-l="${l.id}" aria-label="${esc(l.t)}${dn?', done':o?'':', locked'}">${ic(dn?'tick':o?(cur?'plane':'star'):'lock')}</button><span>${esc(l.t)}</span></div>`}).join('')}
<div class="nd drop ${dl&&k===at?'now':''}" style="--x:0px">${dl&&k===at?'<div class="go">Deliver</div>':''}<button data-a="test" data-c="${u.c}" aria-label="Deliver the cargo: unit test">${asset(r[3],!got)}</button><span>${got?`${MEDAL[medal(u.c)]} medal, ${got}%`:'Deliver the cargo'}</span></div></div></section>`}).join('')}<div style="height:30px"></div>`}
function tracks(){for(const p of $$('.path')){const s=p.querySelector('svg'),b=p.getBoundingClientRect(),pt=[...p.querySelectorAll('.nd>button')].map(n=>{const r=n.getBoundingClientRect();return[r.left-b.left+r.width/2,r.top-b.top+r.height/2]});if(!pt.length)continue;
  let d='M'+pt[0];for(let i=1;i<pt.length;i++){const[a,c]=pt[i-1],[e,f]=pt[i],m=(c+f)/2;d+=`C${a} ${m} ${e} ${m} ${e} ${f}`}
  s.innerHTML=`<path d="${d}" fill="none" style="stroke:var(--track)" stroke-width="4" stroke-dasharray="12 12" stroke-linecap="round"/>`}}

const jobBox=()=>{const js=jobs();return `<div class="box jobs"><h2>Today's jobs</h2>${js.map(j=>{const t=JOB[j][1],p=Math.min(t,S.job.p[j]||0),d=S.job.paid[j];return `<div class="${d?'on':''}">${ic(d?'tick':'crate')}<span>${JOB[j][0]}${t>1&&!d?` (${p} of ${t})`:''}</span><b>${d?'Paid':'+'+JP}</b></div>`}).join('')}<p>${S.job.paid.all?'All done. New ones tomorrow.':`Do all three for another ${JALL} gold.`}</p></div>`};
const stars=n=>`<span class="st" role="img" aria-label="${plural(n,'star')} out of 3">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}">${ic('star')}</i>`).join('')}</span>`;

function vReview(){const d=due(),all=Object.keys(S.srs).filter(item),weak=all.filter(i=>S.srs[i][0]===1),ms=all.filter(i=>S.srs[i][0]>=5).length,ex=S.ex.length?Math.max(...S.ex.map(e=>e.s)):0;
return `<div class="pg"><h1>Practise</h1>${T.card()}<div class="say">${runner(d.length?'idle':'happy')}<div>${!all.length?'Fly a leg first. Then I\'ll throw questions back at you, right before you forget them.':d.length?`${plural(d.length,'question')} to go over. Boring? Maybe. But it\'s how it sticks.`:'All squared away. Come back tomorrow, or get your hands on something below.'}</div></div>
<button class="btn" data-a="due" ${d.length?'':'disabled'}>${d.length?`Review ${Math.min(12,d.length)} now`:'Nothing due yet'}</button>
<button class="btn alt" data-a="weak" ${weak.length?'':'disabled'}>Fix my mistakes (${weak.length})</button>
<button class="btn alt" data-a="quiz" ${all.length?'':'disabled'}>Quick quiz on what I've learnt</button>
<h2 class="sec">Hands-on</h2><div class="dgrid">${Object.entries(DRILLS).map(([k,x])=>`<button data-a="drill" data-g="${k}" style="--uc:${COL[U.findIndex(u=>u.c===x.c)%5]?.[0]||COL[0][0]}"><b>${x.t}</b><small>${x.d}</small>${stars(S.dr[k]?.b||0)}</button>`).join('')}</div>
<div class="box"><h2>Practice exam</h2><p>Mixed questions, a clock, and no answers until the end. Then you'll see which topics need work.${ex?` Your best is <b>${ex}%</b>.`:''}</p><button class="btn alt" data-a="exam">${ic('clock')}Set one up</button></div>
${IN_CLAUDE?'':`<div class="box"><h2>Challenge a mate</h2><p>Answer 10 questions, then send the same 10 to a mate and see who does better. No account needed.</p><button class="btn alt" data-a="mate">${ic('share')}Start a challenge</button></div>`}
<div class="big"><div><b>${all.length}</b><small>seen</small></div><div><b>${weak.length}</b><small>shaky</small></div><div><b>${ms}</b><small>mastered</small></div></div>
<div class="box"><h2>How review works</h2><p>Get a question right and it comes back after 2 days, then 4, 7 and 14. Get it wrong and you'll see it again tomorrow. Extra quizzes are good practice, but a question only moves up when it's due. That's what makes it last.</p></div></div>`}

function vHangar(){const e=eq(),mine=SKY.TABS.some(t=>t[0]===cat),list=mine?{}:HANGAR.CAT[cat][1];
  const show=(k,v)=>k==='paint'?MODELS.side(e.plane,v,e.fit):k==='decor'?`<svg class="dc" viewBox="${{swag:'20 172 76 30',esky:'88 156 56 46',sock:'306 86 66 60',dog:'240 136 80 64',jukebox:'0 106 58 94',neon:'136 16 118 48',ute:'288 144 96 60'}[v]}" aria-hidden="true">${HANGAR.DECOR[v].s}</svg>`:runner('idle','b',lookOf({...e,[k]:v}));
return `<div class="pg"><h1>Hangar</h1>${HANGAR.scene(e,S.own,runner('happy','hb'))}<div class="purse">${ic('gold')}<b>${gold().toLocaleString()}</b><span>gold to spend. Spending never lowers your rank.</span></div>
<div class="tabs" role="group" aria-label="What to look at">${[...SKY.TABS,...Object.entries(HANGAR.CAT).map(([k,c])=>[k,c[0]])].map(([k,t])=>`<button data-a="cat" data-k="${k}" aria-pressed="${k===cat}">${t}</button>`).join('')}</div>
${mine?SKY.hangar(cat):`<div class="shop">${Object.entries(list).map(([v,x])=>{const id=cat+':'+v,own=!x.p||S.own[id],on=cat==='decor'?own:e[cat]===v;return `<button data-a="buy" data-k="${cat}" data-v="${v}" class="${on?'on':''} ${own?'own':''}">${show(cat,v)}<b>${x.n}</b><small>${on?(cat==='decor'?'In the hangar':'In use'):own?'Yours. Tap to use':ic('gold')+x.p.toLocaleString()}</small></button>`}).join('')}</div>
<p style="color:var(--soft);font-size:15px">It's all for looks. Nothing here makes the questions easier.</p>`}</div>`}

const vLib=()=>`<div class="pg" style="padding-bottom:0"><div class="seg"><button data-a="lib" data-k="book" aria-pressed="${lib==='book'}">Handbook</button><button data-a="lib" data-k="words" aria-pressed="${lib==='words'}">Words</button></div></div>`+(lib==='words'?vWords():vBook());

function vWords(){const q=W.filter(w=>w.q),k=q.filter(w=>S.srs[w.i]?.[0]>=3).length;
return `<div class="pg"><h1>Words</h1><button class="btn" data-a="vocab" >Practise 10 words</button><p style="color:var(--soft)">${k} of ${q.length} practice words learnt. These are the American handbook's words, so airspace, charts and weather services can be different in Australia.</p><input type="search" id="wq" placeholder="Search ${W.length} terms" aria-label="Search the glossary" autocomplete="off"><div id="wl"></div></div>`}
/* the handbook is American, so a search for an Australian spelling finds the American one too. Spaces and hyphens don't matter */
const US=[[/aeroplane/g,'airplane'],[/aerofoil/g,'airfoil'],[/manoeuv(r(e(?!d))?)?/g,'maneuver'],[/(cent|met|lit|fib)re/g,'$1er'],[/(col|vap)our/g,'$1or'],[/tyre/g,'tire'],[/carburett/g,'carburet'],[/is(?=e|ing|ation)/g,'iz'],[/(licen|defen)ce/g,'$1se'],[/aluminium/g,'aluminum'],[/analogue/g,'analog'],[/judgement/g,'judgment'],[/plough/g,'plow'],[/undercarriage/g,'landing gear']];
function words(s){s=s.trim().toLowerCase();const fold=t=>t.toLowerCase().replace(/[\s\u2013\u2014-]+/g,''),us=fold(US.reduce((t,[a,b])=>t.replace(a,b),s)),at=t=>{const i=t.toLowerCase().indexOf(s);return i>=0||us.length<4?i:fold(t).indexOf(us)};
  const r=s?W.filter(w=>at(w.t)>=0).sort((a,b)=>at(a.t)-at(b.t)).concat(s.length>3?W.filter(w=>at(w.t)<0&&at(w.d)>=0):[]):W;
  $('#wl').innerHTML=r.slice(0,s?60:40).map(w=>`<div class="gl"><b>${esc(w.t)}</b><p>${esc(w.d)}</p></div>`).join('')+(r.length>(s?60:40)?`<p style="padding:14px 0;color:var(--soft)">Search to find the other ${r.length-(s?60:40)}.</p>`:r.length?'':'<p style="padding:14px 0">No match. Try a shorter word, or just the start of it.</p>')}

function vBook(){return `<div class="pg"><h1>Handbook</h1><p style="color:var(--soft)">The real pages, to read alongside your lessons.</p>${offBox()}${CK.map((c,i)=>`<button class="row" data-a="read" data-c="${c}" style="--uc:${COL[i%5][0]}"><i>${c}</i><div><b>${CH[c]}</b><small>${plural(START[CK[i+1]||'end']-START[c],'page')}${[1,13,14,15].includes(+c)?', American rules':''}</small></div>${ic('r')}</button>`).join('')}
<p style="color:var(--soft);font-size:14px">Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, from the US Federal Aviation Administration. Brumby is made up. This app isn't made by the FAA or CASA.</p></div>`}

function vMe(){const s=streak(),d=Array.from({length:7},(_,i)=>back(6-i)),mx=Math.max(S.set.goal,...d.map(k=>S.days[k]||0)),tot=total(),nl=D.filter(l=>doneL(l.id)).length,r=rank(),nr=RANK[r+1],nt=Object.keys(S.tests).length,got=patches();
const wd=k=>'SMTWTFS'[new Date(k+'T12:00').getDay()],first=new Date(back(27)+'T12:00').getDay();
const sw=(k,t)=>`<button class="sw" role="switch" aria-checked="${!!S.set[k]}" data-a="set" data-k="${k}"><span>${t}</span><i></i></button>`;
return `<div class="pg">${saveBox()}<div class="rk">${runner('idle')}<div><small>Rank</small><h1>${RANK[r][1]}</h1>${nr?`<div class="bar"><i style="width:${Math.min(100,(tot-RANK[r][0])/(nr[0]-RANK[r][0])*100)}%"></i></div><p>${[tot<nr[0]?`Earn ${(nr[0]-tot).toLocaleString()} more gold`:'',nt<nr[2]?`${tot<nr[0]?'d':'D'}eliver ${plural(nr[2]-nt,'more cargo').replace(/cargos$/,'cargoes')}`:''].filter(Boolean).join(' and ')} to reach ${nr[1]}.</p>`:'<p>Top of the tree.</p>'}</div></div>
<div class="big"><div><b>${s}</b><small>day streak</small></div><div><b>${best()}</b><small>best streak</small></div><div><b>${nl}</b><small>of ${D.length} legs</small></div></div>
<p class="rest">${ic('swag')}<span><b>${plural(restLeft(),'rest day')} in hand.</b> You earn one for every 7 days of streak, up to two. If you miss a day, it's used for you.</span></p>
${installBox(1)}${offBox()}<div class="box"><h2>The vault</h2><p>${Object.keys(S.tests).length} of ${U.length} cargoes delivered. 80% wins bronze and 90% wins silver. For gold, get 100% and make two good calls in the same delivery.</p><div class="vault">${U.map(u=>{const k=RUN[u.c],on=S.tests[u.c];return `<div class="${on?'on':''}">${asset(k[3],!on)}${on?`<em style="color:${MC[medal(u.c)]}" title="${MEDAL[medal(u.c)]} medal">${ic('medal')}</em>`:''}<span>${esc(k[4])}${on?`<span class="vh">, ${MEDAL[medal(u.c)].toLowerCase()} medal</span>`:''}</span></div>`}).join('')}</div></div>
<div class="box"><h2>Patches</h2><p>${got.length} of ${PATCH.length} earned.</p><div class="pat">${PATCH.map(p=>`<div class="${got.includes(p[1])?'on':''}"><i>${ic(p[0])}</i><b>${p[1]}</b><small>${p[2]}</small></div>`).join('')}</div></div>
<div class="box"><h2>This week</h2><div class="bars">${d.map(k=>`<div><span>${S.days[k]||''}</span><i style="height:${(S.days[k]||0)/mx*78}px"></i><span>${wd(k)}</span></div>`).join('')}</div></div>
<div class="box"><h2>Last four weeks</h2><div class="cal">${'<span></span>'.repeat(first)}${Array.from({length:28},(_,i)=>back(27-i)).map(k=>`<i class="${S.days[k]?'on':S.rest[k]?'rs':''} ${k===dk()?'td':''}">${+k.slice(8)}</i>`).join('')}</div></div>
<div class="box"><h2>Daily goal</h2><div class="seg">${[100,200,400].map(g=>`<button data-a="goal" data-g="${g}" aria-pressed="${S.set.goal===g}">${g}</button>`).join('')}</div><p>A clean leg is worth about 80 gold.</p></div>
${IN_CLAUDE?'':bellBox()}
<div class="box"><h2>Settings</h2>${sw('snd','Sounds')}${sw('hearts','Cargo damage (mistakes cost you)')}${sw('open','Unlock every leg')}</div>
<div class="box"><h2>Back up or move your progress</h2><p>${IN_CLAUDE?'Copy a code here, then load it in the app on your phone.':`Your progress is only on this phone. Save a backup now and then, or to move to a new phone. <b>${get(BK)?.d?`Last backup: ${ago(get(BK).d)}.`:'Not backed up yet.'}</b>`}</p>${IN_CLAUDE?'':'<button class="btn alt" data-a="backup">Save a backup file</button>'}<button class="btn alt" data-a="copy">Copy my progress code</button><button class="btn alt" data-a="load">Load a backup or code</button></div>
<div class="box"><h2>Something not right?</h2><p>If a question looks wrong or the app plays up, let us know.</p><button class="btn alt" data-a="report">Report a problem</button></div>
${ver?`<div class="box"><h2>App updates</h2><p>You have version ${VERSION}. New versions arrive by themselves when there's a signal, and your progress stays put.</p>${getting==='fail'?`<p><b>${coming.length?`Version ${coming.at(-1)}`:'The new version'} didn't finish downloading.</b> What's saved is kept. Check your connection, then try again.</p>`:''}<button class="btn alt" data-a="update">Check for an update</button></div>`:''}
${SUPPORT?`<a class="btn alt" href="${esc(SUPPORT)}" target="_blank" rel="noopener">Shout Brumby a cold drink</a>`:''}${before()?`<div class="box"><h2>Your old progress</h2><p>You started over on ${onDay(before().t)}. What you had before is kept until ${onDay(before().t+KEEP*DAY)}.</p><button class="btn alt" data-a="unwipe">Bring it back</button></div>`:''}<button class="btn alt" data-a="reset" style="color:var(--no)">Start over</button></div>`}
async function squash(t){const s=new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'));const b=new Uint8Array(await new Response(s).arrayBuffer());let o='';for(const c of b)o+=String.fromCharCode(c);return 'BR1.'+btoa(o)}
async function unsquash(c){c=c.trim();if(!c.startsWith('BR1.'))throw Error('code');const b=Uint8Array.from(atob(c.slice(4).replace(/\s/g,'')),x=>x.charCodeAt(0));return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text())}

/* ---------- lesson player ---------- */
function start(kind,items,o={}){if(!items.length)return;
  L={kind,q:items.map(x=>x.id?x:prep(x)),n:items.length,done:0,seen:{},miss:[],dec:[],combo:0,mx:0,xp:0,right:0,graded:0,...o};dress();snd('tap');$('#lesson').classList.add('on');fly();step()}
const fly=()=>{const e=eq(),h=here();Flight.open({c:+(L.c||LX.get(L.id)?.c||h.u?.c||15),plane:e.plane,paint:e.paint,fit:SKY.aloft,at:L.done/L.n})};
function prep(x){const y={...x};if(x.k==='q'||x.k==='f')y.o=shuf([x.a,...x.w]);if(x.k==='m'){y.lx=shuf(x.m.map((_,i)=>i));y.rx=shuf(x.m.map((_,i)=>i))}if(x.k==='o'){do y.o=shuf(x.n);while(y.o.join()===x.n.join())}if(x.k==='d')y.o=shuf(x.o);
  if(x.k==='h')return{k:'h',g:x.g,i:x.i,p:DRILLS[x.g].p,...DRILLS[x.g].make()};return y}
let cur=null,pick=null,mt=null;
function step(){if(L.kind==='radio')return T.step();cur=L.q[0];pick=cur?.k==='o'?[]:cur?.m==='load'?cur.w4.map(()=>-1):cur?.m==='slide'?cur.v:null;mt={a:null,ok:[],bad:0};if(!cur)return finish();
  const needHeart=S.set.hearts&&L.kind==='lesson'&&cur.k!=='t';if(needHeart&&hearts()<=0)return noHearts();
  paint()}
const left=()=>{const s=Math.max(0,Math.ceil((L.end-now())/1000));return `${s/60|0}:${String(s%60).padStart(2,'0')}`};
let clk=0;const tick=()=>{clearInterval(clk);clk=setInterval(()=>{if(L?.kind!=='exam'||L.over)return clearInterval(clk);if(now()>=L.end)return examEnd();const e=$('#clk');if(e)e.textContent=left()},500)};
const fig=x=>x.f?`<button class="fig" data-a="fig" data-p="${PK.pics[x.f][2]||x.p}" aria-label="Open the page with this picture"><span style="aspect-ratio:${x.r[0]}/${x.r[1]};width:min(100%,${Math.min(560,x.r[0])}px,${Math.round(34*x.r[0]/x.r[1])}vh)"><img data-f="${x.f}" alt="Handbook figure ${x.f}"></span></button>`:'';
function top(){return `<div class="lt"><canvas class="fly"></canvas><button data-a="quit" aria-label="Leave lesson">${ic('x')}</button><span class="sp vh" role="progressbar" aria-label="Progress" aria-valuenow="${L.done}" aria-valuemax="${L.n}"></span>${L.kind==='exam'?`<div class="ht" aria-label="Time left">${ic('clock')}<span id="clk">${left()}</span></div>`:S.set.hearts&&L.kind==='lesson'?`<div class="ht" aria-label="${hearts()} cargo left">${ic('crate')}${hearts()}</div>`:''}</div>`}
const lift=()=>{Flight.mount($('#lesson .fly'));Flight.go(L.done/L.n)};
/* the hands-on questions: pick, type, tap, slide or load */
function handsOn(x){const d=DRILLS[x.g];return `<h2>${esc(x.q)}</h2>${x.sub?`<p>${esc(x.sub)}</p>`:''}${x.code?`<p class="code">${esc(x.code)}</p>`:''}${x.svg||''}`+(
  x.m==='opts'?`<div class="ops ${x.svg||x.o.length>4?'tight':''}">${x.o.map((o,i)=>`<button class="op" data-o="${i}"><i>${i+1}</i>${esc(o)}</button>`).join('')}</div>`:
  x.m==='num'?`<label class="num"><input id="num" type="text" inputmode="numeric" autocomplete="off" aria-label="Your answer in ${esc(x.u)}" placeholder="?"><span>${esc(x.u)}</span></label>`:
  x.m==='slide'?`<div id="dgw">${d.draw(x,x.v)}</div><label class="sld"><output id="slo">${d.label(x.v)}</output><input id="sld" type="range" min="${x.min}" max="${x.max}" step="1" value="${x.v}" aria-label="Angle"></label>`:
  x.m==='load'?`<div id="dgw">${d.draw(x,x.w4.map(()=>-1))}</div><div class="ldr">${x.w4.map((w,i)=>`<div><b>${w} kg</b><div class="seg" role="group" aria-label="${w} kg crate">${d.bay.map((b,j)=>`<button data-l="${i}" data-b="${j}" aria-pressed="false">${b}</button>`).join('')}</div></div>`).join('')}</div>`:'')}
function paint(){const x=cur;let b='';
  if(x.k==='t')b=`<h2>${esc(x.t)}</h2>${fig(x)}<div class="say">${runner()}<div>${esc(x.b)}</div></div>${oz(x)}`;
  else if(x.k==='q')b=`${fig(x)}<h2>${esc(x.q)}</h2>${x.sub?`<p>${esc(x.sub)}</p>`:''}<div class="ops">${x.o.map((o,i)=>`<button class="op" data-o="${i}"><i>${i+1}</i>${esc(o)}</button>`).join('')}</div>`;
  else if(x.k==='b')b=`<p class="k">True or false?</p><h2>${esc(x.q)}</h2><div class="tf"><button class="op" data-o="1">True</button><button class="op" data-o="0">False</button></div>`;
  else if(x.k==='f'){const[a,c]=x.q.split('___');b=`<p class="k">Fill the gap</p><h2 style="line-height:1.5">${esc(a)}<span class="blank" id="bl">&nbsp;</span>${esc(c)}</h2><div class="two">${x.o.map((o,i)=>`<button class="op" data-o="${i}">${esc(o)}</button>`).join('')}</div>`}
  else if(x.k==='h')b=handsOn(x);
  else if(x.k==='d')b=`<p class="k">Your call</p><div class="say">${runner()}<div>${esc(x.b)}</div></div><div class="ops">${x.o.map((o,i)=>`<button class="op" data-o="${i}"><i>${i+1}</i>${esc(o[0])}</button>`).join('')}</div>`;
  else if(x.k==='m')b=`<h2>Tap the matching pairs</h2><div class="two">${x.lx.map((l,i)=>`<button class="op" data-m="l${l}">${esc(x.m[l][0])}</button><button class="op" data-m="r${x.rx[i]}">${esc(x.m[x.rx[i]][1])}</button>`).join('')}</div>`;
  else if(x.k==='o')b=`<p class="k">Tap them in order</p><h2>${esc(x.q)}</h2><div class="ops">${x.o.map((o,i)=>`<button class="op" data-s="${i}"><i></i>${esc(o)}</button>`).join('')}</div>`;
  $('#lesson').innerHTML=top()+`<div class="lb pop">${L.redo&&L.seen[x.i]?'<p class="k">Another crack at this one</p>':''}${b}</div><div class="lf">${x.k==='t'?'<button class="btn" data-a="cont">Got it</button>':x.k==='m'?'':`<button class="btn" id="chk" data-a="check" ${x.m==='slide'?'':'disabled'}>${L.kind==='exam'?'Next':x.k==='d'?'Do it':'Check'}</button>`}</div>`;hydrate();lift()}
function choose(el){if(el.closest('.lf')||L.lock)return;const x=cur;
  if(el.dataset.o!=null){pick=+el.dataset.o;$$('.lb .op').forEach(e=>e.classList.toggle('sel',e===el));if(x.k==='f')$('#bl').textContent=x.o[pick];$('#chk').disabled=false;snd('tap')}
  else if(el.dataset.s!=null){const i=+el.dataset.s,p=pick.indexOf(i);p>=0?pick.splice(p,1):pick.push(i);$$('.lb .op').forEach(e=>{const n=pick.indexOf(+e.dataset.s);e.classList.toggle('sel',n>=0);e.querySelector('i').textContent=n>=0?n+1:''});$('#chk').disabled=pick.length!==x.n.length;snd('tap')}
  else if(el.dataset.m){const m=el.dataset.m,s=m[0],i=+m.slice(1);if(mt.ok.includes(i)&&el.disabled)return;
    if(!mt.a||mt.a.s===s){$$('.lb .op.sel').forEach(e=>e.classList.remove('sel'));mt.a={s,i,el};el.classList.add('sel');snd('tap');return}
    const a=mt.a;mt.a=null;a.el.classList.remove('sel');
    if(a.i===i||x.m[a.i][s==='l'?1:0]===x.m[i][s==='l'?1:0]&&0){mt.ok.push(i);for(const e of[a.el,el]){e.classList.add('ok');e.disabled=true;setTimeout(()=>e.classList.add('dim'),350)}snd('tap');if(mt.ok.length===x.m.length)grade(!mt.bad,true)}
    else{mt.bad++;for(const e of[a.el,el]){e.classList.add('no','shake');setTimeout(()=>e.classList.remove('no','shake'),420)}snd('no')}}}
/* tap a part of a picture, set a slider or put a crate in a bay */
function tapZone(g){if(!L||L.lock||cur?.m!=='tap')return;pick=g.dataset.z;$$('.dg [data-z]').forEach(e=>e.classList.toggle('sel',e.dataset.z===pick));$('#chk').disabled=false;snd('tap')}
function putCrate(b){if(L.lock)return;const i=+b.dataset.l,j=+b.dataset.b;pick[i]=pick[i]===j?-1:j;$$(`[data-l="${i}"]`).forEach(e=>e.setAttribute('aria-pressed',+e.dataset.b===pick[i]));$('#dgw').innerHTML=DRILLS.loading.draw(cur,pick);$('#chk').disabled=pick.includes(-1);snd('tap')}
const typed=()=>{const t=($('#num')?.value||'').replace(/[\s,]/g,'').replace('\u2212','-');return /^-?\d+(\.\d+)?$/.test(t)?+t:null};
function isRight(x){if(x.k==='b')return !!pick===x.a;if(x.k==='o')return pick.every((p,i)=>x.o[p]===x.n[i]);if(x.k!=='h'||x.m==='opts')return x.o[pick]===x.a;
  return x.m==='num'?Math.abs(typed()-x.a)<=(x.tol||0):x.m==='tap'?[].concat(x.a).includes(pick):x.m==='slide'?pick>=x.lo&&pick<=x.hi:DRILLS[x.g].good(x,pick)}
const answer=x=>x.k==='b'?(x.a?'True':'False'):x.k==='o'?x.n.join(', then '):x.k==='h'?x.as||(x.m==='num'?`${x.a.toLocaleString('en-AU')} ${x.u}`:x.a):x.a;
const why=x=>x.n&&x.k!=='o'?`<p class="why">${esc(x.n)}</p>`:x.s?`<blockquote>${x.gl?'':'Handbook: '}“${esc(x.s)}”</blockquote>`:'';
const oz=x=>x.au?`<p class="au"><b>Australian note.</b> ${esc(x.au)}</p>`:'';
function check(){const x=cur;if(L.lock)return;if(x.m==='num'&&typed()===null)return;if(x.k==='d')return decide();const ok=isRight(x);
  if(L.kind==='exam')return examNext(ok);
  $$('.lb .op').forEach(e=>{e.disabled=true;if(e.dataset.o!=null){const v=+e.dataset.o,r=x.k==='b'?!!v===x.a:x.o[v]===x.a;e.classList.remove('sel');if(v===pick&&!ok)e.classList.add('no');else if(r)e.classList.add('ok');else e.classList.add('dim')}});
  if(x.m==='tap')$$('.dg [data-z]').forEach(e=>{const r=[].concat(x.a).includes(e.dataset.z);e.classList.remove('sel');e.classList.add(r?'ok':e.dataset.z===pick?'no':'dim')});
  $$('.lb input,.lb .seg button').forEach(e=>e.disabled=true);
  grade(ok)}
/* a decision on the way to a delivery: no right or wrong for the score, but it changes the story, the gold and the medal */
function decide(){const x=cur,[t,r,w]=x.o[pick];L.lock=1;L.last=1;L.dec.push(r);L.xp+=[0,10,20][r];snd(r===2?'ok':r?'tap':'no');r===2?Flight.roll(3):r||Flight.hit();
  $$('.lb .op').forEach((e,i)=>{e.disabled=true;e.classList.remove('sel');e.classList.add(x.o[i][1]===2?'ok':i===pick?'no':'dim')});
  const f=$('#lesson .lf');f.className='lf pop '+['no','mid','ok'][r];f.innerHTML=`<h3>${ic(r===2?'tick':r?'flame':'x')}${r===2?'Good call':r?say('call'):'Bad call'}</h3><p>${esc(w)}</p>${r?`<p><b>+${[0,10,20][r]} gold</b></p>`:''}<button class="btn" data-a="cont" ${r===1?'':`style="--c:var(--${r?'ok':'no'});--d:var(--${r?'okd':'nod'})"`}>Continue</button>`;f.querySelector('.btn').focus({preventScroll:true})}
function grade(ok,pass){const x=cur,first=!L.seen[x.i];L.lock=1;L.last=ok||pass;
  if(first){L.graded++;if(ok)L.right++;else if(item(x.i))L.miss.push(x.i);if(L.kind!=='duel'||known(x.i))srs(x.i,ok)}
  if(ok){L.combo++;L.mx=Math.max(L.mx,L.combo);Flight.roll(L.combo);const x2=L.combo>=G.COMBO_X2;if(L.kind!=='test'||first)L.xp+=(first?G.FIRST:G.RETRY)*(x2?2:1);if(L.combo>=G.COMBO_SHOW&&L.combo%2)combo(x2?`${L.combo} in a row: double gold`:`${L.combo} in a row`);snd(x2?'combo':'ok')}
  else if(pass){L.combo=0;L.xp+=G.RETRY;snd('ok')}
  else{L.combo=0;Flight.hit();snd('no');if(S.set.hearts&&L.kind==='lesson'){loseHeart();const h=$('.ht');if(h){h.innerHTML=ic('crate')+hearts();h.classList.add('shake')}}}
  L.seen[x.i]=1;save();
  const good=ok||pass;
  $('#lesson .lf').className='lf pop '+(good?'ok':'no');
  $('#lesson .lf').innerHTML=`<h3>${ic(good?'tick':'x')}${ok?say('ok'):pass?'All matched':say('no')}</h3>${good?'':`<p><b>Answer:</b> ${esc(answer(x))}</p>`}${x.m==='load'?`<p>${esc(DRILLS.loading.report(x,pick))}</p>`:''}${why(x)}${oz(x)}<div class="pgr">${x.p&&x.k!=='m'&&!x.gl?`<button class="pgl" data-a="page" data-p="${x.p}">See page ${x.p}</button>`:''}<button class="pgl" data-a="report">Report this</button></div><button class="btn" data-a="cont" style="--c:var(--${good?'ok':'no'});--d:var(--${good?'okd':'nod'})">Continue</button>`;
  $('#lesson .lf .btn').focus({preventScroll:true})}
function cont(){const x=L.q.shift();const good=x.k==='t'||L.last;L.lock=0;if(good||L.kind==='test')L.done++;else{L.redo=1;L.q.push(prep(x))}step()}
function combo(t){$$('.combo').forEach(e=>e.remove());const e=document.createElement('div');e.className='combo';e.textContent=t;$('#app').append(e);setTimeout(()=>e.remove(),1300)}
const party=(on='#sheet')=>{if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<34;i++){const c=document.createElement('i');c.className='cf';c.style.cssText=`left:${Math.random()*100}%;background:${['#f0a02c','#e0562f','#35b07f','#8f5fd0','#fbeedd'][i%5]};animation-delay:${Math.random()*.7}s`;$(on).append(c)}};
function finish(){if(L.kind==='exam')return examEnd();
  const acc=L.graded?Math.round(L.right/L.graded*100):100,was=streak(),had=today(),p0=patches(),r0=rank(),asked=SKY.asks,k=L.kind;let xp=Math.max(L.xp,G.FIRST),title='Leg flown',msg='',mood='happy',art='',next='',job={right:L.right,combo:L.mx};
  if(k==='lesson'){const e=S.les[L.id],again=e?.n>0;if(again)xp=Math.ceil(xp/2);S.les[L.id]={n:(e?.n||0)+1,b:Math.max(e?.b||0,acc)};title=acc===100?'Flawless':'Leg flown';msg=(acc===100?`${L.t}. Not a scratch on the cargo.`:L.t)+(again?' Repeat legs pay half.':'');job.leg=1;if(acc===100)job.clean=1}
  if(k==='test'){const pass=acc>=80,u=uOf(L.c),good=L.dec.filter(r=>r===2).length,m0=medal(L.c);
    if(pass){S.tests[L.c]=Math.max(S.tests[L.c]||0,acc);S.calls[L.c]=Math.max(S.calls[L.c]||0,good);if(acc===100&&good>=2)S.gm[L.c]=1;delete S.fail[L.c];S.fail[L.c]={q:[],t:now(),ok:1};for(const l of u.l)S.les[l.id]??={n:0,b:0};const m=medal(L.c);if(m0)xp=Math.ceil(xp/2);
      title=U.every(x=>S.tests[x.c])&&!m0?'Right round the world':'Cargo delivered';art=asset(RUN[L.c][3]);msg=`${RUN[L.c][4]}, safe in ${RUN[L.c][0]}. ${m>m0?`That's a ${MEDAL[m].toLowerCase()} medal for the vault.`:'It\'s in your vault.'}${m<3?` ${acc===100?'Do that again with two good calls':'Get 100% and make two good calls in one delivery'} for gold.`:''}`}
    else{S.fail[L.c]={q:L.miss,t:now(),ok:0};title='Cargo refused';mood='sad';msg=`You need 80%. Go over the ${plural(L.miss.length,'question')} you missed, then you can have another go.`;next=`<button class="btn" data-a="fix" data-c="${L.c}">Go over what I missed</button>`}}
  if(k==='fix'){if(S.fail[L.c])S.fail[L.c]={...S.fail[L.c],t:now(),ok:1};title='Ready for another go';msg='You\'ve put every one of them right. The next delivery has different questions, with some of these mixed in.';job.rev=1;next=`<button class="btn" data-a="gotest" data-c="${L.c}">Try the delivery again</button>`}
  if(k==='drill'){const b=acc===100?3:acc>=80?2:acc>=50?1:0,o=S.dr[L.g];S.dr[L.g]={n:(o?.n||0)+1,b:Math.max(o?.b||0,b)};title=['Keep at it','Getting there','Nicely done','Perfect'][b];mood=b?'happy':'idle';msg=DRILLS[L.g].t+(b<3?'. Get all six first time for three stars.':'. Three stars.');art=stars(b);job.drill=1;next=`<button class="btn" data-a="drill" data-g="${L.g}">Go again</button>`}
  if(k==='duel'){title=L.beat==null?`${L.right} out of ${L.n}`:L.right>L.beat?'You win':L.right===L.beat?'Dead heat':'Pipped';mood=L.beat==null||L.right>=L.beat?'happy':'sad';msg=L.beat==null?'Now send it to a mate and see how they go.':`You got ${L.right}. Your mate got ${L.beat}.`;next=`<button class="btn" data-a="send">${ic('share')}${L.beat==null?'Send the challenge':'Send it back'}</button>`}
  if(k==='review'||k==='vocab'){title='Review done';msg='Those will stay put for a while.';job[k==='vocab'?'words':'rev']=1;if(S.set.hearts&&hearts()<G.HEARTS){S.h.n++;msg='You earned a crate back.'}}
  S.mc=Math.max(S.mc,L.mx);addXP(xp);const notes=work(job),st=earnRest(notes);
  const r1=rank(),np=patches().filter(p=>!p0.includes(p));for(const p of np)notes.push(`New patch: ${p}`);for(const a of SKY.asks)if(!asked.includes(a))notes.push('New on side trips: '+a);save();snd(mood==='sad'?'no':'win');
  if(!next&&SKY.ready())next=`<button class="btn" data-a="sland">${ic('plane')}Land your side trip</button>`;
  $('#lesson').innerHTML=`<div class="lt"><canvas class="fly"></canvas></div><div class="lb end pop">${runner(mood)}${art}<h1>${title}</h1><p>${esc(msg)}</p>${L.dec.length?`<p class="k">Good calls: ${L.dec.filter(r=>r===2).length} of ${L.dec.length}</p>`:''}<div class="big" style="width:100%"><div><b>+${xp}</b><small>gold</small></div><div><b>${acc}%</b><small>first try</small></div><div><b>${st}</b><small>day streak</small></div></div>${r1>r0?`<p class="pro"><b>Promoted to ${RANK[r1][1]}</b></p>`:''}${notes.length?`<ul class="notes">${notes.map(n=>`<li>${ic('tick')}${esc(n)}</li>`).join('')}</ul>`:''}${!had&&st>was?`<p><b>${st===1?'You started a streak. Come back tomorrow to keep it.':`Streak extended to ${st} days.`}</b></p>`:had<S.set.goal&&today()>=S.set.goal?'<p><b>Daily goal reached.</b></p>':''}</div><div class="lf">${next}<button class="btn ${next?'alt':''}" data-a="close">${next?'Done for now':'Continue'}</button></div>`;
  Flight.mount($('#lesson .fly'));if(mood!=='sad')Flight.go(1);
  if(mood==='happy')party('#lesson');
  L.over=1}

/* ---------- practice exam ---------- */
const EX=[[20,25],[50,60]],EXPASS=70;
/* a spread across the chapters, with some hands-on sums and dials mixed in */
function examSet(n,all){const us=U.filter(u=>all||u.l.some(l=>doneL(l.id))),by=us.map(u=>shuf(u.l.filter(l=>all||doneL(l.id)).flatMap(l=>l.x.filter(x=>'qbf'.includes(x.k)||x.k==='h'&&!['slide','load'].includes(DRILLS[x.g].make().m))))),out=[];
  while(out.length<n&&by.some(b=>b.length))for(const b of shuf(by))if(b.length&&out.length<n)out.push(b.pop());return shuf(out)}
function examNext(ok){const x=cur;L.graded++;if(ok)L.right++;else L.miss.push(x.i);if(known(x.i))srs(x.i,ok);L.res.push([IXC.get(x.i),ok?1:0]);if(!ok)L.bad.push({q:x.q,a:answer(x),w:why(x)+oz(x),c:x.code});L.q.shift();L.done++;save();snd('tap');step()}
function examEnd(){if(L.over)return;L.over=1;clearInterval(clk);const n=L.n,p=Math.round(L.right/n*100),ok=p>=EXPASS,out=n-L.done,p0=patches(),r0=rank(),xp=L.right*5;S.ex.push({t:now(),n,s:p});S.ex=S.ex.slice(-30);addXP(xp);const notes=work({right:L.right});earnRest(notes);for(const q of patches().filter(q=>!p0.includes(q)))notes.push('New patch: '+q);const r1=rank();save();snd(ok?'win':'no');
  for(const x of L.q)L.res.push([IXC.get(x.i),0]);const by=U.map(u=>[u,L.res.filter(r=>r[0]===u.c)]).filter(r=>r[1].length).map(([u,r])=>[u,r.filter(x=>x[1]).length,r.length]).sort((a,b)=>a[1]/a[2]-b[1]/b[2]);
  $('#lesson').innerHTML=`<div class="lt"><canvas class="fly"></canvas></div><div class="lb pop"><div class="end" style="display:grid;justify-items:center;gap:8px">${runner(ok?'happy':'sad')}<h1>${p}%</h1><p>${L.right} of ${n} right. ${ok?`That's over the ${EXPASS}% mark.`:`You're aiming for ${EXPASS}% or more.`}${out?` The clock ran out with ${out} to go.`:''}</p><p><b>+${xp} gold</b></p>${r1>r0?`<p class="pro"><b>Promoted to ${RANK[r1][1]}</b></p>`:''}${notes.length?`<ul class="notes">${notes.map(m=>`<li>${ic('tick')}${esc(m)}</li>`).join('')}</ul>`:''}</div>
  <div class="box"><h2>By topic, weakest first</h2>${by.map(([u,a,b])=>`<div class="tp"><span>${esc(u.u)}</span><b>${a} of ${b}</b><div class="bar"><i style="width:${a/b*100}%;background:var(--${a/b>=EXPASS/100?'ok':'no'})"></i></div></div>`).join('')}</div>
  ${L.bad.length?`<div class="box"><h2>What you missed</h2>${L.bad.map(m=>`<div class="ms"><b>${esc(m.q)}</b>${m.c?`<p class="code">${esc(m.c)}</p>`:''}<p class="an">${esc(m.a)}</p>${m.w}</div>`).join('')}</div>`:''}<p style="color:var(--soft);font-size:14.5px">These questions come from an American handbook. It's good practice, but it isn't a CASA or FAA exam, and passing here doesn't mean you'd pass one.</p></div>
  <div class="lf">${L.miss.length?'<button class="btn" data-a="missed">Go over the ones I missed</button>':''}<button class="btn ${L.miss.length?'alt':''}" data-a="close">Done</button></div>`;Flight.mount($('#lesson .fly'));if(ok)Flight.go(1)}
function noHearts(){$('#lesson').innerHTML=top()+`<div class="lb end pop">${runner('sad')}<h1>Cargo's wrecked</h1><p>One crate gets patched up every 10 minutes. A short review fixes one now.</p></div><div class="lf"><button class="btn" data-a="earn">Review to fix a crate</button><button class="btn alt" data-a="nohearts">Turn damage off and keep going</button><button class="btn alt" data-a="close">Stop for now</button></div>`;lift()}
function close(){clearInterval(clk);T.stop();Flight.close();L=null;cur=null;jot();$('#lesson').classList.remove('on');$('#lesson').innerHTML='';draw(true);if(wait){wait=0;hello()}else if(noSave&&!docRef&&!told){told=1;sheet(saveBox()+'<button class="btn alt" data-a="shut">OK</button>')}}
const reviewSet=()=>{const d=due();const a=d.length?d:shuf(Object.keys(S.srs).filter(item));return a.slice(0,12).map(item)};

/* ---------- sheets and handbook pages ---------- */
let tap=0,popped=-1;document.addEventListener('click',e=>{if(e.detail<2)tap++},true); /* a double tap counts as one */
function sheet(h){popped=tap;$('#sheet').innerHTML='<div class="pop">'+h+'</div>';$('#sheet').classList.add('on');$('#sheet button')?.focus({preventScroll:true})}
const shut=()=>{$('#sheet').classList.remove('on');MODELS.stage();if(broke){broke=0;try{L?close():draw(true)}catch{location.reload()}}}; /* after an error, go back to somewhere that works */
let pn=16,pz=1;
function page(n){pn=Math.max(16,Math.min(476,n));const l=labOf(pn),c=l.split('-')[0],me=pn;$('#page').setAttribute('aria-label','Handbook page');$('#page').classList.add('on');
  $('#page').innerHTML=`<div class="pt"><button data-a="pclose" aria-label="Close page">${ic('x')}</button><b>${/\d/.test(c)?'':'Appendix '}${l}: ${CH[c]}</b><button data-a="pzoom" aria-label="Zoom">${ic('zoom')}</button></div><div id="pscr"><p id="pw">Getting ${/\d/.test(c)?'chapter':'appendix'} ${c} (${mb(PK.book[c].reduce((a,b)=>a+b[1],0))})</p><span style="width:${pz*100}%"><img alt="Handbook page ${l}"></span></div><div class="pb"><button class="btn alt" data-a="pprev" ${pn<=16?'disabled':''}>${ic('l')}Back</button><button class="btn" data-a="pnext" ${pn>=476?'disabled':''}>Next${ic('r')}</button></div>`;
  leaf(l).then(u=>{if(pn===me&&$('#pscr img')){$('#pscr img').src=u;$('#pw').remove()}}).catch(()=>{if(pn===me&&$('#pw'))$('#pw').textContent='This chapter isn\'t saved on your phone yet. Connect to the internet and try again.'})}

/* ---------- actions ---------- */
const A={
hearts(){sheet(`<h2>${plural(hearts(),'crate')} in one piece</h2><p>Each mistake in a lesson damages one. A crate gets patched up every 10 minutes, or do a review to fix one.</p><button class="btn" data-a="shut">OK</button>`)},
units(){sheet(`<h2>All runs</h2>${U.map((u,k)=>`<button class="row" data-a="jump" data-c="${u.c}" style="--uc:${COL[k%5][0]}"><i>${k+1}</i><div><b>${esc(u.u)}</b><small>${esc(RUN[u.c][0])}. ${flown(u)} of ${u.l.length} legs${S.tests[u.c]?`. ${MEDAL[medal(u.c)]} medal`:''}</small></div>${asset(RUN[u.c][3],!S.tests[u.c])}</button>`).join('')}<button class="btn alt" data-a="shut">Close</button>`)},
jump(e){shut();if(tab!=='learn'){tab='learn';draw()}$('#u'+e.dataset.c)?.scrollIntoView()},
node(e){const l=LX.get(e.dataset.l),u=uOf(l.c),i=u.l.indexOf(l);if(!openL(u,i))return sheet(`<h2>${esc(l.t)}</h2><p>Finish "${esc(u.l[i-1].t)}" first, or deliver the cargo to skip ahead.</p><button class="btn" data-a="test" data-c="${u.c}">Go to delivery</button><button class="btn alt" data-a="shut">Close</button>`);
  const q=l.x.filter(x=>x.k!=='t').length,s=S.les[l.id];sheet(`<h2>${esc(l.t)}</h2><p>${plural(q,'question')}, about ${Math.max(2,Math.round(q*.4))} minutes.${s?.n?` Your best is ${s.b}%.`:''}</p><button class="btn" data-a="go" data-l="${l.id}">${s?.n?'Fly it again':'Take off'}</button><button class="btn alt" data-a="shut">Close</button>`)},
go(e){shut();const l=LX.get(e.dataset.l);if(l.x.some(x=>x.f))pack(`pics-${l.c}.bin`).catch(()=>{});start('lesson',l.x,{id:l.id,t:l.t})},
test(e){shut();const u=uOf(+e.dataset.c),o=owes(u.c);
  if(o.length)return sheet(`<div style="width:96px;margin:auto">${asset(RUN[u.c][3],1)}</div><h2>Not just yet</h2><p>${RUN[u.c][0]} sent the cargo back last time. Go over the ${plural(o.length,'question')} you missed, get each one right, and you can try again.</p><button class="btn" data-a="fix" data-c="${u.c}">Go over what I missed</button><button class="btn alt" data-a="shut">Not now</button>`);
  sheet(`<div style="width:96px;margin:auto">${asset(RUN[u.c][3])}</div><h2>Deliver: ${esc(RUN[u.c][4])}</h2><p>12 questions from "${esc(u.u)}", with two decisions to make along the way. Get 80% and it's in your vault, with every leg of this run ticked off. Mistakes don't damage cargo here.</p><button class="btn" data-a="gotest" data-c="${u.c}">Start delivery</button><button class="btn alt" data-a="shut">Not now</button>`)},
gotest(e){shut();const c=+e.dataset.c;if(owes(c).length)return A.fix(e);const old=shuf(S.fail[c]?.q||[]).slice(0,4).map(item).filter(Boolean),q=shuf([...old,...shuf(uOf(c).l.flatMap(l=>l.x.filter(x=>!'tm'.includes(x.k)&&!old.includes(x)))).slice(0,12-old.length)]),s=(ST[c]||[]).map((x,i)=>({k:'d',i:'d'+c+i,...x}));
  start('test',s.length===2?[...q.slice(0,4),s[0],...q.slice(4,8),s[1],...q.slice(8)]:q,{c})},
fix(e){shut();const c=+e.dataset.c,q=owes(c).map(item);if(q.length)start('fix',shuf(q),{c});else{if(S.fail[c])S.fail[c].ok=1;save();A.test(e)}},
drill(e){shut();const g=e.dataset.g;start('drill',Array.from({length:6},(_,i)=>({k:'h',g,i:'~'+g+i})),{g,c:DRILLS[g].c})},
exam(){const f=examSet(20).length;sheet(`<h2>Practice exam</h2><p>No answers until the end, and the clock keeps running. ${EXPASS}% is the mark to beat.</p>${EX.map(([n,m])=>`<button class="btn" data-a="goexam" data-n="${n}" data-m="${m}" data-all="1">${n} questions, ${m} minutes</button>`).join('')}${f>=20?'<button class="btn alt" data-a="goexam" data-n="20" data-m="25">20 questions, only from legs I\'ve flown</button>':''}<button class="btn alt" data-a="shut">Not now</button>`)},
goexam(e){shut();const q=examSet(+e.dataset.n,!!e.dataset.all);start('exam',q,{end:now()+e.dataset.m*6e4,res:[],bad:[]});tick()},
missed(){const q=L.miss.map(item).filter(Boolean);start('review',shuf(q))},
mate(){start('duel',shuf([...IX.values()].filter(x=>'qbf'.includes(x.k))).slice(0,10),{ids:null})},
async send(b){const ids=Object.keys(L.seen).slice(0,10),url=location.origin+location.pathname+`#mate=${ids.join('.')}.${L.right}`,text=`I got ${L.right} out of 10 on Brumby's Run. Same 10 questions for you. Reckon you can beat it?`;try{if(navigator.share)await navigator.share({title:"Brumby's Run",text,url});else{await navigator.clipboard.writeText(text+' '+url);b.textContent='Link copied'}}catch(e){if(e?.name!=='AbortError')sheet(`<h2>Your challenge</h2><p style="user-select:all;-webkit-user-select:all;overflow-wrap:anywhere">${esc(url)}</p><p>Press and hold it to copy.</p><button class="btn" data-a="shut">Done</button>`)}},
gomate(){const m=duel;duel=null;shut();if(m)start('duel',m.q.map(item),{beat:m.s})},
cat(e){cat=e.dataset.k;draw(true)},lib(e){lib=e.dataset.k;draw()},
buy(e){const{k,v}=e.dataset,x=HANGAR.CAT[k][1][v],id=k+':'+v,g=gold();if(!x.p||S.own[id]){if(k!=='decor'){S.eq={...S.eq,t:now(),[k]:v};save();snd('tap');draw(true)}return}
  sheet(g>=x.p?`<h2>${x.n}</h2><p>${x.d?x.d+' ':''}It costs ${x.p.toLocaleString()} gold and you have ${g.toLocaleString()}.</p><button class="btn" data-a="pay" data-k="${k}" data-v="${v}">Buy it</button><button class="btn alt" data-a="shut">Not now</button>`:`<h2>${x.n}</h2><p>${x.d?x.d+' ':''}It costs ${x.p.toLocaleString()} gold. You're ${(x.p-g).toLocaleString()} short, which is about ${plural(Math.ceil((x.p-g)/80),'clean leg')}.</p><button class="btn" data-a="shut">OK</button>`)},
pay(e){const{k,v}=e.dataset,x=HANGAR.CAT[k][1][v];if(!S.own[k+':'+v]&&gold()>=x.p){S.own[k+':'+v]=1;if(k!=='decor')S.eq={...S.eq,t:now(),[k]:v};save();snd('win')}shut();draw(true)},
hello(e){S.hi=1;S.set.goal=+e.dataset.g;S.set.t=now();save();shut();draw(true)},
due(){start('review',reviewSet())},weak(){start('review',shuf(Object.keys(S.srs).filter(i=>S.srs[i][0]===1&&item(i))).slice(0,12).map(item))},quiz(){start('review',shuf(Object.keys(S.srs).filter(item)).slice(0,10).map(item))},
vocab(){const q=W.filter(w=>w.q),d=q.filter(w=>S.srs[w.i]&&S.srs[w.i][1]<=now()),cs=new Set(D.filter(l=>doneL(l.id)).map(l=>l.c)),nw=q.filter(w=>!S.srs[w.i]),near=shuf(nw.filter(w=>cs.has(w.c)));
  start('vocab',[...d.slice(0,5),...near,...shuf(nw),...shuf(q)].filter((w,i,a)=>a.indexOf(w)===i).slice(0,10).map(w=>vocab(w.i)))},
read(e){pz=1;page(START[e.dataset.c])},page(e){page(pdfOf(e.dataset.p))},fig(e){page(pdfOf(e.dataset.p))},
pclose(){const a=$('#atlas,.hv,.wyy');$('#page').classList.remove('on');$('#page').innerHTML='';if(a&&tab==='learn')globe()},atlas(){SKY.atlas()},zin(){Globe.zoom(1.8)},zout(){Globe.zoom(1/1.8)},pprev(){page(pn-1)},pnext(){page(pn+1)},pzoom(){pz=pz===1?1.7:pz===1.7?2.500:1;const s=$('#pscr'),i=s.querySelector('span');const f=s.scrollTop/s.scrollHeight;i.style.width=pz*100+'%';s.scrollTop=f*s.scrollHeight},
check(){check()},cont(){cont()},close(){close()},shut(){shut()},
quit(){if(L&&!L.over&&L.done)sheet('<h2>Turn back now?</h2><p>'+(/^(drill|duel|exam|radio)$/.test(L.kind)?'This one':'Your answers are saved for review, but this one')+' won\'t count.</p><button class="btn" data-a="shut">Keep going</button><button class="btn alt" data-a="leave">Leave</button>');else close()},leave(){shut();close()},
earn(){const r=reviewSet().slice(0,6);if(r.length)start('review',r);else close()},nohearts(){S.set.hearts=0;S.set.t=now();save();step()},
set(e){const k=e.dataset.k;S.set[k]=S.set[k]?0:1;S.set.t=now();save();draw(true)},goal(e){S.set.goal=+e.dataset.g;S.set.t=now();save();draw(true)},
reset(){sheet('<h2>Start over?</h2><p>This clears your legs, streak, gold, planes, passport, hangar and vault. You can bring them back for '+KEEP+' days, under Me.</p><button class="btn" data-a="shut">Keep my progress</button><button class="btn alt" data-a="wipe" style="color:var(--no)">Clear everything</button>')},install(){askInstall?.prompt();askInstall=null;draw(true)},noask(){noAsk=1;try{localStorage.setItem('brumby-noask','1')}catch{}draw(true)},
async copy(b){try{const c=await squash(JSON.stringify(S));await navigator.clipboard.writeText(c);backed();b.textContent='Copied. Paste it somewhere safe'}catch{try{const c=await squash(JSON.stringify(S));sheet(`<h2>Your progress code</h2><textarea id="pcode" rows="6" readonly aria-label="Progress code">${esc(c)}</textarea><p>Press and hold the text to copy it.</p><button class="btn" data-a="shut">Done</button>`);$('#pcode').select()}catch{b.textContent='Couldn\'t make a code on this phone'}}},
load(){sheet('<h2>Load your progress</h2><p>This adds to what you already have. Nothing is lost.</p><label class="btn alt">Choose a backup file<input type="file" id="pfile" class="vh" accept=".txt,text/plain"></label><textarea id="pcode" rows="6" placeholder="Or paste your code here" aria-label="Progress code"></textarea><p id="perr" role="status"></p><button class="btn" data-a="doload">Load it</button><button class="btn alt" data-a="shut">Cancel</button>')},
async doload(){try{const o=norm(await unsquash($('#pcode').value));o.ep=S.ep;S=merge(S,o);save();shut();draw()}catch{$('#perr').textContent='That code doesn\'t look right. Copy the whole thing, starting with BR1.'}},
offline(){offSave()},
async backup(){if(await give(`brumby-progress-${dk()}.txt`,'text/plain',await squash(JSON.stringify(S)))){backed();draw(true);sheet('<h2>Backed up</h2><p>Keep that file off this phone, like in Drive or an email to yourself. To use it, open the app on any phone, go to Me and tap Load a backup or code.</p><button class="btn" data-a="shut">Good to go</button>')}},
nobackup(){put(BK,{...get(BK),n:legs()});draw(true)},
gcal(){const r=daily($('#rt').value||'19:00'),q=new URLSearchParams({action:'TEMPLATE',text:r.t,dates:`${r.from}/${r.to}`,details:r.url,recur:'RRULE:FREQ=DAILY',ctz:Intl.DateTimeFormat().resolvedOptions().timeZone});window.open('https://calendar.google.com/calendar/render?'+q,'_blank','noopener')},
/* the same UID every time, so picking a new time moves the reminder instead of adding a second one */
async ics(){const r=daily($('#rt').value||'19:00'),z=new Date().toISOString().replace(/[-:]|\.\d+/g,'');await give('brumby-reminder.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0',"PRODID:-//Brumby's Run//Reminder//EN",'BEGIN:VEVENT','UID:daily@brumbys-run','DTSTAMP:'+z,'DTSTART:'+r.from,'DTEND:'+r.to,'RRULE:FREQ=DAILY','SUMMARY:'+r.t,'DESCRIPTION:'+r.url,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+r.t,'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].map(l=>l.replace(/(.{70})(?=.)/g,'$1\r\n ')).join('\r\n')+'\r\n')},
async bell(){if(bellState()==='on'){put(BELL,{...bell(),on:0});await jot();return draw(true)}
  if(await Notification.requestPermission()!=='granted')return draw(true);if(!put(BELL,{...bell(),on:1}))throw Error('The phone wouldn\'t save the reminder setting');
  try{await waking()}catch(e){note(e);asleep=1;put(BELL,{...bell(),on:0})}await jot();draw(true);
  sheet(asleep?'<h2>Your phone said no</h2><p>It won\'t let the game remind you by itself. You can still put a reminder in your calendar, under Me.</p><button class="btn" data-a="shut">OK</button>':'<h2>Reminders are on</h2><p>You\'ll get one nudge at most on a day you haven\'t flown, and none on a day you have. The quiet hours are under Me.</p><button class="btn" data-a="shut">Good on you</button>')},
nobell(){put(BELL,{on:0});draw(true)},
async ding(b){await jot();await new Promise((ok,no)=>{const c=new MessageChannel;c.port1.onmessage=e=>e.data?no(Error(e.data)):ok();reg.active.postMessage('test',[c.port2]);setTimeout(no,5e3,Error('The test reminder never answered'))});b.textContent='Sent. Swipe down to see it'},
async update(b){if(newer)return strip(1);if(!navigator.onLine)return b.textContent='No signal. Try again later';b.textContent='Checking';try{const r=await reg.update();b.textContent=r.installing||r.waiting?'Found one. Getting it now':'You have the latest version'}catch(e){note(e);b.textContent='Couldn\'t check. Try again later'}},
again(){draw();if($('#view [data-a=again]'))location.reload()},restart(){location.reload()},later(){strip(0)},
report(){const x=L&&!L.over?cur:null;let q='';try{if(x)q=[x.q,x.sub,x.code,x.k==='t'?x.t:x.k==='m'?'Matching pairs: '+x.m.map(m=>m[0]).join(', '):x.k==='d'?x.b:`Marked right: ${answer(x)}`].filter(Boolean).join(' | ')}catch{}
  rep=[x?`Question ${x.i}${x.g?` (${x.g})`:''}: ${q}`:`Screen: ${tab}`,`Version ${VERSION}${coming.length?`, with ${coming.join(' and ')} on the way`:''}, ${ALONE?'installed':'in a browser'}`,UA.slice(0,200),...BUGS];
  sheet(`<h2>${x?'Report this question':'Report a problem'}</h2>${x?.q?`<p>"${esc(x.q)}"</p>`:''}<textarea id="rp" rows="4" aria-label="What's wrong?" placeholder="What's wrong?"></textarea><p>Send it to whoever shared the app with you, or post it on GitHub, where anyone can see it. Your app version, type of phone and any errors go with it. Nothing about your progress does.</p><button class="btn" data-a="sendrep">Send it</button><button class="btn alt" data-a="gitrep">Post it on GitHub</button><button class="btn alt" data-a="shut">Not now</button>`)},
async sendrep(b){const text=repText();try{if(navigator.share)await navigator.share({title:"Brumby's Run: a problem",text});else{await navigator.clipboard.writeText(text);b.textContent='Copied. Paste it in a message';return}shut()}catch(e){if(e?.name!=='AbortError')sheet(`<h2>Your report</h2><textarea rows="8" readonly aria-label="Your report">${esc(text)}</textarea><p>Press and hold the text to copy it.</p><button class="btn" data-a="shut">Done</button>`)}},
gitrep(){const text=repText();window.open(`${REPO}/issues/new?`+new URLSearchParams({title:(($('#rp')?.value||'').trim().split('\n')[0]||'Something isn\'t right').slice(0,80),body:text.slice(0,3000)}),'_blank','noopener');shut()},
unwipe(){const o=before();if(o){const s=norm(o.s);s.ep=S.ep;S=merge(S,s);save();put(OLD)}draw();sheet('<h2>It\'s all back</h2><p>Your old progress has been added to what you\'ve done since.</p><button class="btn" data-a="shut">Good on you</button>')},
async addr(b){const u=location.origin+location.pathname;try{await navigator.clipboard.writeText(u);b.textContent='Copied. Now paste it in Chrome'}catch{sheet(`<h2>The address</h2><p style="user-select:all;-webkit-user-select:all">${esc(u)}</p><p>Press and hold it to copy.</p><button class="btn" data-a="shut">Done</button>`)}},
wipe(){const set=S.set,o=before();if(o)o.s.ep=S.ep;if(!put(OLD,{t:now(),s:o?merge(o.s,S):S}))return sheet('<h2>Nothing was cleared</h2><p>Your phone wouldn\'t keep a copy of your progress first. It may be out of space.</p><button class="btn" data-a="shut">OK</button>');put(BK);S=fresh();S.ep=now();S.hi=1;S.set=set;save();shut();draw()}};
/* Dot's radio is in tower.js and side trips are in trips.js. pay() is what a finished flight is worth, the same as for anything else here. also() is anything else that changed, so it counts for patches too */
function pay(xp,job,also){const p0=patches(),r0=rank();also?.();S.mc=Math.max(S.mc,job.combo||0);addXP(xp);const notes=work(job);earnRest(notes);for(const p of patches().filter(p=>!p0.includes(p)))notes.push('New patch: '+p);save();const r=rank();return{notes,up:r>r0?RANK[r][1]:''}}
const T=TOWER({get S(){return S},get L(){return L},cur(x){cur=x},begin(l){L=l;$('#lesson').classList.add('on');step()},close(){close()},draw(k){draw(k)},$,$$,esc,ic,shuf,plural,sheet,shut:()=>shut(),snd,note,oops,get,put,dk,now,pack,save,stars,COL,pay});Object.assign(A,T.A);
const SKY=TRIPS({get S(){return S},$,esc,ic,plural,sheet,shut:()=>shut(),snd,note,now,save,total,trip,stops(){return Array.from({length:here().k+1},(_,k)=>from(k)[0]).reverse()},eq,pay,party,draw(){draw(true)},learn(){tab='learn';draw()},leave(){if(L)close();if($('#page').classList.contains('on'))A.pclose()}});Object.assign(A,SKY.A);MODELS.use(HANGAR.PAINT,note);
let rep=[];const repText=()=>[($('#rp')?.value||'').trim()||'(nothing typed)','',...rep].join('\n'),backed=()=>put(BK,{d:dk(),n:legs()});
document.addEventListener('click',safe(e=>{if(e.detail>1&&popped===tap&&e.target.closest('#sheet'))return; /* the second half of a double tap mustn't shut what the first half opened, however slow the phone is */
  const z=e.target.closest('[data-z]');if(z)return tapZone(z);const b=e.target.closest('button');if(e.target.id==='sheet')return shut();if(!b||b.disabled)return;
  if(b.dataset.l!=null&&b.dataset.b!=null)return putCrate(b);
  if(b.dataset.go){tab=b.dataset.go;return draw()}if(b.dataset.a)return void A[b.dataset.a](b)?.catch?.(oops);if(b.classList.contains('op'))choose(b)}));
document.addEventListener('change',e=>{const q=e.target.dataset.q;if(q&&e.target.value){put(BELL,{...bell(),[q]:e.target.value});return void jot()}const f=e.target.id==='pfile'&&e.target.files[0];if(f)f.text().then(t=>{$('#pcode').value=t.trim();return A.doload()}).catch(oops)});
document.addEventListener('input',safe(e=>{const t=e.target;if(t.id==='wq')words(t.value);if(t.id==='fq')SKY.list(t.value);if(t.id==='wk')SKY.slide(+t.value);if(t.id==='num')$('#chk').disabled=typed()===null;if(t.id==='sld'&&!L.lock){pick=+t.value;const d=DRILLS[cur.g];$('#dgw').innerHTML=d.draw(cur,pick);$('#slo').textContent=d.label(pick)}}));
document.addEventListener('keydown',safe(e=>{const z=e.target.closest?.('[data-z]');if(z&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return tapZone(z)}if(e.key==='Escape'){if($('#sheet').classList.contains('on'))shut();else if($('#page').classList.contains('on'))A.pclose()}
  if(e.target.id==='wk'||$('.hv,.wyy'))return; /* the arrows move the clock, the fuel or the nose, not the globe or a handbook page */
  if($('#atlas')&&!$('#sheet').classList.contains('on')){const t={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(t){e.preventDefault();Globe.turn(...t)}if(e.key==='+'||e.key==='=')A.zin();if(e.key==='-')A.zout();return}
  if($('#page').classList.contains('on')){if(e.key==='ArrowRight')page(pn+1);if(e.key==='ArrowLeft')page(pn-1);return}
  if(L&&!$('#sheet').classList.contains('on')&&/^[1-6]$/.test(e.key)&&e.target.tagName!=='INPUT')$$('.lb .op')[e.key-1]?.click();if(L&&e.key==='Enter'&&e.target.tagName!=='BUTTON'&&!$('#sheet').classList.contains('on')){e.preventDefault();$('#lesson .lf .btn:not(:disabled)')?.click()}}));
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(tab==='learn'){tracks();Globe.resize()}},150)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){push();jot()}else{hush();wake()}});
/* a new day changes the goal, the jobs and what's due. The library has none of those, so leave a search alone */
function wake(){if(L||!D.length)return;const other=sync();if(useRest()||other&&tab!=='lib'||drawn!==dk()&&tab!=='lib')draw(true);else hud()}
setInterval(wake,60e3);
addEventListener('storage',e=>{if(e.key===KEY&&D.length&&sync()&&!L)tab==='lib'?hud():draw(true)}); /* the other window just saved */

/* ---------- boot ---------- */
/* a link from a mate: ten question numbers and a score, nothing about who sent it */
const IXC=new Map(),IXL=new Map(),known=i=>S.srs[i]||doneL(IXL.get(i)); /* exams and challenges don't fill up your reviews with things you haven't met */
const mateLink=()=>{const m=/^#mate=((?:[0-9a-f]{7}\.){10})(\d{1,2})$/.exec(location.hash);return m&&+m[2]<=10?{q:m[1].split('.').filter(Boolean),s:+m[2]}:null};
let duel=mateLink(),wait=0;
/* a link opened while the app was already going. If you're in the middle of something, it waits until you're done */
function linked(){if(!location.hash)return 0;const m=mateLink();history.replaceState({b:1},'',location.pathname+location.search);if(!m)return 1;
  duel=m;if(!D.length)return 1;if($('#page').classList.contains('on'))A.pclose();
  if(L&&!L.over){wait=1;sheet(`<h2>You've been challenged</h2><p>A mate got ${m.s} out of 10. Finish this first and it'll be waiting for you.</p><button class="btn" data-a="shut">Keep going</button>`)}else{if(L)close();hello()}return 1}
function hello(){if(duel){duel.q=[...new Set(duel.q)].filter(i=>IX.has(i));if(duel.q.length===10)return sheet(`<div style="width:130px;margin:auto">${runner('happy')}</div><h2>You've been challenged</h2><p>A mate got ${duel.s} out of 10. You'll get the same 10 questions. Reckon you can beat that?</p><button class="btn" data-a="gomate">Bring it on</button><button class="btn alt" data-a="shut">Not now</button>`);duel=null}
  if(!S.hi&&!Object.keys(S.les).length)return sheet(`<div style="width:130px;margin:auto">${runner('happy')}</div><h2>G'day. I'm Brumby.</h2><p>I fly valuable cargo around the world, and I need a co-pilot who knows their stuff. Fly the legs, learn as you go, then deliver the cargo. 17 runs and we're home.</p><p><b>How much do you want to do each day?</b></p><button class="btn" data-a="hello" data-g="100">A quick leg or two</button><button class="btn alt" data-a="hello" data-g="200">Two or three legs</button><button class="btn alt" data-a="hello" data-g="400">I'm in a hurry</button><small class="ver">${verLine()}</small>`);
  const r=useRest();if(r){draw(true);sheet(`<h2>Your streak's safe</h2><p>You missed ${r===1?'a day':'two days'}, so I used ${plural(r,'rest day')}. ${streak()} days and counting.</p><button class="btn" data-a="shut">Good on you</button>`)}else SKY.refund()}
async function boot(h){try{const[a,g,pk,st,cp,sp,fd]=await Promise.all(['lessons.json','glossary.json','packs.json','stories.json','capitals.json','specs.json','fields.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()})).concat(T.load()));
  PK=pk;D=a;ST=st;SKY.use(cp,sp,fd);W=g.sort((x,y)=>x.t.localeCompare(y.t,'en',{sensitivity:'base'}));for(const l of D){let u=uOf(l.c);if(!u)U.push(u={c:l.c,u:l.u,d:l.d,us:l.us,l:[]});u.l.push(l);LX.set(l.id,l);for(const x of l.x)if(x.k!=='t'){IX.set(x.i,x);IXC.set(x.i,l.c);IXL.set(x.i,l.id)}}
  if(!before())put(OLD);if(canSW){O.core=navigator.serviceWorker.controller?1:O.core;await version();await Promise.race([offScan(),new Promise(r=>setTimeout(r,500))])}
  if(h?.tab)tab=h.tab;draw();if(h?.L){L=h.L;L.lock=0;$('#lesson').classList.add('on');fly();if(L.kind==='exam')tick();L.over?finishBack():step()}else hello();
  offScan().then(offAuto);connect();jot();SKY.stock()}
  catch(e){MEND();if(U.length)return oops(e);note(e);console.error(e);$('#view').innerHTML='<div class="pg"><h1>Couldn\'t load the lessons</h1><p>Check your connection, then try again.</p><button class="btn" id="again">Try again</button><small class="ver">'+verLine()+'</small></div>';$('#again').onclick=()=>boot()}}
const finishBack=()=>close();
/* installing, offline use and the phone's back button: only on its own site */
const canSW=!IN_CLAUDE&&'serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost');
if(canSW){let had=!!navigator.serviceWorker.controller;coreOn(); /* the very first one to take over isn't an update */
  addEventListener('online',()=>{offAuto();look();if(U.length)SKY.stock()});addEventListener('pointerdown',()=>{touched=now()},{capture:true,passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){offAuto();look()}});setInterval(look,18e5);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)landed();had=true})}
window.UP=1;try{window.MISS||delete sessionStorage.again}catch{/* it was never set */} /* the script at the top of index.html keeps watch until now */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();askInstall=e;if(!L&&D.length&&tab==='learn')draw(true)});
addEventListener('appinstalled',()=>{askInstall=null;A.noask();offSave();sheet('<h2>Installing</h2><p>Brumby\'s Run will show up with your other apps. That can take a minute. Open it from there.</p><button class="btn" data-a="shut">Got it</button>')});
if(!IN_CLAUDE){history.replaceState({b:0},'',location.pathname+location.search);history.pushState({b:1},'');addEventListener('hashchange',linked);addEventListener('popstate',()=>{if(linked())return;let stay=1;
  if($('#sheet').classList.contains('on'))shut();else if($('#page').classList.contains('on'))A.pclose();else if(L)A.quit();else if(tab!=='learn'){tab=tab==='radio'?'review':'learn';draw()}else stay=0;
  if(stay)history.pushState({b:1},'');else history.back()})}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({tab,L:L&&!L.over?L:null}));
hot?.ready?hot.ready(boot):boot(hot?.data);
}
