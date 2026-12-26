/* The radio: every call in Dot's flights, how each one is marked, and the maps. Nothing here touches the screen or the save; tower.js does that.
   The words follow CASA's Visual Flight Rules Guide 8.2, chapter 5. The places are made up, so nobody mixes this up with a real airport.

   A flight has v, which holds three versions of every number and name, and c, its calls. {rw} in a call is swapped for that version's runway.
   A call has:
     t   its name on the results page       at  what's going on, shown on the strip       u, f  who's on the radio, and the frequency       m  where you are, as map:spot
     d   what you hear first: 'Dot's words', or [['ztq', words], ['dot', words]] when someone else is talking. A comma is a breath
     r   the pieces of a good call, in order: 'what it is|the words'. A ! in front means getting it wrong is critical
     x   pieces that don't belong: 'what it is|the words' is a wrong one of those, and '|the words|why not' is just clutter
     o   what order matters: end (callsign last, for read-backs), start (who you're calling, then who you are), me (callsign first) or all
     q, a, w  instead of r and x: a question about what you heard, the answer and three wrong ones
     n   why, in plain words       p  the page of CASA's guide
   After changing anything spoken, run tools/voice.py, or the new words will have no sound. tools/check.js tells you if you forgot. */
const RADIO=(()=>{
const ME='callsign|Bravo Romeo Uniform',TYPE='aircraft type and callsign|Cessna 172, Bravo Romeo Uniform';
const ROGER='|Roger|"Roger" only means you heard it. It never counts as a read-back.',COPY='|Copy that|"Copy that" isn\'t a standard phrase. Read the words back instead.',WILCO='|Wilco|"Wilco" means you\'ll do it, but she still can\'t tell what you heard.',OVER='|over|"Over" isn\'t normally used on VHF radio.';
const F={
strip:{t:'The outback strip',s:'No tower. Tell everyone what you\'re doing',col:0,
  hi:'There\'s no tower at Emu Flat, so nobody will answer you. You\'re talking to every other pilot around. Start and finish with the name of the place, because a few strips can share one frequency.',
  v:{rw:['36','18','36'],no:['18','36','18'],dir:['north','south','west'],far:['10 miles north','12 miles south','11 miles west'],od:['10 miles south','8 miles north','12 miles east'],o1:['10 miles north, going away','8 miles south, going away','12 miles west, going away'],o2:['On the ground, about to take off','Overhead, at circuit height','On final, about to land'],oh:['3,500','2,800','4,200'],pass:['3,500','4,000','3,200'],eta:['15','42','27'],ej:['51','24','72'],on:['s','n','e'],spot:['n','s','w']},
  c:[
  {t:'Taxi call',at:'Emu Flat, engine running. You\'re about to taxi for runway {rw}, then fly {dir}.',u:'CTAF',f:'126.7',m:'s:park',o:'all',
    r:['!place|Emu Flat traffic','aircraft type|Cessna 172','callsign|Bravo Romeo Uniform','!runway|taxiing for runway {rw}','plan|departing to the {dir}','place again at the end|Emu Flat'],
    x:['place|Emu Flat Tower','runway|taxiing for runway {no}','|request taxi clearance|There\'s nobody here to give you one.'],
    n:'Place, type, callsign, what you\'re doing, then the place again. Once that order sticks, every strip in the country sounds the same.',p:365},
  {t:'Who else is out there',at:'Someone else is on the frequency. Have a listen.',u:'CTAF',f:'126.7',m:'s:park',tr:'s:{on}',
    d:[['ztq','Emu Flat traffic, Piper Warrior, Zulu Tango Quebec, {od}, passing {oh}, on descent, inbound, circuit {rw}, Emu Flat.']],
    q:'Where\'s the Warrior?',a:'{od}, coming in to land',w:['{o1}','{o2}','{od}, just passing through'],
    n:'Listening is half the job. Build a picture of who\'s where before you say a word. "Circuit {rw}" means they\'ll land on runway {rw} too.',p:358},
  {t:'Entering the runway',at:'Nobody\'s on final. You\'re about to go onto runway {rw} and take off to the {dir}.',u:'CTAF',f:'126.7',m:'s:h{rw}',o:'all',
    r:['!place|Emu Flat traffic','aircraft type|Cessna 172','callsign|Bravo Romeo Uniform','!runway|entering runway {rw}','plan|departing to the {dir}','place again at the end|Emu Flat'],
    x:['runway|entering runway {no}','|ready for take-off|Tell them what you\'re doing, not how you\'re feeling.','|request take-off clearance|No tower, so no clearance. Look, talk, then go.'],
    n:'Make this one just before you go onto the runway. Look first, talk second, turn third.',p:364},
  {t:'Coming back',at:'Later on. You\'re {far} of Emu Flat, descending through {pass} feet. You\'ll be there at {eta} past.',u:'CTAF',f:'126.7',m:'s:{spot}',o:'all',
    r:['!place|Emu Flat traffic','aircraft type|Cessna 172','callsign|Bravo Romeo Uniform','!position|{far}','height|passing {pass}, on descent','arrival time|inbound, estimating the circuit at {eta}','place again at the end|Emu Flat'],
    x:['position|{od}','arrival time|inbound, estimating the circuit at {ej}','|any traffic, please advise|Everyone\'s already listening for that. It just ties up the frequency.'],
    n:'Call by 10 miles out, or earlier in something quick, and say when you\'ll get there. That gives everyone time to find you.',p:363},
  {t:'Joining the circuit',at:'You\'re about to join crosswind for runway {rw}.',u:'CTAF',f:'126.7',m:'s:cross{rw}',o:'all',
    r:['!place|Emu Flat traffic','aircraft type|Cessna 172','callsign|Bravo Romeo Uniform','!position|joining crosswind','!runway|runway {rw}','place again at the end|Emu Flat'],
    x:['position|joining downwind','runway|runway {no}','|request landing clearance|Nobody can give you one here. Fit in with the others and keep looking.'],
    n:'Make the call just before you join. Then nobody has to guess which way you\'ll turn.',p:364},
  {t:'Clear of the runway',at:'Down and stopped. You\'re off runway {rw}, outside the edge of the strip.',u:'CTAF',f:'126.7',m:'s:park',o:'all',
    r:['!place|Emu Flat traffic','aircraft type|Cessna 172','callsign|Bravo Romeo Uniform','!runway|clear of runway {rw}','place again at the end|Emu Flat'],
    x:['runway|clear of runway {no}','runway|entering runway {rw}','|thanks, everyone|Lovely manners, but keep the frequency free.'],
    n:'Say it once you\'re right off the strip, not just off the tar. Somebody on final is waiting to hear it.',p:364}]},

dep:{t:'Controlled departure',s:'Ground, then Tower',col:1,
  hi:'You\'re leaving Wattle Creek, and I\'m on every frequency. Budget cuts. Read back runways, holding points and anything about crossing. If I don\'t hear it, I\'ll ask again.',
  v:{inf:['Bravo','Echo','Kilo'],in2:['Delta','Bravo','Charlie'],rw:['29','11','29'],no:['11','29','11'],hp:['Alpha','Bravo','Delta'],nh:['Delta','Alpha','Alpha'],x:['22','04','22'],ap:['western apron','eastern apron','western apron'],as:['w','e','w'],wind:['270 degrees, 10 knots','100 degrees, 8 knots','310 degrees, 12 knots'],qnh:['1018','1009','1023'],qn2:['1008','1019','1032'],way:['west','east','west'],ac:['Cessna','Piper','Dash 8']},
  c:[
  {t:'The ATIS',at:'Before you say anything, get the recorded airport information.',u:'ATIS',f:'120.9',m:'g:{as}ap',
    d:'Wattle Creek terminal information {inf}. Runway {rw}. Wind {wind}. QNH {qnh}. On first contact with Ground, notify receipt of information {inf}.',
    q:'What did it say?',a:'Information {inf}, runway {rw}, QNH {qnh}',w:['Information {inf}, runway {no}, QNH {qnh}','Information {in2}, runway {rw}, QNH {qnh}','Information {inf}, runway {rw}, QNH {qn2}'],
    n:'The letter changes every time the information does. Tell Ground which one you have and she knows you\'re up to date.',p:195},
  {t:'Asking to taxi',at:'You\'re on the {ap} with Information {inf}. Two on board, off to Emu Flat.',u:'Ground',f:'121.7',m:'g:{as}ap',o:'start',
    r:['!station you\'re calling|Wattle Creek Ground',TYPE,'people on board|2 POB','!position|{ap}','ATIS letter|received information {inf}','destination|for Emu Flat','!request|request taxi clearance'],
    x:['station you\'re calling|Wattle Creek Tower','request|request take-off','|how are you today?|Save it for the aero club.'],
    n:'Who you\'re calling, who you are, where you are, what you have and what you want. It works for nearly every first call.',p:383},
  {t:'Taxi, but hold short',at:'You need to cross runway {x} to get there, and Ground hasn\'t cleared you to yet.',u:'Ground',f:'121.7',m:'g:{as}ap',
    d:'Bravo Romeo Uniform, Wattle Creek Ground, taxi to holding point {hp}, runway {rw}, hold short of runway {x}.',
    r:['!holding point|Holding point {hp}','!runway|runway {rw}','!hold short|holding short of runway {x}',ME],
    x:['holding point|Holding point {nh}','runway|runway {no}','hold short|crossing runway {x}',ROGER],
    n:'Hold short always comes back as "holding short", with the runway. "Roger" or "wilco" isn\'t enough.',p:405},
  {t:'Crossing a runway',at:'You\'re stopped, holding short of runway {x}.',u:'Ground',f:'121.7',m:'g:{as}hs',
    d:'Bravo Romeo Uniform, cross runway {x}.',
    r:['!runway crossing|Crossing runway {x}',ME],
    x:['runway crossing|Crossing runway {rw}','runway crossing|Holding short of runway {x}',ROGER,COPY],
    n:'If you\'d heard it wrong, this is where she\'d catch it, before you\'re on a live runway.',p:405},
  {t:'Changing to Tower',at:'Nearly at holding point {hp}.',u:'Ground',f:'121.7',m:'g:h{hp}',
    d:'Bravo Romeo Uniform, contact Tower, 118.3.',
    r:['!frequency|118.3',ME],
    x:['frequency|118.7','frequency|121.7',WILCO,ROGER],
    n:'Just the numbers and your callsign. If you heard the wrong frequency, you\'ll both know before you\'re lost on it.',p:388},
  {t:'Ready to go',at:'You\'re at holding point {hp} with the run-up done, leaving to the {way} for Emu Flat.',u:'Tower',f:'118.3',m:'g:h{hp}',o:'start',
    r:['!station you\'re calling|Wattle Creek Tower',ME,'!position|ready, holding point {hp}','!runway|runway {rw}','plan|for departure to the {way}'],
    x:['station you\'re calling|Wattle Creek Ground','runway|runway {no}','|when you get a chance|She\'ll get to you. Short calls get answered sooner.'],
    n:'Don\'t say ready until you are. Once you do, she\'ll start planning a gap for you.',p:383},
  {t:'Line up behind',at:'A {ac} is about to land on runway {rw}.',u:'Tower',f:'118.3',m:'g:h{hp}',tr:'g:f{rw}',
    d:'Bravo Romeo Uniform, behind the {ac} on short final, line up runway {rw}, behind.',
    r:['!condition|Behind the {ac}','!line-up clearance|line up runway {rw}',ME],
    x:['line-up clearance|cleared for take-off','line-up clearance|line up runway {no}',ROGER,COPY],
    n:'The condition comes first, because it\'s the part that keeps you alive. Line up is not a clearance to take off.',p:379},
  {t:'Take-off clearance',at:'You\'re lined up on runway {rw}. The {ac} has cleared.',u:'Tower',f:'118.3',m:'g:l{rw}',
    d:'Bravo Romeo Uniform, runway {rw}, wind {wind}, cleared for take-off.',
    r:['!runway|Runway {rw}','!take-off clearance|cleared for take-off',ME],
    x:['runway|Runway {no}','|wind {wind}|The wind\'s for you to use. It isn\'t on the read-back list.','|here we go|Everybody says it. Nobody transmits it.',ROGER],
    n:'Runway, "cleared for take-off", callsign. Hearing it back is how she knows the right plane is going.',p:378}]},

arr:{t:'Controlled arrival',s:'Circuit and landing',col:2,
  hi:'You\'re coming home to Wattle Creek. Have your first call worked out before you press the button. Position, height, information, what you want.',
  v:{inf:['Charlie','Foxtrot','Lima'],pl:['Pine Ridge','Two Mile Dam','Two Mile Dam'],ps:['wind','dam','dam'],pn:['Two Mile Dam','Pine Ridge','Pine Ridge'],lv:['2,500','3,000','2,000'],l2:['3,500','2,000','3,000'],rw:['29','11','29'],no:['11','29','11'],leg:['right downwind','right downwind','left base'],lg:['r29','r11','b29'],ng:['left downwind','left downwind','right base'],qnh:['1018','1009','1023'],qn2:['1008','1019','1032'],ac:['Piper on base','Cessna 210 on final','Dash 8 on final'],tf:['rb29','f11','f29'],wind:['280 degrees, 12 knots','130 degrees, 8 knots','300 degrees, 15 knots'],pest:['kangaroo on the runway','cow on the runway','emu on the runway'],tw:['Bravo','Alpha','Charlie'],ap:['western apron','eastern apron','western apron']},
  c:[
  {t:'Inbound call',at:'You\'re over {pl} at {lv} feet with Information {inf}. You want to land at Wattle Creek.',u:'Tower',f:'118.3',m:'a:{ps}',o:'start',
    r:['!station you\'re calling|Wattle Creek Tower',TYPE,'!position|{pl}','!height|{lv}','ATIS letter|received information {inf}','!request|inbound'],
    x:['station you\'re calling|Wattle Creek Ground','position|{pn}','height|{l2}','|coming in to land, if that\'s OK|Just say "inbound". She knows what planes do next.'],
    n:'In Class D, once she answers with your callsign, you can come in. If she just says "aircraft calling, standby", stay outside.',p:380},
  {t:'Joining instructions',at:'You\'re still over {pl}, waiting for Tower to answer.',u:'Tower',f:'118.3',m:'a:{ps}',
    d:'Bravo Romeo Uniform, Wattle Creek Tower, join {leg}, runway {rw}, QNH {qnh}.',
    r:['!circuit leg|Join {leg}','!runway|runway {rw}','!QNH|QNH {qnh}',ME],
    x:['circuit leg|Join {ng}','QNH|QNH {qn2}','runway|runway {no}',ROGER],
    n:'Left or right matters as much as the leg. Get the QNH wrong and your altimeter will tell fibs all the way down.',p:411},
  {t:'Position in the circuit',at:'You\'re on {leg} for runway {rw}.',u:'Tower',f:'118.3',m:'a:{lg}',o:'me',
    r:[ME,'!position|{leg}','!runway|runway {rw}'],
    x:['position|{ng}','runway|runway {no}','|I can see the runway|Good. Keep it there. She just needs to know where you are.'],
    n:'You\'re already talking to her, so you can drop "Wattle Creek Tower" and start with your callsign.',p:383},
  {t:'Fitting in with traffic',at:'You\'re not the only one coming home.',u:'Tower',f:'118.3',m:'a:{lg}',tr:'a:{tf}',
    d:'Bravo Romeo Uniform, number 2, follow the {ac}.',
    r:['!landing order|Number 2','!who to follow|following the {ac}',ME],
    x:['landing order|Number 1',ROGER,COPY,'|racing the {ac}|You\'d lose. And then you\'d lose your licence.'],
    n:'Say who you\'re following, so she knows you\'ve picked the right one. If you can\'t see it, tell her.',p:412},
  {t:'A surprise on final',at:'You\'re on final for runway {rw}, nearly there.',u:'Tower',f:'118.3',m:'a:s{rw}',
    d:'Bravo Romeo Uniform, go around, {pest}.',
    r:['!go-around|Going around',ME],
    x:['go-around|cleared to land',ROGER,'|{pest}|She knows about that. She\'s looking at it.','|say again?|When you hear "go around", go. Talk second.'],
    n:'Fly first. Power on, climb, then two words and your callsign. Nobody ever got told off for a quick go-around.',p:413},
  {t:'Landing clearance',at:'Second time lucky. You\'re on final for runway {rw}, and it\'s clear now.',u:'Tower',f:'118.3',m:'a:f{rw}',
    d:'Bravo Romeo Uniform, runway {rw}, wind {wind}, cleared to land.',
    r:['!runway|Runway {rw}','!landing clearance|cleared to land',ME],
    x:['runway|Runway {no}','landing clearance|cleared for take-off','|wind {wind}|The wind\'s for you to use. It isn\'t on the read-back list.',ROGER],
    n:'Until you\'ve heard those words, you\'re not landing. If they don\'t come, go around.',p:378},
  {t:'Off the runway',at:'You\'re slowing down on runway {rw}.',u:'Tower',f:'118.3',m:'g:r{rw}',
    d:'Bravo Romeo Uniform, when vacated, contact Ground, 121.7.',
    r:['!frequency|121.7',ME],
    x:['frequency|121.9','frequency|118.3',ROGER,WILCO],
    n:'Get right off the runway first, then change. Nobody needs you fiddling with a radio while you\'re still rolling.',p:390},
  {t:'Asking to park',at:'You\'re off the runway on taxiway {tw}. You want to park on the {ap}.',u:'Ground',f:'121.7',m:'g:t{tw}',o:'start',
    r:['!station you\'re calling|Wattle Creek Ground',ME,'!position|on taxiway {tw}','!request|request taxi to the {ap}'],
    x:['station you\'re calling|Wattle Creek Tower','request|request parking','|made it|You did. Tell your mum, not the tower.'],
    n:'You need a clearance to taxi in, just like you did to taxi out.',p:404}]},

ff:{t:'Flight following',s:'Squawk codes and traffic',col:3,
  hi:'You\'re out in the wide open with me watching on the screen. In real life it\'s Melbourne or Brisbane Centre. Here, it\'s Outback Centre, and it\'s still me.',
  v:{at:['20 miles north','15 miles east','25 miles south'],bt:['20 miles south','50 miles east','25 miles north'],lv:['4,500','6,500','4,500'],sq:['4621','3745','4352'],s2:['4261','3475','4325'],qnh:['1016','1011','1024'],qn2:['1060','1001','1042'],sp:['n','e','s'],
    tfc:['2 o\'clock, 5 miles, opposite direction, a Baron, 5,000','10 o\'clock, 4 miles, crossing left to right, a Piper, 6,000','12 o\'clock, 6 miles, same direction, a Mooney, 4,000'],see:['You look out to the right, and there it is.','You\'ve searched the whole sky. There\'s nothing you can see.','You haven\'t found it yet, but you\'re still searching.'],ans:['Traffic in sight','Negative contact','Looking'],a1:['Negative contact','Traffic in sight','Traffic in sight'],a2:['Looking','Looking','Negative contact'],
    lr:['left','left','right'],rl:['right','right','left'],hd:['160','210','310'],h2:['150','120','330']},
  c:[
  {t:'Asking for a hand',at:'You\'re {at} of Wattle Creek at {lv} feet, on your way to Emu Flat. You\'d like another set of eyes.',u:'Centre',f:'125.3',m:'e:{sp}',o:'start',
    r:['!station you\'re calling|Outback Centre',TYPE,'!position|{at} of Wattle Creek','!height|{lv}','!request|request flight following'],
    x:['position|{bt} of Wattle Creek','request|request airways clearance','|I\'m a bit nervous|Perfectly normal. She can hear it. Just ask for what you need.',OVER],
    n:'You don\'t need a clearance out here. This gets you a controller watching for traffic, if she isn\'t too busy.',p:414},
  {t:'Squawk code',at:'Outback Centre has a code for your transponder.',u:'Centre',f:'125.3',m:'e:{sp}',
    d:'Bravo Romeo Uniform, Outback Centre, squawk {sq}, and ident.',
    r:['!squawk code|Squawk {sq}, and ident',ME],
    x:['squawk code|Squawk {s2}, and ident','squawk code|Squawk 7700, and ident',ROGER,COPY],
    n:'Four digits, one at a time. Two swapped around makes you somebody else on her screen.',p:418},
  {t:'Identified',at:'The code\'s in, and Dot can see you on her screen.',u:'Centre',f:'125.3',m:'e:{sp}',
    d:'Bravo Romeo Uniform, identified, {at} of Wattle Creek, area QNH {qnh}.',
    r:['!QNH|QNH {qnh}',ME],
    x:['QNH|QNH {qn2}','|identified|That bit was just good news. The altimeter setting is what needs reading back.',ROGER,'|thanks, Dot|You\'re welcome. Still need the QNH, though.'],
    n:'There are two things in that call, and only one is on the read-back list. Altimeter settings always are.',p:378},
  {t:'Traffic',at:'Dot has traffic for you. {see}',u:'Centre',f:'125.3',m:'e:{sp}',
    d:'Bravo Romeo Uniform, traffic, {tfc}.',
    r:['!traffic answer|{ans}',ME],
    x:['traffic answer|{a1}','traffic answer|{a2}',ROGER,COPY],
    n:'There are three answers. "Traffic in sight" if you have it, "looking" if you\'re still searching, and "negative contact" if you can\'t find it.',p:393},
  {t:'Turn, now',at:'It\'s closer than Dot would like.',u:'Centre',f:'125.3',m:'e:{sp}',
    d:'Bravo Romeo Uniform, turn {lr}, immediately, heading {hd}, due traffic.',
    r:['!direction of turn|Turn {lr}','!heading|heading {hd}',ME],
    x:['direction of turn|Turn {rl}','heading|heading {h2}',ROGER,'|why?|Turn first. She\'ll tell you over a cuppa.'],
    n:'Start the turn while you\'re answering. Direction, heading, callsign. Three digits, always.',p:378},
  {t:'Next frequency',at:'You\'re past the traffic and back on track.',u:'Centre',f:'125.3',m:'e:{sp}2',
    d:'Bravo Romeo Uniform, clear of traffic, resume own navigation, contact Outback Centre, 128.7.',
    r:['!frequency|128.7',ME],
    x:['frequency|127.8','frequency|125.3',ROGER,WILCO],
    n:'It\'s still Outback Centre, just a different radio tower. The frequency is the bit you can\'t afford to get wrong.',p:388},
  {t:'Signing off',at:'Emu Flat is right there in the windscreen. You don\'t need Dot any more, and she\'s trying not to take it personally.',u:'Centre',f:'128.7',m:'e:emu',o:'start',
    r:['station you\'re calling|Outback Centre',ME,'reason|Emu Flat in sight','!request|cancel flight following'],
    x:['request|request flight following','request|request frequency change','|catch you later|She\'d like that, but keep it short.'],
    n:'Tell her before you leave the frequency. If you just vanish, someone has to wonder why.',p:415}]},

del:{t:'Departure with Delivery',s:'Delivery, Tower and Departures',col:4,
  hi:'Banksia is the big smoke. It\'s Class C, so you need an airways clearance before you go anywhere. Have a pen ready. I read it once, you read it all back.',
  v:{inf:['Delta','Golf','Mike'],via:['Shark Rock','Lighthouse Point','Shark Rock'],vi2:['Lighthouse Point','Shark Rock','Lighthouse Point'],vs:['shark','light','shark'],lv:['2,500','3,500','1,500'],l2:['3,500','2,500','2,500'],sq:['3412','4057','3266'],s2:['3142','4507','3626'],rw:['16','34','16'],no:['34','16','34'],hp:['Charlie','Foxtrot','Golf'],nh:['Delta','Charlie','Charlie'],truck:['A fuel truck is crossing in front of you.','A baggage tug has lost a suitcase in front of you.','A Dash 8 is pushing back in front of you.'],lr:['left','right','left'],Lr:['Left','Right','Left'],Rl:['Right','Left','Right'],hd:['090','060','120'],h2:['070','080','150'],pa:['900','1,200','800'],up:['4,500','6,500','4,500'],u2:['5,500','4,500','6,500']},
  c:[
  {t:'Asking for a clearance',at:'You\'re parked at Banksia\'s aero club with Information {inf}, going to Emu Flat.',u:'Delivery',f:'128.4',m:'b:park',o:'start',
    r:['!station you\'re calling|Banksia Delivery',TYPE,'ATIS letter|received information {inf}','!destination|to Emu Flat','!request|request clearance'],
    x:['station you\'re calling|Banksia Tower','request|request taxi','|good morning|Say it if you like. Just not when there are six others waiting.'],
    n:'Get your clearance before you start the engine if you can. It\'s hard to write in a shaking plane.',p:397},
  {t:'The whole clearance',at:'Got your pen?',u:'Delivery',f:'128.4',m:'b:park',
    d:'Bravo Romeo Uniform, Banksia Delivery, cleared to Emu Flat, via {via}, {lv}, squawk {sq}, Departures frequency 123.4.',
    r:['!clearance limit|Cleared to Emu Flat','!route|via {via}','!level|{lv}','!squawk code|squawk {sq}','!frequency|Departures 123.4',ME],
    x:['level|{l2}','squawk code|squawk {s2}','route|via {vi2}',ROGER],
    n:'A route clearance is the one thing you read back in full. Where to, which way, how high, squawk, frequency.',p:378},
  {t:'Taxi',at:'You\'ve started up and asked Ground for taxi.',u:'Ground',f:'121.8',m:'b:park',
    d:'Bravo Romeo Uniform, Banksia Ground, taxi to holding point {hp}, runway {rw}.',
    r:['!holding point|Holding point {hp}','!runway|runway {rw}',ME],
    x:['holding point|Holding point {nh}','runway|runway {no}',ROGER,WILCO],
    n:'You must say the words "holding point" and its letter.',p:381},
  {t:'Stop there',at:'{truck}',u:'Ground',f:'121.8',m:'b:mid',
    d:'Bravo Romeo Uniform, hold position.',
    r:['!hold|Holding',ME],
    x:[ROGER,WILCO,COPY,'hold|Continuing'],
    n:'Stop, then say "holding". It\'s the only word that proves you did.',p:405},
  {t:'Heading and take-off',at:'You\'re lined up on runway {rw}. Listen for the turn.',u:'Tower',f:'120.5',m:'b:l{rw}',
    d:'Bravo Romeo Uniform, assigned heading {lr}, {hd}, runway {rw}, cleared for take-off.',
    r:['!heading|{Lr} heading {hd}','!runway|runway {rw}','!take-off clearance|cleared for take-off',ME],
    x:['heading|{Rl} heading {hd}','heading|{Lr} heading {h2}','runway|runway {no}',ROGER],
    n:'Turn, heading, runway, clearance. If you turn the wrong way here, you\'ll be pointing at somebody.',p:407},
  {t:'Airborne',at:'You\'re turning {lr} onto heading {hd}, passing {pa} feet. You were cleared to {lv}.',u:'Departures',f:'123.4',m:'e:ban',o:'start',
    r:['!station you\'re calling|Banksia Departures',ME,'!heading|turning {lr}, heading {hd}','!height|passing {pa}','!cleared level|climbing to {lv}'],
    x:['station you\'re calling|Banksia Tower','cleared level|climbing to {l2}','|we\'re up|She can see that. She needs the numbers.'],
    n:'Your height to the nearest 100 feet lets her check that your transponder is telling the truth.',p:272},
  {t:'Climb',at:'You\'re heading for {via}, and Dot can see you.',u:'Departures',f:'123.4',m:'e:{vs}',
    d:'Bravo Romeo Uniform, Banksia Departures, identified, climb to {up}.',
    r:['!level|Climb to {up}',ME],
    x:['level|Climb to {u2}','|Climbing|Climbing to where? She needs the level.',ROGER,COPY],
    n:'Any new level gets read back. You then have a minute at most to get moving.',p:378}]},

ifr:{t:'IFR clearance',s:'Longer clearances and changes',col:0,
  hi:'More to write down, same trick. Take it in chunks: limit, route, departure, level, squawk, frequency. This covers the basics, so leave the finer points to your instrument instructor.',
  v:{inf:['Echo','Hotel','Papa'],sid:['Banksia 2','Pelican 4','Banksia 2'],si2:['Banksia 4','Pelican 2','Pelican 4'],lv:['5,000','6,000','7,000'],l2:['8,000','8,000','6,000'],ld:['3,000','4,000','3,000'],lx:['2,000','3,000','4,000'],sq:['2745','2163','2356'],s2:['2475','2613','2536'],via:['Shark Rock','Lighthouse Point','Shark Rock'],vi2:['Lighthouse Point','Shark Rock','Lighthouse Point'],vs:['shark','light','shark'],eat:['35','48','12'],ea2:['53','40','20'],qnh:['1009','1021','1014'],qn2:['1019','1012','1041'],rw:['29','11','29'],no:['11','29','11']},
  c:[
  {t:'Asking for a clearance',at:'You\'re at Banksia with Information {inf}, about to fly IFR to Wattle Creek.',u:'Delivery',f:'128.4',m:'b:park',o:'start',
    r:['!station you\'re calling|Banksia Delivery',TYPE,'ATIS letter|received information {inf}','!flight rules and destination|IFR to Wattle Creek','!request|request clearance'],
    x:['station you\'re calling|Banksia Ground','flight rules and destination|VFR to Wattle Creek','request|request approach'],
    n:'Say IFR. It changes everything she does for you.',p:397},
  {t:'The whole clearance',at:'Pen ready. This one\'s long.',u:'Delivery',f:'128.4',m:'b:park',
    d:'Bravo Romeo Uniform, Banksia Delivery, cleared to Wattle Creek, flight planned route, {sid} departure, climb to {lv}, squawk {sq}, Departures frequency 123.4.',
    r:['!clearance limit|Cleared to Wattle Creek','!route|flight planned route','!departure|{sid} departure','!level|climb to {lv}','!squawk code|squawk {sq}','!frequency|Departures 123.4',ME],
    x:['departure|{si2} departure','level|climb to {l2}','squawk code|squawk {s2}',ROGER],
    n:'Write the headings down before you call. Then you only have to fill in the gaps.',p:378},
  {t:'Change of plan',at:'You\'re on your way. There\'s weather on the route, so Dot has a new one.',u:'Centre',f:'125.3',m:'e:ban',
    d:'Bravo Romeo Uniform, recleared to Wattle Creek, via {via}, {l2}.',
    r:['!clearance|Recleared to Wattle Creek','!route|via {via}','!level|{l2}',ME],
    x:['route|flight planned route','route|via {vi2}','level|{lv}',ROGER],
    n:'"Recleared" means the old clearance is gone. She always gives you the level again, even if it hasn\'t changed.',p:379},
  {t:'Going round in circles',at:'It\'s busy at Wattle Creek, so you\'ll have to wait your turn.',u:'Centre',f:'125.3',m:'e:{vs}',
    d:'Bravo Romeo Uniform, hold at {via}, {l2}, expected approach time {eat}.',
    r:['!hold|Hold at {via}','!level|{l2}','expected approach time|expected approach time {eat}',ME],
    x:['hold|Hold at {vi2}','expected approach time|expected approach time {ea2}',ROGER,'|how long?|She just told you. That\'s what the time was for.'],
    n:'Holding instructions are on the read-back list. The time tells you how much fuel you\'re about to turn into circles.',p:378},
  {t:'Going down',at:'You\'re out of the hold at last.',u:'Centre',f:'125.3',m:'e:in',
    d:'Bravo Romeo Uniform, descend to {ld}, QNH {qnh}.',
    r:['!level|Descend to {ld}','!QNH|QNH {qnh}',ME],
    x:['level|Descend to {lx}','QNH|QNH {qn2}',ROGER,COPY],
    n:'A new level and a new altimeter setting. In cloud, one wrong digit puts you at the wrong height without you knowing.',p:378},
  {t:'Approach clearance',at:'You\'re out of the cloud, with Wattle Creek in sight.',u:'Tower',f:'118.3',m:'a:x{rw}',
    d:'Bravo Romeo Uniform, Wattle Creek Tower, cleared visual approach, runway {rw}.',
    r:['!approach clearance|Cleared visual approach','!runway|runway {rw}',ME],
    x:['approach clearance|cleared to land','runway|runway {no}',ROGER,WILCO],
    n:'Cleared for the approach isn\'t cleared to land. That one comes later, and it has its own words.',p:410}]},

sos:{t:'When it goes wrong',s:'Mayday, Pan and a dead radio',col:1,
  hi:'You\'ll probably never need these, which is why we practise them. Fly the plane first. Then talk to me, and I\'ll drop everything else.',
  v:{pb:['engine failure','engine on fire','engine failure'],plan:['landing in a paddock','landing on a road','landing on a dry lake'],pos:['10 miles north of Wattle Creek','6 miles west of Wattle Creek','15 miles south of Wattle Creek'],sp:['dn','dw','ds'],lv:['3,000','2,500','4,000'],hd:['180','240','090'],pan:['rough-running engine','low oil pressure','sick passenger'],pt:['The engine\'s running rough, but you\'re holding height.','The oil pressure is low and dropping.','Your passenger is getting sicker.'],zp:['engine failure, landing on a beach, 5 miles south of Banksia','engine failure, landing on a golf course, 8 miles west of Banksia','engine failure, landing on a highway, 4 miles north of Banksia'],how:['A headwind has eaten your fuel.','You\'ve gone the long way around the weather.','Your last fuel stop was out of fuel.']},
  c:[
  {t:'Mayday',at:'You\'re {pos} at {lv} feet, heading {hd}, and there\'s trouble: {pb}. You\'re already flying the plane, and you\'ll be {plan}.',u:'Centre',f:'125.3',m:'e:{sp}',o:'all',
    r:['!first words|Mayday, Mayday, Mayday','station you\'re calling|Outback Centre','!aircraft|Cessna 172, Bravo Romeo Uniform','!trouble|{pb}','!plan|{plan}','!position|{pos}','height and heading|{lv}, heading {hd}','people on board|2 on board'],
    x:['first words|Pan-pan, Pan-pan, Pan-pan','|request landing clearance|You\'re coming down either way. Tell her where.','|sorry to bother you|Never be sorry. This is what she\'s for.'],
    n:'Who, what\'s wrong, what you\'ll do and where you are. If you only have time for one thing after "Mayday", make it your position.',p:421},
  {t:'The emergency code',at:'Dot heard you, and the whole room has gone quiet.',u:'Centre',f:'125.3',m:'e:{sp}',
    d:'Bravo Romeo Uniform, Outback Centre, roger Mayday. Squawk Mayday.',
    q:'What code goes in the transponder?',a:'7700',w:['7600','7500','1200'],
    n:'7700 is an emergency, 7600 is a dead radio and 7500 is a hijack. When she says "squawk Mayday", she means 7700.',p:232},
  {t:'Pan-pan',at:'Another day. {pt} It\'s urgent, but you don\'t need help this minute. You\'re {pos} at {lv} feet, heading {hd}, and turning back.',u:'Centre',f:'125.3',m:'e:{sp}',o:'all',
    r:['!first words|Pan-pan, Pan-pan, Pan-pan','station you\'re calling|Outback Centre','!aircraft|Cessna 172, Bravo Romeo Uniform','!trouble|{pan}','!plan|returning to Wattle Creek','!position|{pos}','height and heading|{lv}, heading {hd}'],
    x:['first words|Mayday, Mayday, Mayday','trouble|slight problem','|don\'t worry about me|It\'s too late for that. She\'s already found you a runway.'],
    n:'Pan-pan is for urgent. Mayday is for grave danger, or when you need help right now. If you can\'t decide, say Mayday.',p:355},
  {t:'Someone else\'s Mayday',at:'You were just about to call for flight following.',u:'Centre',f:'125.3',m:'e:s',
    d:[['ztq','Mayday, Mayday, Mayday, Outback Centre, Zulu Tango Quebec, {zp}.'],['dot','All stations, stop transmitting, Mayday.']],
    q:'What do you do?',a:'Stay off the radio and keep listening',w:['Make your call, but keep it short','Read back "stop transmitting"','Say "Roger Mayday" to help out'],
    n:'Silence is the most useful thing you can give them. Your call can wait.',p:421},
  {t:'Dead radio',at:'You\'re inside Wattle Creek\'s airspace in clear weather. The radio crackles, then dies.',u:'Tower',f:'118.3',m:'a:wind',
    q:'What code do you squawk?',a:'7600',w:['7700','7500','2000'],
    n:'Set 7600 and keep making your calls, in case they can hear you. Stay in clear weather and land at the most suitable aerodrome.',p:380},
  {t:'Running out of fuel',at:'{how} You\'re {pos}, going to Wattle Creek, and you\'ll land with less than your final reserve.',u:'Centre',f:'125.3',m:'e:{sp}',o:'all',
    r:['!first words|Mayday, Mayday, Mayday, fuel','station you\'re calling|Outback Centre',TYPE,'!position|{pos}','!plan|landing at Wattle Creek'],
    x:['first words|Minimum fuel','first words|Pan-pan, Pan-pan, Pan-pan','|I might be a bit low on fuel|Don\'t hint. Say the words and she\'ll clear the way.'],
    n:'"Minimum fuel" means any delay would be trouble. Once you\'ll land with less than your final reserve, it\'s a Mayday.',p:101}]}
};
/* what Dot says off the script */
const SAY={hello:'G\'day, I\'m Dot. I run the tower at Wattle Creek.',again:'Negative, I say again.',pass:['Nicely done. See you next time.','Good work. That was easy to follow.'],fail:'Not quite. Let\'s go again.'};
const CRIT=15,MINOR=3,HEARD=10,PASS=80;

/* ---------- one version of a flight, with the numbers filled in ---------- */
const fill=(s,v,i)=>s.replace(/\{(\w+)\}/g,(m,k)=>{if(!v[k])throw Error(`No ${k} in this flight`);return v[k][i]});
const cap=s=>s[0].toUpperCase()+s.slice(1);
function call(f,n,i){const{v,c}=F[f],z=c[n],g=s=>s==null?s:fill(s,v,i),y={...z,d:undefined,at:g(z.at),n:g(z.n),m:g(z.m),tr:g(z.tr),id:`${f}-${n+1}-${'abc'[i]}`};
  y.hear=(typeof z.d==='string'?[['dot',z.d]]:z.d||[]).map(([w,t])=>[w,g(t)]);
  if(z.q){y.q=g(z.q);y.a=g(z.a);y.w=z.w.map(g);return y}
  y.o=z.o||'end';y.r=z.r.map(s=>{const[w,t]=g(s).split('|');return{w:w.replace('!',''),c:w[0]==='!'?1:0,t}});
  y.x=(z.x||[]).map(s=>{const[w,t,n]=g(s).split('|');return{w,t,n}});y.a=join(y.r.map(p=>p.t));return y}
const join=l=>cap(l.join(', '))+'.';
/* every line that needs a voice, once each: [who, words] */
function lines(){const m=new Map(),add=(w,t)=>m.set(w+'|'+t,[w,t]);for(const t of Object.values(SAY).flat())add('dot',t);
  for(const f in F)for(let n=0;n<F[f].c.length;n++)for(let i=0;i<3;i++){const y=call(f,n,i);for(const[w,t]of y.hear)add(w,t);if(y.r)add('bru',y.a)}return[...m.values()]}
/* how it's said out loud. Heights go by thousands and hundreds, and everything else is one digit at a time */
const DIG=['zero','one','two','three','four','five','six','seven','eight','niner'],each=s=>[...s].map(d=>DIG[d]).join(' ');
const spoken=t=>t.replace(/(\d+),(\d)00\b/g,(_,a,b)=>`${each(a)} thousand${b==='0'?'':` ${DIG[b]} hundred`}`).replace(/(heading |, )?\b(\d)00\b( degrees)?/g,(m,h,a,d)=>h||d?m:DIG[a]+' hundred').replace(/\b1([02]) o'clock/g,(_,b)=>(b==='0'?'ten':'twelve')+' o\'clock').replace(/\b(POB|QNH|IFR|VFR)\b/g,m=>[...m].join(' ')).replace(/(\d+)\.(\d+)/g,(_,a,b)=>`${each(a)} decimal ${each(b)}`).replace(/\d+/g,each).replace(/pan-pan/gi,'Pan pan');

/* ---------- marking ----------
   A fault is {c: critical, h: what went wrong, b: why it matters}. */
const fault=(p,back,got)=>({c:p.c,h:got?`Wrong ${p.w}`:`${cap(p.w)} ${back?'not read back':'left out'}`,b:got?`You said "${got}". It should be "${p.t}".`:`It should be in there: "${p.t}".`});
function order(y,seq){const last=seq.length-1,me=y.r.findIndex(p=>/callsign/.test(p.w)); /* seq: which pieces, in the order they were said */
  if(y.o==='end'&&seq[last]!==me)return{c:0,h:'Callsign not at the end',b:'A read-back finishes with your callsign.'};
  if(y.o==='me'&&seq[0]!==0)return{c:0,h:'Callsign not first',b:'Say who you are, then where you are.'};
  if(y.o==='start'&&(seq[0]!==0||seq[1]!==1))return{c:0,h:'Out of order',b:'Say who you\'re calling, then who you are.'};
  if(y.o==='all'&&seq.some((n,i)=>n!==i))return{c:0,h:'Out of order',b:`It's easier to follow as "${y.a}"`}}
/* pieces: the ones they tapped, in order */
function mark(y,pieces){const out=[],back=y.hear.length>0,has=t=>pieces.some(p=>p===t);
  for(const p of y.r){const wrong=y.x.find(x=>x.w===p.w&&has(x.t));if(wrong)out.push(fault(p,back,wrong.t));else if(!has(p.t))out.push(fault(p,back))}
  for(const x of y.x)if(!x.w&&has(x.t))out.push({c:0,h:`No need for "${x.t}"`,b:x.n});
  if(!out.length){const o=order(y,pieces.map(t=>y.r.findIndex(p=>p.t===t)));if(o)out.push(o)}return out}

/* ---------- marking what was said out loud ----------
   A phone writes down what it thinks it heard, so "two niner" can come back as 29, 2 9, two nine or 29er. Both sides are boiled down to the same thing before they're compared. */
const NUM={zero:0,oh:0,one:1,won:1,two:2,too:2,three:3,tree:3,free:3,four:4,fower:4,five:5,fife:5,six:6,seven:7,eight:8,ate:8,ait:8,nine:9,niner:9,nina:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const SAME={alfa:'alpha',juliett:'juliet',whisky:'whiskey',waddle:'wattle',water:'wattle',bottle:'wattle',wattles:'wattle',creak:'creek',crick:'creek',squash:'squawk',squat:'squawk',squad:'squawk',squawking:'squawk',walk:'squawk',spock:'squawk',centre:'center',feet:'',foot:'',point:'',the:'',of:'',a:'',an:'',and:'',at:'',in:'',on:'',with:'',is:'',cessner:'cessna',sesna:'cessna',tesla:'cessna',cesna:'cessna',banks:'banksia',emus:'emu',emmy:'emu',roger:'roger',rogers:'roger',receive:'received',info:'information',pnh:'qnh',scorp:'squawk',aircraft:''};
const MUST=/^(alpha|bravo|charlie|delta|echo|foxtrot|golf|hotel|kilo|lima|mike|papa|left|right|short|cross|clear|reclear|land|takeoff|line|behind|tower|ground|delivery|center|departure|traffic|around|sight|look|negative|north|south|east|west|western|eastern|mayday|pan|base|final|crosswind|downwind|enter|taxi|cancel|request|inbound|ifr|vfr|failure|fire|visual|shark|lighthouse|windmill|galah|paddock|road|lake|return|rough|oil|sick|fuel|clearance|via|pelican)$/;
const stem=w=>w.length>4?w.replace(/(ing|ed|s)$/,'').replace(/^(hol|cros|line|clea)$/,'$1'):w;
function boil(t,two){let s=' '+t.toLowerCase().replace(/(\d),(?=\d{3})/g,'$1').replace(/(\d)\s*(?:er|ers|a|ah)\b/g,'$1').replace(/[^a-z0-9. ]/g,' ').replace(/(\d)\.(\d)/g,'$1$2').replace(/\./g,' ').replace(/(\d)([a-z])/g,'$1 $2').replace(/([a-z])(\d)/g,'$1 $2')+' ';
  s=s.replace(/ (decimal|day see mal) /g,' ').replace(/ q n h | queue? and h | cue n h /g,' qnh ').replace(/ p o b | (people |persons )?on board /g,' pob ').replace(/ i f r /g,' ifr ').replace(/ v f r /g,' vfr ').replace(/ take off /g,' takeoff ').replace(/ down wind /g,' downwind ').replace(/ cross wind /g,' crosswind ').replace(/ may day /g,' mayday ').replace(/ light house /g,' lighthouse ').replace(/ wind mill /g,' windmill ').replace(/ in bound /g,' inbound ').replace(/ b r u /g,' bravo romeo uniform ').replace(/ e mu | e mew | e me /g,' emu ').replace(/ re cleared /g,' recleared ').replace(/ panpan /g,' pan pan ').replace(/ (gonna|going to) around /g,' going around ');
  const out=[];let n=null,tens=0;const end=()=>{if(n!=null){out.push(n);n=null}tens=0};
  for(let w of s.trim().split(/\s+/)){if(two&&/^(to|for)$/.test(w))w=w==='to'?'2':'4';const d=/^\d+$/.test(w)?w:NUM[w]!=null?String(NUM[w]):null;
    if(d!=null){n=n==null?d:tens&&d.length===1?n.slice(0,-1)+d:n+d;tens=/ty$/.test(w);continue}
    if(w==='thousand'&&n!=null){n+='000';continue}
    if(w==='hundred'&&n!=null){n=n.length>3?String(+n.slice(0,-1).replace(/000$/,'000')+ +n.slice(-1)*100):n+'00';continue}
    if(SAME[w]!=null)w=SAME[w];if(!w||/^(to|for)$/.test(w))continue;end();out.push(stem(w))}
  end();return out}
/* what pilots write in shorthand, spelt out: BRU, rwy, "point A", "info B" */
const ABC='Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliet Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
const typed=t=>t.replace(/\bb[. ]?r[. ]?u\b/gi,'Bravo Romeo Uniform').replace(/\bc-?172\b/gi,'Cessna 172').replace(/\b(?:rwy|r\/w)(?=\d|\b)/gi,'runway ').replace(/\bhp\b/gi,'holding point').replace(/\btwr\b/gi,'tower').replace(/\bgnd\b/gi,'ground').replace(/\bhdg\b/gi,'heading').replace(/(\d)\s*ft\b/gi,'$1').replace(/\b(point|information|info|taxiway) ([a-z])\b/gi,(_,w,c)=>`${w} ${ABC[c.toLowerCase().charCodeAt()-97]}`);
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const near=(want,got)=>/^\d/.test(want)?got===want||/^\d/.test(got)&&got.length===want.length+1&&(got.endsWith(want)||want.length>2&&got.startsWith(want)):want===got||want.length>3&&!/^\d/.test(got)&&lev(want,got)<=(want.length>6?2:1);
/* where these words are in what was heard, or -1. They have to be close together. Numbers and the words that matter must all be there; the rest can be a bit rough */
function find(words,heard){const w=boil(words);if(w.length)for(let i=0;i<heard.length;i++){const near2=heard.slice(i,i+w.length+2),ok=w.map(t=>near2.some(h=>near(t,h)));
  if(w.every((t,k)=>ok[k]||!/^\d/.test(t)&&!MUST.test(t))&&ok.filter(Boolean).length/w.length>=.6)return i}return -1}
const me=h=>['bravo','romeo','uniform'].filter(t=>h.some(g=>near(t,g))).length>1?h.findIndex(g=>near('bravo',g)||near('romeo',g)):-1;
/* the callsign gets taken out first, so its Bravo can't pass for holding point Bravo */
const bare=h=>h.filter((_,i)=>![0,1,2].some(k=>['bravo','romeo','uniform'].every((t,j)=>h[i-k+j]&&near(t,h[i-k+j]))));
function hear(y,said){let best=null;for(const s of[].concat(said))for(const two of[0,1]){const h=boil(s,two),g=bare(h),out=[],back=y.hear.length>0,seq=[];
    y.r.forEach((p,i)=>{const k=p.w==='callsign'?me(h):p.w==='people on board'?h.indexOf('pob'):p.w==='place again at the end'?h.slice(3).findLastIndex(g=>near('emu',g)||near('flat',g)):/Bravo Romeo/.test(p.t)?find(p.t,h):find(p.t,g);
      if(k>=0){seq.push([k,i]);return}const wrong=y.x.find(x=>x.w===p.w&&find(x.t,g)>=0);out.push(fault(p,back,wrong?.t))});
    for(const x of y.x)if(!x.w&&find(x.t,g)>=0&&!y.r.some(p=>find(x.t,boil(p.t))>=0))out.push({c:0,h:`No need for "${x.t}"`,b:x.n});
    if(h.includes('roger')&&!out.some(o=>/roger/i.test(o.h)))out.push({c:0,h:'No need for "Roger"',b:ROGER.split('|')[2]});
    if(!out.length&&y.o==='end'&&seq.length>1&&seq.every(([k,i])=>/callsign/.test(y.r[i].w)||k>me(h)))out.push(order(y,[y.r.length-1,0]));
    const w=out.reduce((a,o)=>a+(o.c?CRIT:MINOR),0);if(!best||w<best.w)best={w,out}}return best?.out||[]}

const cost=l=>l.reduce((a,x)=>a+(x.c?CRIT:x.p??MINOR),0);
/* res: the faults on each call, first time only */
function total(res){const s=Math.max(0,100-res.reduce((a,l)=>a+cost(l),0)),crit=res.some(l=>l.some(x=>x.c));return{s,crit,pass:s>=PASS&&!crit}}

/* ---------- maps ---------- */
const run=(x1,y1,x2,y2,a,b,w=13)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#6b5a78" stroke-width="${w}"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#fdf1e0" stroke-width="1.6" stroke-dasharray="9 7"/>`+[[x1,y1,a,x1-x2,y1-y2],[x2,y2,b,x2-x1,y2-y1]].map(([x,y,t,dx,dy])=>{const n=Math.hypot(dx,dy);return `<text x="${(x+dx/n*13).toFixed(1)}" y="${(y+dy/n*13+4.5).toFixed(1)}" fill="#ffc25a" font-size="13" text-anchor="middle">${t}</text>`}).join('');
const taxi=d=>`<path d="${d}" stroke="#4f3f5e" stroke-width="7" fill="none" stroke-linejoin="round"/>`,dot=(x,y,t)=>`<circle cx="${x}" cy="${y}" r="7.5" fill="#e0562f"/><text x="${x}" y="${y+4}" fill="#fff" font-size="10.5" text-anchor="middle">${t}</text>`,name=(x,y,t,a='middle')=>`<text x="${x}" y="${y}" fill="#cdb6d2" font-size="11.5" text-anchor="${a}">${t}</text>`,pad=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#4f3f5e"/>`;
const tower=(x,y)=>`<path d="M${x-3} ${y+13}l1-12h-5l2-8h10l2 8h-5l1 12z" fill="#ffc25a"/>`,town=(x,y,t,dy=17)=>`<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="#ffc25a" stroke-width="2.4"/>${name(x,y+dy,t)}`;
const MAP={
/* Wattle Creek on the ground: the long runway is 11/29, and 04/22 crosses it */
g:{b:taxi('M38 66L264 150M46 34L38 66M284 118L264 150M236 100L224 135M112 58L102 90M196 86L186 121')+run(46,34,284,118,'11','29')+run(122,146,206,34,'04','22',10)+pad(44,96,46,20)+pad(196,152,42,16)+tower(120,106)+dot(270,142,'A')+dot(42,52,'B')+dot(230,117,'D')+dot(107,75,'C')+name(67,130,'Western apron')+name(243,175,'Eastern apron','start'),
  p:{wap:[67,104,20],eap:[214,158,300],whs:[122,98,110],ehs:[176,117,290],hAlpha:[268,146,20],hBravo:[41,56,350],hDelta:[228,126,15],l29:[272,114,290],l11:[58,38,110],f29:[312,128,290],f11:[14,23,110],r29:[150,71,290],r11:[190,85,110],tAlpha:[268,146,200],tBravo:[41,58,180],tCharlie:[104,84,200]}},
/* Wattle Creek from the air */
a:{b:`<path d="M0 158q60-22 120-6t200-8V180H0z" fill="#2f5d4d" opacity=".5"/>`+run(110,72,210,108,'11','29',9)+run(142,118,178,68,'','',6)+tower(122,92)+`<path d="M62 22l12-18 12 18z" fill="#7f5626"/>`+name(74,36,'Pine Ridge')+`<ellipse cx="262" cy="160" rx="17" ry="6" fill="#5a8fd8"/>`+name(262,178,'Two Mile Dam'),
  p:{wind:[74,54,130],dam:[258,142,300],r29:[196,58,110],r11:[128,126,290],b29:[250,150,20],rb29:[264,88,200],f29:[256,124,290],f11:[64,55,110],s29:[232,116,290],s11:[88,64,110],x29:[286,136,290],x11:[34,44,110]}},
/* Emu Flat */
s:{b:`<path d="M0 142q80-14 160-4t160-10v52H0z" fill="#a53d28" opacity=".35"/>`+run(160,40,160,132,'18','36',9)+pad(176,92,24,14)+name(206,103,'Shed','start')+`<path d="M160 86h22" stroke="#4f3f5e" stroke-width="6"/>`,
  p:{park:[188,99,270],h36:[172,128,270],h18:[172,44,270],n:[160,6,180],s:[160,172,0],w:[46,86,90],e:[284,86,270],cross36:[196,30,270],cross18:[124,142,90]}},
/* Banksia */
b:{b:`<path d="M262 0q-22 60 6 110t-8 70h60V0z" fill="#2d64a8" opacity=".45"/>`+taxi('M196 34L230 142M150 116L214 92M182 38L196 34M216 146L230 142')+run(170,20,214,154,'16','34',12)+pad(116,108,44,22)+tower(122,82)+dot(188,37,'C')+dot(224,144,'F')+dot(199,60,'G')+name(138,146,'Aero club')+name(292,96,'The sea'),
  p:{park:[138,118,70],mid:[180,105,70],l16:[174,32,160],l34:[210,142,340]}},
/* the country in between */
e:{b:`<path d="M250 0q-30 50 0 94t-22 86h92V0z" fill="#2d64a8" opacity=".45"/>`+town(150,92,'Wattle Creek')+town(52,150,'Emu Flat')+town(226,58,'Banksia',-11)+`<path d="M264 104l5-10 5 10z" fill="#cdb6d2"/>`+name(269,119,'Shark Rock')+`<path d="M254 36h6l1-14h-8z" fill="#fdf1e0"/>`+name(317,13,'Lighthouse Point','end'),
  p:{n:[150,40,200],e:[204,96,260],s:[132,150,300],dn:[150,54,180],dw:[104,90,240],ds:[146,146,90],n2:[100,110,220],e2:[100,110,240],s2:[88,146,270],ban:[232,70,110],shark:[256,92,200],light:[240,42,320],in:[182,90,265],emu:[72,136,235]}}};
const mark1=([x,y,h],c)=>`<g transform="translate(${x} ${y}) rotate(${h})"><circle r="12" fill="${c}" opacity=".25"/><path d="M0-10c2 0 2 4 2 6l8 4v3l-8-2v5l3 2v2l-5-1-5 1v-2l3-2V1l-8 2V0l8-4c0-2 0-6 2-6z" fill="${c}" stroke="#1b0e29" stroke-width=".8"/></g>`;
const spot=s=>{const[m,p]=s.split(':');return MAP[m]?.p[p]};
/* at: 'g:wap'. other: another plane, on the same map */
function map(at,other){const m=at.split(':')[0];return `<svg viewBox="0 0 320 180" role="img" aria-label="Map showing where you are">${MAP[m].b}${other&&spot(other)?mark1(spot(other),'#ef6a55'):''}${mark1(spot(at),'#fdf1e0')}</svg>`}

/* the short name a recording goes by in radio.json. New words get a new name, so an old recording can never be played for them */
const key=(w,t)=>{let h=0x811c9dc5;for(const c of w+'|'+t)h=Math.imul(h^c.charCodeAt(0),0x01000193)>>>0;return h.toString(16).padStart(8,'0')};

return{F,SAY,PASS,HEARD,call,lines,key,spoken,mark,hear,typed,cost,total,map,spot,boil,near}})();
if(typeof module!=='undefined')module.exports=RADIO;
