/* Plays the game in a real browser at both phone sizes, then tries the things that have gone wrong before:  node tools/play.js
   Add a folder to save pictures of each screen there:  node tools/play.js shots
   It needs Playwright, which Claude's cloud sessions already have. Anywhere else: npm i --no-save playwright && npx playwright install chromium */
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SHOTS=process.argv[2],KEY='gale-ground-school-1',src=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),bad=[],did=[];
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.woff':'font/woff'};
const LS=JSON.parse(src('lessons.json')),POOL=LS.flatMap(l=>l.x),SCENES=Object.values(JSON.parse(src('stories.json'))).flat();
if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});

/* the site as GitHub Pages serves it. shut() turns it off, which is flight mode: only what the phone saved can answer. "over" swaps a file for another version and "drop" cuts the connection on one, like a weak signal */
async function site(){const over={},drop=new Set(),got=[];const s=http.createServer((q,r)=>{const f=decodeURIComponent(new URL(q.url,'http://x').pathname.slice(1))||'index.html',p=path.join(ROOT,f);if(drop.has(f))return r.destroy();
    if(over[f]==null&&(!p.startsWith(ROOT)||!fs.existsSync(p)||!fs.statSync(p).isFile())){got.push([f,404]);r.writeHead(404);return r.end()}
    const b=Buffer.from(over[f]??fs.readFileSync(p)),tag='"'+crypto.createHash('md5').update(b).digest('hex')+'"',same=q.headers['if-none-match']===tag;got.push([f,same?304:200,same?0:b.length]);
    r.writeHead(same?304:200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream','etag':tag,'cache-control':'max-age=600'});r.end(same?'':b)});
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));return{url:`http://localhost:${s.address().port}/`,over,drop,got,shut(){s.close();s.closeAllConnections()}}}
const nextVer=()=>src('sw.js').replace(/brumby-core-(\d+)/,(_,n)=>'brumby-core-'+(+n+1));
const SAVE={v:1,ep:0,hi:1,days:{},les:{},srs:{},tests:{}};

let browser,own; /* the offline checks get a browser to themselves, one at a time: a busy one can be slow to wake the saved app */
/* one check: its own site, its own phone. Anything thrown, or any error in the console that wasn't expected, is a fault */
async function check(name,fn,{w=390,h=844,sw=0,quiet=0,still=1}={}){const s=await site(),c=await(sw?own:browser).newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:sw?'allow':'block',reducedMotion:still?'reduce':'no-preference',acceptDownloads:true}),errs=[];c.setDefaultTimeout(8000);
  const watch=p=>{p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()))};
  try{const p=await c.newPage();watch(p);await fn({p,c,s,watch,errs,w,save:o=>p.addInitScript(([k,v])=>localStorage.getItem(k)||localStorage.setItem(k,v),[KEY,JSON.stringify({...SAVE,...o})]),stored:q=>(q||p).evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY)});
    if(errs.length&&!quiet)throw Error('errors in the console: '+[...new Set(errs)].slice(0,3).join(' / '));did.push(name)}
  catch(e){bad.push(`${name}: ${e.message.split('\n').slice(0,3).join(' ')}`)}finally{await c.close();s.shut()}}
const is=(ok,msg)=>{if(!ok)throw Error(msg)};
const kept=async p=>{for(let i=0;i<150;i++){if(await p.evaluate(async()=>{for(const k of await caches.keys())if(k.startsWith('brumby-core-')&&(await(await caches.open(k)).keys()).length>30)return navigator.serviceWorker.controller?.state==='activated'}))return;await p.waitForTimeout(100)}throw Error('the app was never saved on the phone')};
const act=(p,a,more='')=>p.click(`[data-a="${a}"]${more}`),fits=async(p,where)=>{const o=await p.evaluate(()=>{for(const e of document.querySelectorAll('#view,#lesson.on .lb,#lesson.on .lf,#sheet.on>div,#hud'))if(e.scrollWidth>e.clientWidth+1)return(e.id||e.className)+` is ${e.scrollWidth-e.clientWidth} px too wide`});is(!o,`${where}: ${o}`)};
const snap=async(p,name)=>{if(SHOTS){await p.waitForTimeout(250);await p.screenshot({path:path.join(SHOTS,name+'.png')})}};

/* answers whatever's on screen, right or wrong, and moves on. Hands-on answers are different every time, so those just get a go */
const turn=(p,right=true)=>p.evaluate(([POOL,SCENES,right])=>{const q=s=>[...document.querySelectorAll('#lesson '+s)],t=e=>{const c=e.cloneNode(true);c.querySelector('i')?.remove();return c.textContent.trim()},hit=e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const go=q('.lf [data-a=cont]')[0];if(go)return hit(go),'card';const ops=q('.op'),names=ops.map(t),has=a=>names.includes(a),h2=q('h2')[0]?.textContent;
  if(q('[data-m]')[0]){const x=POOL.find(x=>x.k==='m'&&x.m.every(m=>has(m[0])&&has(m[1])));for(const[a,b]of x.m){hit(ops[names.indexOf(a)]);hit(ops[names.indexOf(b)])}}
  else if(q('[data-s]')[0]){const x=POOL.find(x=>x.k==='o'&&x.q===h2);for(const n of right?x.n:[...x.n].reverse())hit(ops[names.indexOf(n)]);hit(q('#chk')[0])}
  else if(q('#num')[0]){const n=q('#num')[0];n.value='1';n.dispatchEvent(new Event('input',{bubbles:true}));hit(q('#chk')[0])}
  else if(q('#sld')[0])hit(q('#chk')[0]);
  else if(q('.ldr')[0]){for(let i=0;i<9;i++){const b=q(`[data-l="${i}"]`)[0];b&&hit(b)}hit(q('#chk')[0])}
  else if(!ops.length){hit(q('[data-z]')[0]);hit(q('#chk')[0])}
  else{const d=SCENES.find(s=>s.o.every(o=>has(o[0]))),x=POOL.find(x=>x.k==='b'?x.q===h2:x.w&&has(x.a)&&x.w.every(has)&&(x.k==='f'||x.q===h2)),yes=d?d.o.find(o=>o[1]===2)[0]:x?(x.k==='b'?(x.a?'True':'False'):x.a):names[0];
    hit(right?ops[names.indexOf(yes)]:ops.find(o=>t(o)!==yes));hit(q('#chk')[0])}
  const f=q('.lf')[0];return f.classList.contains('ok')?'ok':f.classList.contains('no')?'no':'next'},[POOL,SCENES,right]);
/* flies a whole lesson. With slip, it gets one wrong on purpose first */
const flyAll=async(p,slip,see)=>{for(let i=0;i<120;i++){if(await p.$('#lesson .end'))return is(!slip,'a wrong answer was marked right');const r=await turn(p,!slip);if(r==='no')slip=0;if(see&&r!=='card')await see(r)}throw Error('the lesson never ended')};
const leave=async p=>{await act(p,'quit');if(await p.$('#sheet.on [data-a=leave]'))await act(p,'leave');is(!await p.$('#lesson.on'),'can\'t leave the lesson')};

const whole=(w,h,still)=>check(`Play it all at ${w} wide`,async({p,s,stored})=>{await p.goto(s.url);await p.waitForSelector('#sheet.on');await snap(p,`${w}-hello`);await act(p,'hello','[data-g="200"]');await fits(p,'Learn');await snap(p,`${w}-learn`);
  await act(p,'node','.btn');await act(p,'go');const seen=new Set();await flyAll(p,1,async r=>{await fits(p,'A leg');if(!seen.has(r))await snap(p,`${w}-answer-${r}`);seen.add(r)});await snap(p,`${w}-finish`);await act(p,'close');is(Object.keys((await stored()).les).length===1,'the first leg wasn\'t saved');
  await p.evaluate(()=>document.querySelector('.drop [data-a=test]').click());await act(p,'gotest');await flyAll(p);await fits(p,'A delivery');await act(p,'close');is(Object.keys((await stored()).tests).length===1,'the delivery wasn\'t saved');
  for(const t of['review','hangar','lib','me']){await p.click(`#nav [data-go=${t}]`);await fits(p,t);await snap(p,`${w}-${t}`)}
  if(SHOTS)for(const[i,a]of['ics','backup','report'].entries()){await p.evaluate(a=>document.querySelector(`#view [data-a=${a}]`).scrollIntoView({block:'center'}),a);await snap(p,`${w}-me-${i+2}`)}
  await act(p,'report');await fits(p,'Report');await snap(p,`${w}-report`);await act(p,'shut');await act(p,'load');await fits(p,'Load');await snap(p,`${w}-load`);await act(p,'shut');await act(p,'reset');await fits(p,'Start over');await act(p,'shut');
  await p.click('#nav [data-go=lib]');await act(p,'lib','[data-k=words]');await p.fill('#wq','aerofoil');is(await p.$('.gl'),'searching words found nothing');await act(p,'lib','[data-k=book]');await act(p,'read','[data-c="4"]');await p.waitForSelector('#pscr img[src]');await act(p,'pclose');
  await p.click('#nav [data-go=review]');for(const g of await p.$$eval('[data-a=drill]',b=>b.map(e=>e.dataset.g))){await act(p,'drill',`[data-g="${g}"]`);await fits(p,'Challenge '+g);await snap(p,`${w}-drill-${g}`);const r=await turn(p);is(r==='ok'||r==='no',`challenge ${g} didn't mark the answer`);await fits(p,`Challenge ${g}, marked`);await leave(p)}
  await act(p,'exam');await act(p,'goexam','[data-n="20"]');for(let i=0;i<20;i++)await turn(p,i%4);await p.waitForSelector('.tp');await fits(p,'Exam results');await snap(p,`${w}-exam`);await act(p,'close');await act(p,'vocab').catch(()=>{});
},{w,h,still});

(async()=>{const t0=Date.now();[browser,own]=await Promise.all([chromium.launch(),chromium.launch()]);await Promise.all([whole(390,844,0),whole(320,568,1),
/* ---------- things that went wrong before ---------- */
check('Two windows open at once keep each other\'s progress',async({p,c,s,watch,save,stored})=>{await save();await p.goto(s.url);const q=await c.newPage();watch(q);await q.goto(s.url);await q.waitForSelector('.mis');
  await p.click('#nav [data-go=lib]');await q.click('.mis [data-a=node]');await act(q,'go');await flyAll(q);await act(q,'close');const gold=Object.values((await stored(q)).days)[0];
  await p.click('#nav [data-go=me]');await act(p,'set','[data-k=snd]');const now=await stored();is(gold>0&&Object.values(now.days)[0]===gold&&Object.keys(now.les).length===1,'one window wiped out what the other had saved');is(now.set.snd===0,'the setting changed in the second window was lost')}),
check('Says so when the phone won\'t save',async({p,s})=>{await p.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}});await p.goto(s.url);await act(p,'hello','[data-g="200"]');is((await p.innerText('#view')).includes('isn\'t saving'),'nothing on Learn says so');await snap(p,'not-saving')}),
check('A fault never leaves you stuck',async({p,s,save})=>{await save();s.over['lessons.json']=JSON.stringify(LS.map((l,i)=>i?l:{...l,x:[l.x[0],{k:'q',i:l.x[1].i,q:'Broken'}]}));await p.goto(s.url);await p.click('.mis [data-a=node]');await act(p,'go');await p.waitForSelector('#sheet.on [data-a=report]');await snap(p,'fault');await act(p,'shut');is(!await p.$('#lesson.on'),'still stuck in the leg');await p.click('#nav [data-go=me]')},{quiet:1}),
check('Start over can be undone',async({p,s,save,stored})=>{await save({days:{'2026-01-02':900},les:{d329257:{n:1,b:100}}});await p.goto(s.url);await p.click('#nav [data-go=me]');for(let i=0;i<2;i++){await act(p,'reset');await act(p,'wipe');is(!Object.keys((await stored()).les).length,'it didn\'t clear');await p.click('#nav [data-go=me]')} /* twice, because the second copy mustn't bury the first */
  await snap(p,'old-progress');await act(p,'unwipe');const o=await stored();is(o.days['2026-01-02']===900&&o.les.d329257,'the old progress didn\'t come back')}),
check('A backup file loads on another phone',async({p,c,s,watch,save,stored})=>{await save({days:{'2026-01-02':900},les:Object.fromEntries(LS.slice(0,16).map(l=>[l.id,{n:1,b:100}]))});await p.goto(s.url);await p.waitForSelector('.mis');is((await p.innerText('#view')).includes('Back up your progress'),'no reminder to back up after 16 legs');
  const[d]=await Promise.all([p.waitForEvent('download'),act(p,'backup')]),f=await d.path();await act(p,'shut');is(!(await p.innerText('#view')).includes('Back up your progress'),'still nagging after a backup');
  await p.evaluate(()=>localStorage.clear());const q=await c.newPage();watch(q);await q.goto(s.url);await act(q,'hello','[data-g="100"]');await q.click('#nav [data-go=me]');await act(q,'load');await q.setInputFiles('#pfile',f);await q.waitForSelector('#sheet:not(.on)',{state:'attached'});is(Object.keys((await stored(q)).les).length===16,'the file didn\'t load')}),
check('The daily reminder is a proper calendar entry',async({p,s,save})=>{await save();await p.goto(s.url);await p.click('#nav [data-go=me]');await p.fill('#rt','06:15');const[d]=await Promise.all([p.waitForEvent('download'),act(p,'ics')]),t=fs.readFileSync(await d.path(),'utf8');is(/DTSTART:\d{8}T061500\r\n/.test(t)&&/RRULE:FREQ=DAILY\r\n/.test(t)&&/BEGIN:VALARM/.test(t)&&t.endsWith('END:VCALENDAR\r\n')&&t.split('\r\n').every(l=>l.length<=75),'the calendar file is wrong');
  await p.evaluate(()=>{window.open=u=>{window.went=u}});await act(p,'gcal');const u=new URL(await p.evaluate(()=>window.went));is(/T061500\/\d{8}T062500$/.test(u.searchParams.get('dates'))&&u.searchParams.get('recur')==='RRULE:FREQ=DAILY','the Google Calendar link is wrong')}),
check('A report says which question, and nothing about you',async({p,s,save})=>{await save({days:{'2026-01-02':900}});await p.goto(s.url);await p.click('.mis [data-a=node]');await act(p,'go');while(await turn(p,false)==='card');await act(p,'report');await p.fill('#rp','The answer looks wrong');await p.evaluate(()=>{window.open=u=>{window.went=u}});await act(p,'gitrep');
  const u=new URL(await p.evaluate(()=>window.went)),b=u.searchParams.get('body');is(u.searchParams.get('title')==='The answer looks wrong'&&/Question [0-9a-f]{7}: /.test(b)&&b.includes('Marked right: '),'the report doesn\'t say which question');is(!b.includes('900')&&!b.includes('2026-01-02'),'the report gives away progress');is(await p.$('#lesson.on'),'reporting threw you out of the leg')}),
(async()=>{await check('A new version while you\'re busy waits, then offers a restart',async({p,s,save})=>{await p.clock.install();await save();await p.goto(s.url);await kept(p);s.got.length=0;await p.clock.fastForward(20000);await p.click('.mis [data-a=node]');await act(p,'go');
  s.over['sw.js']=nextVer();s.over['app.js']=src('app.js').replace("'Practise'","'Brandnew'");await p.clock.fastForward(90000);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await p.waitForSelector('#new.on',{state:'attached',timeout:15000});is(await p.$('#lesson.on'),'it threw you out of the leg');const big=s.got.filter(g=>g[1]===200).map(g=>g[0]);is(!big.some(f=>/pics|lessons/.test(f)),'it downloaded files that hadn\'t changed: '+big.join(', '));
  await act(p,'quit');await snap(p,'new-version');await act(p,'restart');await p.waitForFunction(()=>document.querySelector('#nav')?.innerText.includes('Brandnew'))},{sw:1});
await check('Half an update never breaks flight mode',async({p,c,s,save})=>{await save();await p.goto(s.url);await kept(p);s.over['sw.js']=nextVer().replace("'app.js',","'app.js','newbit.js',");s.over['newbit.js']='window.NEWBIT=1';s.over['index.html']=src('index.html').replace('<script src="app.js">','<script src="newbit.js"></script><script src="app.js">');s.over['app.js']="if(!window.NEWBIT)throw Error('half an update');\n"+src('app.js');
  s.drop.add('newbit.js');await p.reload();await p.waitForSelector('.mis');await p.waitForTimeout(1500);await p.close();s.shut();const q=await c.newPage();await q.goto(s.url);await q.waitForSelector('.mis')},{sw:1,quiet:1});
await check('Works in flight mode, pictures and all',async({p,s,save})=>{await save();await p.goto(s.url);await kept(p);s.shut();await p.reload();await p.click('.mis [data-a=node]');await act(p,'go');await p.waitForSelector('.fig img[src]')},{sw:1})})()]);
await Promise.all([browser.close(),own.close()]);console.log(`${did.length} of ${did.length+bad.length} passed in ${Math.round((Date.now()-t0)/1000)} s\n- ${did.join('\n- ')}`);if(bad.length){console.log(`\n${bad.length} to fix:\n- ${bad.join('\n- ')}`);process.exitCode=1}else console.log('\nAll good.')})();
