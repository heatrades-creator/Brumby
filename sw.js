/* Makes the app installable and lets it work without internet.
   Lessons and pictures are saved when the app is installed. Handbook pages are saved by app.js once it's installed, or as they're opened.
   Raise the number in CORE when the app changes, or phones will never see it. A new version is saved whole, beside the old one, and only takes over
   once every file is there. So a weak signal can't leave a phone with half an update. */
const CORE='brumby-core-15', BOOK='brumby-book-1', BELL='brumby-bell';
const FILES=['./','index.html','app.js','art.js','globe.js','drills.js','planes.js','fleet.js','hangar.js','flight.js','radio.js','tower.js','trips.js','radio.json','radio.bin','lessons.json','stories.json','glossary.json','packs.json','world.json','capitals.json','app.webmanifest',
'barlow-500.woff','barlow-700.woff','barlow-condensed-700.woff','saira-stencil.woff','icon-192.png','icon-512.png','badge.png',
...[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].map(n=>`pics-${n}.bin`)];
self.addEventListener('install',e=>{self.skipWaiting();/* no-cache asks whether each file has changed, so only the changed ones are downloaded again */
  e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{const l=await caches.keys();for(const k of l)if(k.startsWith('brumby-')&&![CORE,BOOK,BELL].includes(k))await caches.delete(k);await self.clients.claim();
  /* versions 1 to 7 could leave a page running with half its files, so open it again with all of them. Don't wait for it here: it's waiting for this to finish */
  if(l.some(k=>/^brumby-core-[1-7]$/.test(k)))for(const w of await self.clients.matchAll({type:'window'}))w.navigate(w.url).catch(()=>{/* it'll be right next time it's opened */})})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const f=u.pathname.split('/').pop();
  if(u.search==='?save')return; /* app.js is saving this one itself */
  if(f.startsWith('book-')){e.respondWith((async()=>{const c=await caches.open(BOOK),h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.status===200)await c.put(e.request,r.clone());return r})());return}
  if(e.request.mode==='navigate'&&u.pathname.replace(/index\.html$/,'')!==new URL('./',location).pathname)return; /* another file, opened by itself: don't save it as the app */
  /* everything else comes from the phone. Never swap one file for a newer one here: the files only work as a set */
  e.respondWith((async()=>{const h=await(await caches.open(CORE)).match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});return h||fetch(e.request)})())});

/* ---------- reminders, and updates while the app's closed ----------
   Android wakes an installed app about twice a day, and picks when. That's enough for a nudge and a look for a new version. iPhones don't do it at all.
   There's no server: app.js leaves a note in BELL saying how things stand, because nothing here can read the saved progress. */
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5),mins=t=>t.slice(0,2)*60+ +t.slice(3,5);
function words(n,t){const miss=gap(n.upto,day(t))-1,safe=n.run>1&&(miss<1||n.run>2&&miss<=n.rest),d=n.due.filter(x=>x<=+t).length;
  return{title:safe?`Your ${n.run} day streak's waiting`:'Time to fly',body:safe&&miss>0?'A rest day has it covered so far. Fly a leg to keep it going.':d?`${d} question${d>1?'s are':' is'} ready to review.`:n.all?'A quick quiz will keep it all fresh.':'I\'ve got cargo to move and an empty seat up front.'}}
/* what to say right now, or nothing: not in quiet hours, not if they've flown today, and once a day at most. After three days away it's once a week, and after a month it stops */
function nudge(n,said,t){if(!n?.on)return;const k=day(t),m=t.getHours()*60+t.getMinutes(),a=mins(n.from),b=mins(n.to),away=gap(n.seen,k);
  if((a<=b?m>=a&&m<b:m>=a||m<b)||n.day===k||away>30||said&&said<=k&&gap(said,k)<(away>3?7:1))return;return words(n,t)}
async function remind(test){const c=await caches.open(BELL),n=await(await c.match('note'))?.json(),said=await(await c.match('said'))?.text(),t=new Date();
  if(!test&&(await self.clients.matchAll({type:'window'})).some(w=>w.visibilityState==='visible'))return;
  const w=test?words(n,t):nudge(n,said,t);if(!w)return;
  await self.registration.showNotification(w.title,{body:w.body,icon:'icon-192.png',badge:'badge.png',tag:'leg',renotify:true});if(!test)await c.put('said',new Response(day(t)))}
self.addEventListener('periodicsync',e=>e.waitUntil(Promise.all([remind(),navigator.connection?.saveData?0:self.registration.update().catch(()=>{/* no signal. It'll look again next time */})])));
self.addEventListener('message',e=>{if(e.data==='test')e.waitUntil(remind(1).then(()=>'',x=>String(x?.message||x)).then(r=>e.ports[0].postMessage(r)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(w=>w.url.startsWith(self.registration.scope));return w?w.focus():self.clients.openWindow('./')}))});
