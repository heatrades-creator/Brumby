/* Makes the app installable and lets it work without internet.
   Lessons and pictures are saved when the app is installed. Handbook pages are saved by app.js once it's installed, or as they're opened.
   Raise the number in CORE when the app changes, or phones will never see it. A new version is saved whole, beside the old one, and only takes over
   once every file is there. So a weak signal can't leave a phone with half an update. */
const CORE='brumby-core-8', BOOK='brumby-book-1';
const FILES=['./','index.html','app.js','art.js','globe.js','drills.js','hangar.js','flight.js','lessons.json','stories.json','glossary.json','packs.json','world.json','app.webmanifest',
'barlow-500.woff','barlow-700.woff','barlow-condensed-700.woff','saira-stencil.woff','icon-192.png','icon-512.png',
...[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].map(n=>`pics-${n}.bin`)];
self.addEventListener('install',e=>{self.skipWaiting();/* no-cache asks whether each file has changed, so only the changed ones are downloaded again */
  e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('brumby-')&&k!==CORE&&k!==BOOK)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const f=u.pathname.split('/').pop();
  if(u.search==='?save')return; /* app.js is saving this one itself */
  if(f.startsWith('book-')){e.respondWith((async()=>{const c=await caches.open(BOOK),h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.status===200)await c.put(e.request,r.clone());return r})());return}
  if(e.request.mode==='navigate'&&u.pathname.replace(/index\.html$/,'')!==new URL('./',location).pathname)return; /* another file, opened by itself: don't save it as the app */
  /* everything else comes from the phone. Never swap one file for a newer one here: the files only work as a set */
  e.respondWith((async()=>{const h=await(await caches.open(CORE)).match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});return h||fetch(e.request)})())});
