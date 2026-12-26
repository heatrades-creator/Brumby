/* Dot's side of the app: the radio screen, holding the button to talk, the results, and her plan. The calls themselves are in radio.js.
   app.js makes one of these and hands it what it needs. H.S is the save and H.L is whatever's being played. */
const TOWER=H=>{
const{$,$$,esc,ic,shuf,plural,sheet,shut,note,get,put,dk}=H,F=RADIO.F,IDS=Object.keys(F),{dot,runner}=ART;
/* text only: nothing plays, the microphone's never asked for, and you tap or type. 1 is tapping, 2 is typing */
const tx=()=>H.S.set.txt||0,loud=()=>H.S.set.snd&&!tx(),snd=c=>{if(!tx())H.snd(c)};
const SPEED=['Slow','Real speed','Test'],SPD=()=>tx()?['Dot\'s words stay on the screen','Dot\'s words show for a moment, then go','The same, with no examples and no second goes']:['Nice and slow, with the words on screen','As quick as a real tower, by ear','No words, no examples and no second goes'];
const rec=f=>H.S.rd[f]||{n:0,b:0,s:0,t:0};
const nm=f=>F[f].t.replace(/^The o/,'O'); /* for lists, where "The outback strip" reads oddly */
const line=l=>l[Math.random()*l.length|0];

/* ---------- Dot's five questions, and the plan she makes from the answers ----------
   Each answer changes something: where you start, what's in the plan, how often she calls you back, how long the plan is, and what help you get. */
const ASK=[['How far along are you?',['Not flying yet','Before my first solo','Past my first solo','I have my licence','Learning to fly on instruments']],
['What do you want most?',['To pass my flight test','To stop freezing up','To use busier airports','To get my instrument rating','To get back into it']],
['How often do you fly?',['Every week','A few times a month','Once a month or less','I haven\'t started']],
['When\'s your flight test?',['This month','In one to three months','Later than that','I don\'t have one planned']],
['What\'s the hardest part?',['They talk too fast','Reading it all back','Knowing what to say','I freeze up','Accents and English']]];
const FIRST=[['strip','dep','arr'],['strip','dep','arr'],['dep','arr','strip'],['dep','ff','del'],['del','ifr','dep']],WANT=[['dep','arr','sos'],['strip','dep','sos'],['del','ff'],['ifr','del'],['dep','arr','ff']],AGAIN=[14,7,4,3];
const HELP=['I\'ll slow right down, and I\'ll leave the words up at real speed too.','I\'ll show you how many pieces to read back, so you know when you\'ve missed one.','You\'ll get to hear Brumby make each call before you do.','You get two goes at every call before it counts. Nobody\'s watching.','I\'ll keep the words up while I talk, and slow right down.'];
const ans=()=>H.S.rp.a?.length===5?H.S.rp.a:null,help=()=>ans()?ans()[4]:-1;
const day=(k,n)=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()+n);return d},gone=k=>Math.max(0,Math.round((Date.parse(dk())-Date.parse(k))/864e5));
function plan(){const a=ans();if(!a)return null;const days=a[3]===0?7:14,fl=[...new Set([...FIRST[a[0]].slice(0,2),...WANT[a[1]],...FIRST[a[0]]])].slice(0,4),[x,y]=days===7?[2,5]:[4,12];
  return{days,fl,start:H.S.rp.d,end:day(H.S.rp.d,days-1),st:[{t:'Get the hang of it',d:`Days 1 to ${x}`,m:0,f:fl.slice(0,2)},{t:'Real tower speed',d:`Days ${x+1} to ${y}`,m:1,f:fl},{t:'Test mode',d:'The last two days',m:2,f:fl.slice(0,2)}]}}
const stale=f=>{const r=rec(f);return r.b>0&&H.now()-r.t>(ans()?AGAIN[ans()[2]]:10)*864e5};
/* what to fly next: something you're getting rusty on, then the plan, then whatever's furthest behind */
function next(){const old=IDS.filter(stale).sort((a,b)=>rec(a).t-rec(b).t)[0];if(old)return{f:old,m:Math.min(rec(old).b,2),old:1};const p=plan();
  if(p)for(const s of p.st)for(const f of s.f)if(rec(f).b<=s.m)return{f,m:s.m};
  for(const m of[0,1,2])for(const f of IDS)if(rec(f).b<=m)return{f,m};return{f:line(IDS),m:2,all:1}}
const when=d=>d.toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'});
function planBox(){const p=plan();if(!p)return `<div class="box"><h2>Want a plan?</h2><p>Dot has five quick questions. Then she'll work out what to fly first, how fast, and what help you need.</p><button class="btn alt" data-a="rask">Ask me</button></div>`;
  const n=gone(p.start)+1,over=n>p.days,all=p.st.every(s=>s.f.every(f=>rec(f).b>s.m));
  return `<div class="box"><h2>Your ${p.days} days with Dot</h2><p>${all?'You\'ve done the lot. Dot\'s telling everyone at the aero club.':over?`The ${p.days} days are up, but there's no rush. Pick up where you left off.`:`Day ${n} of ${p.days}. You'll be done by ${when(p.end)}.`}</p>${p.st.map(s=>{const d=s.f.filter(f=>rec(f).b>s.m).length;return `<div class="stg ${d===s.f.length?'on':''}">${ic(d===s.f.length?'tick':'tower')}<div><b>${s.t}</b><small>${s.d}. ${s.f.map(nm).join(', ')}</small></div><em>${d} of ${s.f.length}</em></div>`}).join('')}<p>"${HELP[help()]}"</p><p class="fine">It's practice, not a promise. Your instructor and examiner have the final word.</p><button class="lnk" data-a="rask">Change my answers</button></div>`}
let q5=[];
function ask(){const n=q5.length,[q,l]=ASK[n];sheet(`<div class="dq">${dot('idle','b')}<div><small>Question ${n+1} of ${ASK.length}</small><h2>${q}</h2></div></div>${l.map((o,i)=>`<button class="op" data-a="rans" data-n="${i}">${o}</button>`).join('')}<button class="lnk" data-a="shut">Skip the questions</button>`)}

/* ---------- where it shows up in the app ---------- */
const flown=()=>IDS.some(f=>rec(f).n);
function blurb(){const{f,m,old,all}=next();return !flown()?'Talk to a tower and hear it talk back. Dot tells you what you missed.':all?'You\'ve passed the lot in Test mode. Dot\'s run out of things to say, nearly.':old?`You're getting rusty on "${F[f].t}". Have another go.`:`Next: ${nm(f)}, ${SPEED[m].toLowerCase()}.`}
const hail=()=>tx()?[ic('words'),'Text Dot']:[ic('mic'),'Talk to Dot'];
const card=()=>`<button class="box rcard" data-go="radio">${dot('happy','b')}<div><h2>On the radio with Dot</h2><p>${blurb()}</p><span>${hail().join('')}</span></div></button>`;
const row=()=>`<button class="row rrow" data-go="radio">${dot('happy','b')}<div><b>On the radio with Dot</b><small>${blurb()}</small></div>${ic('r')}</button>`;
const txSw=f=>`<button class="sw" role="switch" aria-checked="${!!tx()}" data-a="rtext" ${f?`data-f="${f}"`:''}><span><b>Text only</b>${f?'<small>No sound and no microphone</small>':''}</span><i></i></button>`;
function view(){const{f,m,old}=next(),p=IDS.filter(k=>rec(k).b).length;return `<div class="pg"><button class="lnk bk" data-go="review">${ic('l')}Practise</button><h1>On the radio</h1>
<div class="say">${dot(flown()?'happy':'idle')}<div>${!flown()?'G\'day. I\'m Dot, and I run the tower at Wattle Creek. I\'ve heard every mistake there is, so don\'t be shy.':old?`It's been a while since "${F[f].t}". Radio work goes stale faster than scones.`:p===IDS.length?'Every flight passed. I\'d better find myself something else to grumble about.':'Kettle\'s on. Ready when you are.'}</div></div>
<button class="btn sp2" data-a="rflight" data-f="${f}">${hail()[0]}<span>${hail()[1]}<small>${nm(f)}, ${SPEED[m].toLowerCase()}</small></span></button>
<div class="box">${txSw()}<p>For when you're out in public, or just don't feel like talking. There's no sound and no microphone. Read what Dot says, then tap or type your reply. It counts the same.</p></div>${planBox()}
<h2 class="sec">Flights</h2>${IDS.map(k=>{const r=rec(k);return `<button class="row" data-a="rflight" data-f="${k}" style="--uc:${H.COL[F[k].col][0]}"><i>${ic(k==='sos'?'flame':k==='strip'?'path':'tower')}</i><div><b>${F[k].t}</b><small>${stale(k)?'Getting rusty. ':''}${F[k].s}</small></div>${H.stars(r.b)}</button>`}).join('')}
<div class="box"><h2>How Dot marks you</h2><p>You start with 100. Miss something that matters, like a runway, and it's critical and costs 15. Small slips cost 3. Your first go at each call is the one that counts. You pass with ${RADIO.PASS} or more and nothing critical. One star for slow, two for real speed and three for Test mode.</p></div>
${tx()?'':SR?`<div class="box"><h2>Talking out loud</h2><button class="sw" role="switch" aria-checked="${mic()===1}" data-a="rmic"><span>Hold the button and talk</span><i></i></button><p>Your phone turns your voice into words, so Dot can check them. It usually needs a signal for that. With this off, you tap the words instead.</p></div>`:'<div class="box"><h2>Talking out loud</h2><p>This phone or browser can\'t turn your voice into words, so you\'ll tap them instead. Say them out loud anyway. It\'s the best practice there is.</p></div>'}
<p class="fine">The calls follow chapter 5 of CASA's Visual Flight Rules Guide. Dot, Wattle Creek, Emu Flat and Banksia are made up, and so are the voices, which come from a computer. CASA didn't make or approve this. Listen to a real tower too.</p></div>`}

/* ---------- sound ---------- */
let IX={},au=null,seq=0,done=null;
/* the lessons still open if this one file is missing. Dot just goes quiet, and says so */
const load=async()=>{try{const r=await fetch('radio.json');if(!r.ok)throw Error('radio.json');IX=await r.json()}catch(e){note(e)}};
/* phones only let sound start from a tap, so the first tap plays a moment of silence, and after that Dot can talk when she likes */
const HUSH='data:audio/wav;base64,'+btoa('RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x90\x01\0\0'+'\x80'.repeat(400)); /* a twentieth of a second of silence */
const wakeUp=()=>{try{au??=new Audio();au.src=HUSH;au.play().catch(()=>{/* it'll ask for a tap later */})}catch(e){note(e)}};
const lamp=(k,on)=>{const p=$('#lesson .rx');if(p)p.classList.toggle(k,!!on)};
function quiet(){seq++;if(au)au.pause();done?.();done=null;lamp('rxon',0);lamp('txon',0)}
const rate=()=>H.L.mode?1.14:[0,4].includes(help())?.8:.92;
/* plays one line after another, after a short wait if there is one. Returns 1 if it got to the end */
async function play(list,r=1,wait=0){quiet();const me=seq;au??=new Audio();if(wait){lamp('txon',1);await new Promise(ok=>setTimeout(ok,wait));if(me!==seq)return 0;lamp('txon',0)}try{for(const[w,t]of list){const c=IX[RADIO.key(w,t)];if(!c)throw Error('No recording of: '+t);const b=await H.pack('radio.bin');if(me!==seq)return 0;
    const u=URL.createObjectURL(b.slice(c[0],c[0]+c[1],'audio/mpeg')),k=w==='bru'?'txon':'rxon';lamp(k,1);await new Promise((ok,no)=>{done=ok;au.onended=ok;au.onerror=()=>no(Error('This phone can\'t play the sound'));au.src=u;au.defaultPlaybackRate=au.playbackRate=r;au.play().catch(e=>e?.name==='AbortError'?ok():no(e))}).finally(()=>setTimeout(()=>URL.revokeObjectURL(u),3e4)); /* not straight away. If you've hurried on, the phone might still be loading it */
    if(me!==seq)return 0;lamp(k,0)}return 1}
  catch(e){if(me!==seq)return 0;lamp('rxon',0);lamp('txon',0);const tap=e?.name==='NotAllowedError';if(!tap)note(e);if(H.L?.kind==='radio'&&!H.L.over){if(!tap){H.L.show=1;talk()}const s=$('#rsay');if(s){s.classList.add('ask');s.lastChild.textContent=tap?'Tap to listen':'No sound. Try again'}}return 0}}

/* ---------- talking ----------
   The phone's own speech service writes down what it hears. We only ever get the words, and they go no further than this screen. */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,MIC='brumby-mic';
const mic=()=>SR?get(MIC)?.on:0; /* 1 yes, 0 no, undefined if we've never asked */
let sr=null,down=0,then=null;
const micAsk=go=>{then=go;sheet(`<div class="dq">${dot('happy','b')}<div><h2>Want to say it out loud?</h2></div></div><p>Hold the button, make your call and let go, just like the real thing. Dot checks every word.</p><p>Your phone will ask if the app can use the microphone. Its own speech service, usually Google's or Apple's, turns your voice into words, and that mostly needs a signal. Brumby's Run doesn't record you or keep anything you say.</p><button class="btn" data-a="rmicon">${ic('mic')}Turn on the microphone</button><button class="btn alt" data-a="rmicoff">Not now. I'll tap the words</button>`)};
const WHY={'not-allowed':'The microphone is turned off for this app. You can turn it back on in your phone\'s settings.','service-not-allowed':'This phone won\'t let the app turn your voice into words.','audio-capture':'The phone couldn\'t find a microphone.',network:'Your phone needs a signal to turn your voice into words.','language-not-supported':'Your phone can\'t do this in English yet.'};
/* Android can hand back "wattle", "wattle creek" and "wattle creek ground" as three separate things. That's one thing, still arriving */
const joined=l=>l.reduce((o,t)=>{const p=o.at(-1);if(p&&t.toLowerCase().startsWith(p.toLowerCase()))o[o.length-1]=t;else if(t)o.push(t);return o},[]).join(' ');
/* listens until stop(). Gives back every version of what it might have heard, best first, or the reason it couldn't */
function listen(live){let err='',all=[],stopped;const r=new SR();r.lang='en-AU';r.continuous=true;r.interimResults=true;r.maxAlternatives=3;
  const over=new Promise(ok=>{r.onresult=e=>{const l=[...e.results];all=[0,1,2].map(i=>joined(l.map(x=>(x[i]||x[0]).transcript.trim())));live?.(all[0])};r.onerror=e=>{err=e.error};r.onend=()=>{clearTimeout(stopped);ok({all:[...new Set(all)].filter(Boolean),err})}});
  r.start();return{over,stop(){try{r.stop()}catch{}stopped=setTimeout(()=>{try{r.abort()}catch{}},4000)},r}}
async function micOn(){try{const l=listen();l.r.onstart=()=>l.r.abort();const{err}=await l.over;if(err&&err!=='aborted'&&err!=='no-speech'){if(err!=='network')put(MIC,{on:0});return WHY[err]||'The phone couldn\'t start the microphone.'}put(MIC,{on:1});return ''}catch(e){note(e);put(MIC,{on:0});return 'The phone couldn\'t start the microphone.'}}
function press(){const L=H.L;if(sr||L?.kind!=='radio'||L.mk||L.over)return;quiet();try{sr=listen(t=>{const e=$('#live');if(e)e.textContent=t})}catch(e){note(e);return heard({all:[],err:'start'})}
  down=H.now();lamp('txon',1);$('#ptt')?.classList.add('on');const s=$('#ptt span');if(s)s.textContent='Let go to send';snd('tap');const me=sr;sr.over.then(x=>{if(sr===me){sr=null;heard(x)}}).catch(H.oops)}
const release=()=>{if(sr)sr.stop()};
function heard({all,err}){lamp('txon',0);const L=H.L;if(L?.kind!=='radio'||L.over||L.mk)return;const b=$('#ptt');if(b){b.classList.remove('on');$('#ptt span').textContent='Hold to talk'}
  const say=t=>{const e=$('#live');if(e){e.textContent=t;e.classList.remove('vh');low()}};
  if(!all.length){if(WHY[err]){if(err!=='network')put(MIC,{on:0});L.tap=1;tray();return say(WHY[err]+' Tap the words instead.')}return say('Nothing came through. Hold the button the whole time you\'re talking.')}
  const y=call(),bad=RADIO.hear(y,all);L.log.push({w:'you',t:all[0]});
  if(bad.length&&!L.spoke){L.spoke=1;L.log.at(-1).tag='mid|This is what came through';talk();tray();return say(`I missed ${bad.length>1?'a few bits':'something'}, or the phone did. This one doesn't count. Say it again, or tap it.`)}
  result(bad)}

/* ---------- a flight ---------- */
const call=(n=H.L.done)=>RADIO.call(H.L.fl,n,H.L.vi);
function start(f,m){const r=rec(f);if(!tx()){wakeUp();H.pack('radio.bin').catch(note)}H.begin({kind:'radio',fl:f,mode:m,vi:r.n%3,n:F[f].c.length,done:0,res:[],log:[],xp:0,combo:0,mx:0,right:0,map:innerHeight>700?1:0})}
/* the pieces of a call, right and wrong, mixed up */
const bits=y=>[...y.r,...y.x].map(p=>p.t);
function step(){const L=H.L,y=call();H.cur({k:'r',i:y.id,q:y.q||y.at,a:y.a});Object.assign(L,{ch:shuf((y.r?bits(y):[y.a,...y.w]).map((_,i)=>i)),pick:[],mk:0,tries:0,spoke:0,again:0,show:0,tap:L.tap||0,ex:0,ty:''});
  L.log=L.log.slice(-2).map(b=>({...b,old:1}));for(const[w,t]of y.hear)L.log.push({w,t});paint();glance();const me=seq;if(loud()&&y.hear.length)setTimeout(()=>{if(H.L===L&&!L.mk&&me===seq)play(y.hear,rate())},500)} /* seq moves on if you've pressed anything, so she never talks over you */
const stay=()=>{const L=H.L;return L.show||L.mode===0||L.mode===1&&[0,4].includes(help())},words=()=>stay()||H.L.mk||(tx()?H.L.pk:!H.S.set.snd);
/* text only, past Slow: Dot's words stay up about as long as she'd take to say them, then go. Otherwise you'd only be copying them out */
let fade;function glance(){const L=H.L,y=call();if(!tx()||!y.hear.length)return;clearTimeout(fade);L.pk=1;talk();lamp('rxon',1);fade=setTimeout(()=>{if(H.L!==L||L.mk||L.over||call().id!==y.id)return;L.pk=0;lamp('rxon',0);if(!stay())talk()},Math.max(4e3,y.hear.map(h=>RADIO.spoken(h[1])).join(' ').split(' ').length*400))}
function paint(){const L=H.L,y=call();$('#lesson').innerHTML=`<div class="rtop"><div class="rh"><button data-a="quit" aria-label="Leave">${ic('x')}</button><div class="segs" role="progressbar" aria-label="Calls made" aria-valuenow="${L.done}" aria-valuemax="${L.n}">${Array.from({length:L.n},(_,i)=>`<i class="${L.res[i]?L.res[i].some(x=>x.c)?'no':L.res[i].length?'mid':'ok':i===L.done?'now':''}"></i>`).join('')}</div><button data-a="rmap" aria-label="Map" aria-pressed="${!!L.map}">${ic('map')}</button></div>
<div class="rx"><div><b>${y.u}</b><em>${y.f}</em></div><div class="wv" aria-hidden="true">${'<i></i>'.repeat(17)}</div><div class="leds"><span class="r">RX</span><span class="t">TX</span></div></div></div>
<div class="lb rb pop"><div class="mapw" ${L.map?'':'hidden'}>${RADIO.map(y.m,y.tr)}</div><div class="talk" role="log" id="talk"></div></div><div class="lf rf" id="rf"></div>`;talk();tray()}
const NAME={dot:()=>call().u,ztq:()=>'Another pilot',you:()=>'You',bru:()=>'Brumby'};
const low=()=>{const s=$('.rb');if(s)s.scrollTop=s.scrollHeight};
/* what's been said. Where you are goes just above the newest part, so it's always in view */
function talk(){const L=H.L,t=$('#talk');if(!t)return;const at=`<p class="sit">${ic('plane')}<span>${esc(call().at)}</span></p>`,row=b=>{const hid=!b.old&&(b.w==='dot'||b.w==='ztq')&&!words(),[c,g]=(b.tag||'').split('|');return `<div class="bb ${b.w} ${b.old?'old':''}"><small>${b.old&&b.u||NAME[b.w]()}</small><p>${hid?tx()&&L.mode===2?`<button data-a="rsay">${ic('loop')}Say again</button>`:`<button data-a="rwords" ${L.mode===2?'disabled':''}>${ic(tx()?'words':'ear')}${L.mode===2?'Listen for it':'Show the words'}</button>`:esc(b.t)}</p>${g?`<span class="tag ${c}">${esc(g)}</span>`:''}</div>`};t.innerHTML=L.log.filter(b=>b.old).map(row).join('')+at+L.log.filter(b=>!b.old).map(row).join('');low()}
/* the bottom of the screen: pieces to tap, or a button to hold */
function tray(){const L=H.L,y=call(),f=$('#rf');if(!f)return;const say=y.hear.length&&!(tx()&&stay())?`<button class="pgl" data-a="rsay" id="rsay">${ic(tx()?'loop':'ear')}<span>Say again</span></button>`:'',ex=y.r&&L.mode<2?`<button class="pgl" data-a="rex">${ic('words')}<span>${help()===2&&!L.ex?(tx()?'See':'Hear')+' Brumby first':'Example'}</span></button>`:'',talkin=mic()===1&&!L.tap&&y.r&&!tx(),flip=t=>`<button class="pgl" data-a="rtype">${ic('abc')}<span>${t}</span></button>`;f.className='lf rf';
  if(!y.r)f.innerHTML=`<h3>${esc(y.q)}</h3><div class="ops tight">${L.ch.map(i=>`<button class="op" data-a="rpick" data-n="${i}">${esc([y.a,...y.w][i])}</button>`).join('')}</div>${say?`<div class="pgr">${say}</div>`:''}`;
  else if(talkin)f.innerHTML=`<p id="live" role="status">${y.hear.length?'Read it back, and finish with your callsign.':'Your call. Say it like you mean it.'}</p><button id="ptt" class="ptt">${ic('mic')}<span>Hold to talk</span></button><div class="pgr">${say}${ex}<button class="pgl" data-a="rtap"><span>Tap instead</span></button></div>`;
  else if(tx()===2)f.innerHTML=`<div class="pgr">${say}${ex}${flip('Tap instead')}</div><p id="live" role="status" class="vh"></p><div class="ty"><textarea id="typ" rows="2" maxlength="300" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Your call" placeholder="${y.hear.length?'Read it back':'Make your call'}${help()===1&&L.mode<2?`, in ${plural(y.r.length,'piece')}`:''}. BRU will do for your callsign.">${esc(L.ty)}</textarea><button class="btn" id="tys" data-a="rsendt" ${L.ty.trim()?'':'disabled'}>Send</button></div>`,low();
  else f.innerHTML=`<div class="pgr">${say}${ex}${tx()?flip('Type instead'):SR?`<button class="pgl" data-a="rtalk">${ic('mic')}<span>Talk instead</span></button>`:''}</div><p id="live" role="status" class="vh"></p><div class="cs" id="cs"></div><div class="ch" id="ch"></div><button class="btn" id="rsend" data-a="rsend" disabled>${tx()?'':ic('mic')}Send</button>`,strip();low()}
function strip(){const L=H.L,y=call(),b=bits(y),n=help()===1&&L.mode<2?Math.max(0,y.r.length-L.pick.length):0;
  $('#cs').innerHTML=L.pick.map(i=>`<button class="chip in" data-a="rout" data-n="${i}" aria-label="Take out: ${esc(b[i])}">${esc(b[i])}</button>`).join('')+'<i></i>'.repeat(n)||`<span>${y.hear.length?'Read it back. Tap the pieces in order.':'Make your call. Tap the pieces in order.'}</span>`;
  $('#ch').innerHTML=L.ch.filter(i=>!L.pick.includes(i)).map(i=>`<button class="chip" data-a="rin" data-n="${i}">${esc(b[i])}</button>`).join('');$('#rsend').disabled=!L.pick.length;$('#cs').scrollTop=1e4}

/* ---------- marking ---------- */
function result(bad){const L=H.L,y=call(),first=!L.res[L.done],crit=bad.some(x=>x.c),test=L.mode===2,free=first&&bad.length&&help()===3&&!test&&!L.again;L.tries++;
  if(free){L.again=1;L.log.at(-1).tag='mid|Have another go';talk();L.pick=[];if(y.hear.length&&loud())play(y.hear,rate());tray();glance();if(y.r)$('#live').classList.remove('vh');const e=$('#live'),t=`${bad[0].h}. That one was free, so take a breath and try again.`;if(e)e.textContent=t;else $('#rf h3').textContent=`${t} ${y.q}`;return}
  if(first){L.res[L.done]=bad;if(!bad.length)L.right++;L.combo=bad.length?0:L.combo+1;L.mx=Math.max(L.mx,L.combo)}
  L.xp+=crit?0:first?10:5;L.mk=1;const back=y.hear.length&&crit&&!test&&y.r;L.log.at(-1).tag=!bad.length?'ok|Clean call':crit?`no|${bad.find(x=>x.c).h}`:'mid|Got through, but untidy';
  if(back)L.log.push({w:'dot',t:RADIO.SAY.again+' '+y.hear.map(h=>h[1]).join(' ').replace(/^Bravo Romeo Uniform, (Wattle Creek \w+, |Outback Centre, |Banksia \w+, )?(\w)/,(_,u,c)=>c.toUpperCase())});
  talk();snd(crit?'no':bad.length?'tap':'ok');if(back&&loud())play([['dot',RADIO.SAY.again],...y.hear],rate(),700);$$('.segs i')[L.done].className=L.res[L.done].some(x=>x.c)?'no':L.res[L.done].length?'mid':'ok';
  const c=crit?'no':bad.length?'mid':'ok',retry=crit&&!test,told=bad.length&&(!retry||L.tries>1)&&y.r,f=$('#rf');f.className='lf rf pop '+c;
  f.innerHTML=`<h3>${ic(c==='ok'?'tick':c==='mid'?'flame':'x')}${c==='ok'?line(['Clean call','Loud and clear','Spot on','Too easy']):crit?'Not quite':'Nearly tidy'}</h3>${bad.map(x=>`<p class="ft">${x.c?'<em>Critical</em>':''}<b>${esc(x.h)}.</b> ${esc(x.b)}</p>`).join('')}${told?`<p><b>The call:</b> "${esc(y.a)}"</p>`:''}<p class="why">${esc(y.n)}</p><div class="pgr">${y.r&&!(tx()&&(told||!bad.length))?`<button class="pgl" data-a="rhear" data-n="${L.done}">${ic(tx()?'words':'ear')}<span>${tx()?'See':'Hear'} it done</span></button>`:''}<span class="src">CASA, page ${y.p}</span><button class="pgl" data-a="report">Report this</button></div>
  ${retry?`<button class="btn" data-a="ragain" style="--c:var(--no);--d:var(--nod)">Have another go</button>${L.tries>1?'<button class="btn alt" data-a="rnext">Move on</button>':''}`:`<button class="btn" data-a="rnext" ${c==='mid'?'':`style="--c:var(--${c});--d:var(--${c}d)"`}>${L.done+1<L.n?'Continue':'See how I went'}</button>`}`;f.scrollTop=0;low();$('#rf .btn').focus({preventScroll:true})}
function onward(){const L=H.L;quiet();for(const b of L.log)b.u??=b.w==='dot'?call().u:'';L.done++;if(L.done>=L.n)finish();else step()}
function finish(){const L=H.L,t=RADIO.total(L.res),o=rec(L.fl),got=t.pass&&o.b<L.mode+1,xp=Math.max(10,o.b>L.mode?Math.ceil(L.xp/2):L.xp),clean=L.res.filter(r=>!r.length).length;L.over=1;
  H.S.rd[L.fl]={n:o.n+1,b:t.pass?Math.max(o.b,L.mode+1):o.b,s:Math.max(o.s,t.s),t:H.now()};const{notes,up}=H.pay(xp,{right:L.right,combo:L.mx,drill:1});snd(t.pass?'win':'no');if(loud())play([['dot',t.pass?line(RADIO.SAY.pass):RADIO.SAY.fail]]);
  const nx=next(),crits=L.res.flat().filter(x=>x.c).length;
  $('#lesson').innerHTML=`<div class="rtop"><div class="rh"><span></span></div></div><div class="lb pop"><div class="end rend">${dot(t.pass?'happy':'sad')}<h1>${t.s}</h1><p class="verdict ${t.pass?'ok':'no'}">${t.pass?'Pass':'Not yet'}</p>${H.stars(H.S.rd[L.fl].b)}<p>${t.pass?`${clean===L.n?'Every call clean.':`${clean} of ${plural(L.n,'call')} clean, and nothing critical.`}${got&&L.mode<2?` ${SPEED[L.mode+1]} is next.`:''}`:crits?`${plural(crits,'critical miss').replace(/misss$/,'misses')}. You need ${RADIO.PASS} or more, with nothing critical.`:`You need ${RADIO.PASS} or more. You're close.`}</p><p><b>+${xp} gold</b>${o.b>L.mode?'. Repeat flights pay half':''}</p>${up?`<p class="pro"><b>Promoted to ${up}</b></p>`:''}${notes.length?`<ul class="notes">${notes.map(m=>`<li>${ic('tick')}${esc(m)}</li>`).join('')}</ul>`:''}</div>
  <div class="box"><h2>Call by call</h2>${L.res.map((r,i)=>{const y=call(i),c=RADIO.cost(r);return `<div class="ms"><div class="mh"><b>${i+1}. ${esc(y.t)}</b><span class="tag ${r.some(x=>x.c)?'no':r.length?'mid':'ok'}">${c?'-'+c:'Clean'}</span></div>${r.map(x=>`<p>${x.c?'<em>Critical</em>':''}${esc(x.h)}. ${esc(x.b)}</p>`).join('')}${r.length?`<p class="an">${y.r?'The call: ':''}"${esc(y.a)}"</p><div class="pgr">${y.r&&!tx()?`<button class="pgl" data-a="rhear" data-n="${i}">${ic('ear')}<span>Hear it</span></button>`:''}<span class="src">CASA's guide, page ${y.p}</span></div>`:''}</div>`}).join('')}</div>
  <p class="fine">It's practice, not a test of your licence. Real controllers vary, and your instructor has the final word.</p></div>
  <div class="lf"><button class="btn" data-a="rflight" data-f="${t.pass?nx.f:L.fl}">${t.pass?(nx.f===L.fl?`Try it at ${nx.m===2?'test':'real'} speed`:`Next: ${F[nx.f].t}`):'Fly it again'}</button><button class="btn alt" data-a="close">Done for now</button></div>`}

const sent=t=>{quiet();H.L.log.push({w:'you',t});const me=seq;lamp('txon',1);setTimeout(()=>{if(me===seq)lamp('txon',0)},700)};

/* ---------- buttons ---------- */
const A={
rflight(e){const f=e.dataset.f,x=F[f],b=rec(f).b,n=next(),m=n.f===f?n.m:Math.min(b,2);sheet(`<div class="dq">${dot('idle','b')}<div><h2>${x.t}</h2>${H.stars(b)}</div></div><p>"${x.hi}"</p><p>${plural(x.c.length,'call')}, about ${Math.round(x.c.length*.6)} minutes.${rec(f).s?` Your best is ${rec(f).s}.`:''}</p>${SPEED.map((s,i)=>`<button class="btn ${i===m?'':'alt'} sp2" data-a="rgo" data-f="${f}" data-m="${i}"><span>${s}<small>${SPD()[i]}</small></span></button>`).join('')}${txSw(f)}<button class="lnk" data-a="shut">Not now</button>`)},
rgo(e){const f=e.dataset.f,m=+e.dataset.m,go=()=>{shut();if(H.L)H.close();start(f,m)};if(tx())return go();wakeUp();mic()===undefined?micAsk(go):go()},
rtext(b){H.S.set.txt=tx()?0:1;H.S.set.t=H.now();H.save();H.draw(true);if(!b.dataset.f)return;b.setAttribute('aria-checked',!!tx());$$('#sheet [data-a=rgo] small').forEach((e,i)=>{e.textContent=SPD()[i]})},
rtype(){H.S.set.txt=3-tx();H.S.set.t=H.now();H.save();H.L.pick=[];tray();$('#typ')?.focus()},
async rmicon(b){const was=then;b.disabled=true;b.textContent='Asking your phone';const no=await micOn();if(then!==was||!$('#sheet').classList.contains('on'))return;if(no)sheet(`<h2>We'll tap instead</h2><p>${no}</p><button class="btn" data-a="rmicok">OK</button>`);else A.rmicok()},
rmicok(){const f=then;then=null;wakeUp();if(f)f();else{shut();H.draw(true)}},
rmicoff(){put(MIC,{on:0});A.rmicok()},
rmic(){if(mic()===1){put(MIC,{on:0});H.draw(true)}else micAsk(null)},
rmap(b){const L=H.L;L.map=L.map?0:1;b.setAttribute('aria-pressed',!!L.map);$('.mapw').hidden=!L.map;if(L.map)$('.rb').scrollTop=0},
rwords(){H.L.show=1;talk()},rtap(){H.L.tap=1;tray()},
rtalk(){const L=H.L;if(mic()===1){L.tap=0;L.pick=[];tray()}else micAsk(()=>{shut();L.tap=mic()===1?0:1;tray()})},
rsay(b){if(tx())return glance();b.classList.remove('ask');b.lastChild.textContent='Say again';play(call().hear,rate())},
rex(){const L=H.L,y=call();L.ex=1;if(!L.log.some(b=>b.w==='bru'&&!b.old)){L.log.push({w:'bru',t:y.a});talk()}if(!tx())play([['bru',y.a]])},
rhear(e){if(tx()){const p=document.createElement('p');p.innerHTML=`<b>The call:</b> "${esc(call(+e.dataset.n).a)}"`;e.closest('.pgr').before(p);return e.remove()}play([['bru',call(+e.dataset.n).a]])},
rin(e){H.L.pick.push(+e.dataset.n);snd('tap');strip()},rout(e){const L=H.L;L.pick=L.pick.filter(i=>i!==+e.dataset.n);snd('tap');strip()},
rsend(){const L=H.L,y=call(),b=bits(y),said=L.pick.map(i=>b[i]);if(!said.length)return;sent(said.join(', ').replace(/^./,c=>c.toUpperCase())+'.');result(RADIO.mark(y,said))},
rsendt(){const t=H.L.ty.trim();if(!t)return;$('#typ').blur();sent(t);result(RADIO.hear(call(),RADIO.typed(t)))},
rpick(e){const L=H.L,y=call(),n=+e.dataset.n,t=[y.a,...y.w][n];quiet();L.log.push({w:'you',t});result(n?[{c:0,p:RADIO.HEARD,h:'Misheard',b:`You picked "${t}". It was "${y.a}".`}]:[])},
ragain(){const L=H.L;quiet();L.mk=0;L.pick=[];L.spoke=0;talk();tray();glance()},
rnext(){onward()},
rask(){q5=[];ask()},rans(e){q5.push(+e.dataset.n);if(q5.length<ASK.length)return ask();H.S.rp={t:H.now(),a:q5,d:dk()};H.save();H.draw(true);const p=plan();
  sheet(`<div class="dq">${dot('happy','b')}<div><h2>Right, here's the plan</h2></div></div><p>"${HELP[help()]}"</p><p>${p.days} days, starting today with <b>${F[p.fl[0]].t.replace(/^The o/,'the o').replace(/^C/,'c')}</b>. I'll call you back if you leave a flight longer than ${plural(AGAIN[q5[2]],'day')}.</p><button class="btn" data-a="rflight" data-f="${p.fl[0]}">Let's go</button><button class="btn alt" data-a="shut">Show me the plan</button>`)}};
document.addEventListener('input',e=>{if(e.target.id==='typ'&&H.L){H.L.ty=e.target.value;$('#tys').disabled=!H.L.ty.trim()}});
/* while you're typing, the radio shrinks to the space above the keyboard, so you can still see what Dot said */
const vv=window.visualViewport,squash=()=>{const l=$('#lesson'),on=document.activeElement?.id==='typ'&&vv.scale<1.05&&vv.height<innerHeight-80;if(!on&&!l.classList.contains('kb'))return;l.classList.toggle('kb',on);l.style.top=on?vv.offsetTop+'px':'';l.style.height=on?vv.height+'px':'';low()};
if(vv){for(const k of['resize','scroll'])vv.addEventListener(k,squash);for(const k of['focusin','focusout'])document.addEventListener(k,()=>setTimeout(squash))}
/* hold to talk. A quick tap works too: once to start, once to send */
document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#ptt')){e.preventDefault();sr?release():press()}});
for(const k of['pointerup','pointercancel'])document.addEventListener(k,()=>{if(sr&&H.now()-down>350)release()});
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('#ptt'))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.target.id==='ptt'&&!e.repeat&&(e.key===' '||e.key==='Enter')){e.preventDefault();e.stopPropagation();sr?release():press()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){quiet();release()}});
return{A,card,row,view,step,load,stop(){quiet();if(sr){const x=sr;sr=null;try{x.r.abort()}catch{}}},paint}};
