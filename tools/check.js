/* Run this after changing questions, stories or challenges:  node tools/check.js
   It checks the files are complete, that quotes and words aren't damaged, that nobody can pass by guessing, and that every hands-on challenge makes sense. No installs needed. */
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,'..',f),read=f=>JSON.parse(fs.readFileSync(at(f),'utf8'));
const L=read('lessons.json'),G=read('glossary.json'),S=read('stories.json'),PK=read('packs.json'),D=new Function(fs.readFileSync(at('drills.js'),'utf8')+';return DRILLS')();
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

console.log(`${L.length} lessons, ${ex} exercises, ${G.length??Object.keys(G).length} glossary terms, ${Object.keys(D).length} challenges, ${Object.values(S).flat().length} story scenes`);
if(bad.length){console.log(`\n${bad.length} to fix:\n- ${bad.join('\n- ')}`);process.exitCode=1}else console.log('All good.');
