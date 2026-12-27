/* Makes the app installable and lets it work without internet.
   Lessons and pictures are saved when the app is installed. Handbook pages are saved by app.js once it's installed, or as they're opened, and models.js saves each plane's 3D model as she's earned.
   Run tools/stamp.js when the app changes, or phones will never see it. It raises the number in CORE and writes SUMS. A new version is saved whole, beside the old one,
   and only takes over once every file is there. So a weak signal can't leave a phone with half an update. */
const CORE='brumby-core-25', BOOK='brumby-book-1', BELL='brumby-bell', PLANE='brumby-plane-1';
const FILES=['./','index.html','app.js','art.js','globe.js','drills.js','rockets.js','fleet.js','when.js','load.js','wind.js','models.js','sides.bin','tops.bin','three.min.js','hangar.js','flight.js','radio.js','tower.js','trips.js','radio.json','radio.bin','lessons.json','stories.json','glossary.json','packs.json','world.json','capitals.json','fields.json','specs.json','app.webmanifest',
'barlow-500.woff','barlow-700.woff','barlow-condensed-700.woff','saira-stencil.woff','icon-192.png','icon-512.png','badge.png',
...[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].map(n=>`pics-${n}.bin`)];
/* a fingerprint of each file, from tools/stamp.js */
const SUMS={
'index.html':'296c03d15e','app.js':'1d4dad0c13','art.js':'a7b7a48095','globe.js':'4392d8ed57','drills.js':'bf7d87dbe7','rockets.js':'e649023bc8',
'fleet.js':'6604ea8896','when.js':'ac040c11e5','load.js':'c9506e4a3f','wind.js':'343ede4d46','models.js':'011087fdf2','sides.bin':'e0ffdf070f',
'tops.bin':'7a9aa3b98e','three.min.js':'9274bbcec8','hangar.js':'078281b269','flight.js':'d424b24338','radio.js':'6c31fe074e','tower.js':'7e8834e54e',
'trips.js':'0a56b108ed','radio.json':'146924caf8','radio.bin':'285e97d30e','lessons.json':'f6959b1e60','stories.json':'d2ca92006d','glossary.json':'1f0c93c6e4',
'packs.json':'64814e241e','world.json':'5334652c06','capitals.json':'f8c1d1b318','fields.json':'caae5f239e','specs.json':'5146dc3552','app.webmanifest':'f1ce5d35fe',
'barlow-500.woff':'26b4e413d7','barlow-700.woff':'7dd3b3f155','barlow-condensed-700.woff':'00e8437777','saira-stencil.woff':'0068594ab0','icon-192.png':'4000d37f02','icon-512.png':'3f76c96983',
'badge.png':'78cc71c759','pics-1.bin':'64563a396a','pics-2.bin':'287e6296c0','pics-3.bin':'3f962b1703','pics-4.bin':'a33cbc1712','pics-5.bin':'e4de1aec70',
'pics-6.bin':'7d543abde1','pics-7.bin':'bdc3ec841d','pics-8.bin':'66834d928f','pics-9.bin':'7902eb83d4','pics-10.bin':'e36982c22b','pics-11.bin':'571ec7f508',
'pics-12.bin':'63d3439354','pics-13.bin':'8366cebd44','pics-14.bin':'f3d2929b55','pics-15.bin':'d1b03dbf55','pics-16.bin':'8a77fb41f1','pics-17.bin':'37bb9f7b1b'};
const sum=async r=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].slice(0,5).map(b=>b.toString(16).padStart(2,'0')).join('');
/* fills this version's own cache. GitHub marks every file as new each time it publishes, so go by the fingerprint: a file the phone already has is copied across, and only the rest are downloaded.
   Just after publishing it can also hand out an old copy of a file, and the fingerprint catches that too. What's saved stays saved, so if this stops part way, the next try carries on from there */
async function fill(){const c=await caches.open(CORE),was=[c];for(const k of await caches.keys())if(k!==CORE&&k.startsWith('brumby-core-'))was.push(await caches.open(k));
  const got=await Promise.allSettled(FILES.map(async f=>{const want=SUMS[f==='./'?'index.html':f];for(const o of was){const h=await o.match(f);if(h&&await sum(h.clone())===want)return o===c||c.put(f,h)}
    for(let i=0;;i++)try{const r=await fetch(new Request(f,{cache:'no-cache'}));if(r.status!==200)throw Error(`${f}: ${r.status}`);if(await sum(r.clone())!==want)throw Error(f+' is an old copy');return await c.put(f,r)}catch(x){if(i>1)throw x;await new Promise(ok=>setTimeout(ok,i?2400:800))}}));
  const bad=got.find(g=>g.reason);if(bad)throw bad.reason}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(fill())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{const l=await caches.keys();for(const k of l)if(k.startsWith('brumby-')&&![CORE,BOOK,BELL,PLANE].includes(k))await caches.delete(k);await self.clients.claim();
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
self.addEventListener('message',e=>{if(e.data==='swap')e.waitUntil(self.skipWaiting());if(e.data==='test')e.waitUntil(remind(1).then(()=>'',x=>String(x?.message||x)).then(r=>e.ports[0].postMessage(r)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(w=>w.url.startsWith(self.registration.scope));return w?w.focus():self.clients.openWindow('./')}))});
