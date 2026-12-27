{
const $=i=>document.getElementById(i),st={look:'model',id:'c172',set:'',pt:''};try{Object.assign(st,JSON.parse(localStorage.getItem('plane-look')||'{}'))}catch(e){}
if(!LOOKS.some(l=>l[0]===st.look))st.look='model';if(!PLANES[st.id])st.id='c172';st.set=SLOT.filter(s=>String(st.set).includes(s)).join('');if(!PAINTS.some(p=>p[0]===st.pt))st.pt='';
const meta={};let old={},turn=0;
/* one picture: the plane, then a patch for each part that isn't already in it */
function layers(look,id,set){const w=[...WHOLE[id]].filter(s=>set.includes(s)).join('')||'_',o=[[`${id}-${look}-${w}.webp`]];for(const s of id==='spitfire'?'cth':'chtep')if(set.includes(s)&&!WHOLE[id].includes(s)){const m=meta[id]?.[look+'-'+s];if(m)o.push([`${id}-${look}-${s}.webp`,m])}return o}
async function draw(box,look,id,set,pt){const n=box.dataset.n=++turn;let L;if(look==='model'){const u=await VIEW.snap(id,set,pt).catch(e=>(console.warn(e),''));L=u?[[u]]:layers('photo',id,set)}else L=layers(look,id,set);
 const im=await Promise.all(L.map(async([f,m])=>{const i=new Image;i.alt='';i.src=f;if(m)i.style.cssText=`left:${m[0]*100}%;top:${m[1]*100}%;width:${m[2]*100}%;height:${m[3]*100}%`;try{await i.decode()}catch(e){console.warn('missing picture',f)}return i}));if(+box.dataset.n!==n)return;im[0].alt=say(look,id,set);box.replaceChildren(...im)}
const say=(look,id,set)=>`${PLANES[id].n}, ${LOOKS.find(l=>l[0]===look)[1].toLowerCase()}${set?', with '+[...set].map(s=>PLANES[id].p[s][0].toLowerCase()).join(', '):''}`;
function labels(){const g=$('tags');g.innerHTML='';if(st.look!=='plan')return;const at=meta[st.id]?.at||{};let l='',t='';for(const s of st.set){const a=at[s],b=LAB[st.id][s];if(!a||!b)continue;l+=`<line x1="${a[0]*100}" y1="${a[1]*100}" x2="${b[0]}" y2="${b[1]}"/>`;t+=`<span style="left:${b[0]}%;top:${b[1]}%">${PLANES[st.id].p[s][0]}</span>`}g.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none">${l}</svg>${t}`}
const press=(b,v)=>b.setAttribute('aria-pressed',v);
function show(){try{localStorage.setItem('plane-look',JSON.stringify(st))}catch(e){}
 const K=LOOKS.find(l=>l[0]===st.look),P=PLANES[st.id],three=st.look==='model';
 for(const b of $('looks').children)press(b,b.dataset.k===st.look);for(const b of $('planes').children)press(b,b.dataset.k===st.id);for(const b of $('five').children)press(b,b.dataset.k===st.look);
 $('parts').innerHTML=SLOT.map(s=>`<button data-k="${s}" id="part-${s}" aria-pressed="${st.set.includes(s)}"><span>${P.p[s][0]}</span><small>${P.p[s][1]}</small></button>`).join('');
 $('paints').innerHTML=three&&st.id==='c172'?PAINTS.map(p=>`<button data-k="${p[0]}" id="paint-${p[0]||'own'}" aria-pressed="${st.pt===p[0]}">${p[1]}</button>`).join(''):'';
 $('say').textContent=P.n;$('hint').hidden=!three;$('hint').textContent='Drag to spin. Pinch to zoom.';
 $('gl').hidden=!three;$('pic').hidden=three;
 if(three)VIEW.show(st.id,st.set,st.pt).then(ok=>{if(!ok)flat()}).catch(e=>{console.warn(e);flat()});else{VIEW.hide();draw($('pic'),st.look,st.id,st.set,'')}
 labels();
 $('note').innerHTML=`<div><h2>${K[1]}</h2><p>${K[3]}</p><h3>Good</h3><ul>${K[4].map(x=>`<li>${x}.</li>`).join('')}</ul><h3 style="margin-top:14px">Not so good</h3><ul>${K[5].map(x=>`<li>${x}.</li>`).join('')}</ul></div><div><h3>Is that part real?</h3><ul>${SLOT.map(s=>`<li><b>${P.p[s][0]}.</b> ${P.p[s][2]}</li>`).join('')}</ul></div>`;
 $('old').innerHTML=`<svg viewBox="0 0 140 70" role="img" aria-label="${P.n} as she's drawn in the app today">${old[st.id]||''}</svg>`;$('newcap').textContent=`${K[1]}, ${st.set?'with the parts you\'ve picked':'with nothing added yet'}.`;
 $('cardt').textContent='Flying '+P.of;$('pips').innerHTML=SLOT.map(s=>`<i class="${st.set.includes(s)?'on':''}"></i>`).join('');later()}
function flat(){$('gl').hidden=true;$('pic').hidden=false;$('hint').hidden=false;$('hint').textContent='This browser can\'t show 3D, so here\'s the photo.';draw($('pic'),'photo',st.id,st.set,'')}
/* the smaller pictures wait a moment, so tapping stays quick */
let wait;function later(){clearTimeout(wait);wait=setTimeout(async()=>{const s={...st};await draw($('new'),s.look,s.id,s.set,s.pt);await draw($('mini'),s.look,s.id,s.set,s.pt);for(const l of LOOKS)await draw($('five-'+l[0]),l[0],s.id,s.set,s.pt)},650)}
$('looks').innerHTML=LOOKS.map(l=>`<button data-k="${l[0]}" id="look-${l[0]}">${l[1]}</button>`).join('');$('planes').innerHTML=Object.entries(PLANES).map(([k,p])=>`<button data-k="${k}" id="plane-${k}">${p.n}</button>`).join('');
$('five').innerHTML=LOOKS.map(l=>`<button data-k="${l[0]}"><div class="pic" id="five-${l[0]}"></div><span>${l[1]}</span></button>`).join('');$('cov').innerHTML=COV.map(c=>`<div><b class="n">${c[0]}</b><h3>${c[1]}</h3><p>${c[2]}</p></div>`).join('');
const tap=(i,f)=>$(i).addEventListener('click',e=>{const b=e.target.closest('button');if(b){f(b.dataset.k,b);show();const id=b.id;if(id)$(id)?.focus({preventScroll:true})}});
tap('looks',k=>st.look=k);tap('planes',k=>st.id=k);tap('parts',k=>st.set=SLOT.filter(s=>st.set.includes(s)!==(s===k)).join(''));tap('paints',k=>st.pt=k);
$('five').addEventListener('click',e=>{const b=e.target.closest('button');if(b){st.look=b.dataset.k;show();$('looks').scrollIntoView({behavior:'smooth',block:'start'})}});
$('all').onclick=()=>{st.set=SLOT.join('');show()};$('none').onclick=()=>{st.set='';show()};
const seen=new ResizeObserver(()=>VIEW.size());seen.observe($('stage'));
const get=f=>fetch(f).then(r=>r.ok?r.json():Promise.reject(f+' '+r.status)).catch(e=>(console.warn(e),{}));
Promise.all([get('old.json').then(o=>old=o),...Object.keys(PLANES).map(k=>get(k+'.json').then(o=>meta[k]=o))]).then(show);show();
}
