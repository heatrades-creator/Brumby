/* The planes themselves: the small side views everywhere, and the 3D model in the hangar.
   sides.bin has every plane side on, and comes with the app. planes/ has one file for each plane, with her model, her paint and her five parts. A phone only gets the ones people fly, and keeps them in BOX.
   tops.bin has every plane from above, for the map on the Which way screen.
   Every picture comes in two halves. N is the plane with her paint left plain. m says where the paint goes: 0 is nowhere, half is the first colour and 1 is the second. dye() puts them together, so one picture does for every paint.
   planes-src has the tools that make both kinds of file, and its README says how to add a plane. */
const MODELS=(()=>{
const BOX='brumby-plane-1',EM=[],calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
let note=e=>console.warn(e),paints={};const warn=e=>note(e);
/* both kinds of file start with four bytes saying how long the header is, then the header, then everything it points to */
const open=b=>{const n=new DataView(b).getUint32(0,true);return{...JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),at:([o,l])=>new Uint8Array(b,4+n+o,l)}};
const pic=u=>new Promise((ok,no)=>{const i=new Image,s=URL.createObjectURL(new Blob([u],{type:'image/webp'}));i.onload=()=>{URL.revokeObjectURL(s);ok(i)};i.onerror=()=>{URL.revokeObjectURL(s);no(Error('a picture of a plane is broken'))};i.src=s});
const dots=async u=>{const i=await pic(u),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height).data};
let sheet=null;
const sides=()=>sheet??=fetch('sides.bin').then(r=>{if(!r.ok)throw Error('sides.bin '+r.status);return r.arrayBuffer()}).then(open).catch(e=>{sheet=null;throw e});
/* what colours she's in. The free paint is each plane's own */
const pair=(q,pt)=>pt==='classic'||!paints[pt]?q.own:[paints[pt].a,paints[pt].b];

/* ---------- her own file: on the phone already, or from the internet ---------- */
const packs=new Map(),busy=new Map(),name=(id,q)=>`planes/${id}.bin?${q.pack[0]}`,hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,5).map(v=>v.toString(16).padStart(2,'0')).join('');
const keep=(id,b)=>{const p=open(b);packs.delete(id);packs.set(id,p);if(packs.size>3)packs.delete(packs.keys().next().value);return p};
async function have(id){if(packs.has(id))return packs.get(id);const q=(await sides()).p[id];if(!q||!self.caches)return null;const h=await(await caches.open(BOX)).match(name(id,q));return h?keep(id,await h.arrayBuffer()):null}
/* a new copy replaces the old one. The fingerprint has to match, because GitHub can hand out an old file just after publishing */
async function get(id){const p=await have(id).catch(()=>null);if(p)return p;if(busy.has(id))return busy.get(id);const w=(async()=>{const q=(await sides()).p[id];if(!q)throw Error('no model of '+id);const u=name(id,q),r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(`${id}: ${r.status}`);const b=await r.arrayBuffer();if(b.byteLength!==q.pack[1]||self.crypto?.subtle&&await hash(b)!==q.pack[0])throw Error(id+' is an old copy, or only part of one');
  if(self.caches)try{const c=await caches.open(BOX);await c.put(u,new Response(b));for(const k of await c.keys())if(k.url.includes(`/planes/${id}.bin`)&&!k.url.endsWith(u))await c.delete(k)}catch(e){note(e)} /* no room to keep it. She still shows, for now */
  const o=keep(id,b);setTimeout(()=>again(id));return o})();busy.set(id,w);try{return await w}finally{busy.delete(id)}}

/* ---------- side on ---------- */
/* one plane in one paint with some parts on, as a canvas. Tanks inside her only show through her side if see asks for them. x and y are where it goes when her tail is at 0 and her wheels are at 0 */
const LAY='cethp';
async function sprite(id,pt,fit='',see=''){const S=await sides(),q=S.p[id];if(!q)throw Error('no side view of '+id);const P=fit?await have(id).catch(()=>null):null,on=P?[...LAY].filter(k=>fit.includes(k)&&P.side[k]&&(P.side[k].m||see===k)).map(k=>P.side[k]):EM;
  const x0=Math.min(0,...on.map(s=>s.x)),y0=Math.min(-q.up,...on.map(s=>s.y)),W=Math.max(q.w,...on.map(s=>s.x+s.w))-x0,H=Math.max(q.h-q.up,...on.map(s=>s.y+s.h))-y0,n=new Float32Array(W*H*5);
  const lay=async(s,x,y,at)=>{const[a,m]=await Promise.all([dots(at(s.n)),s.m?dots(at(s.m)):null]);for(let j=0;j<s.h;j++)for(let i=0;i<s.w;i++){const k=(j*s.w+i)*4,o=((j+y-y0)*W+i+x-x0)*5,al=a[k+3]/255,r=s.r?m[(j+s.h)*s.w*4+i*4]/255:m?1:al;if(!r)continue;
    if(m){for(let c=0;c<3;c++)n[o+c]=n[o+c]*(1-r)+a[k+c]*al*r;n[o+3]=n[o+3]*(1-r)+al*r;n[o+4]=n[o+4]*(1-r)+m[k]/255*r}else{for(let c=0;c<3;c++)n[o+c]=n[o+c]*(1-al)+a[k+c]*al;n[o+3]=Math.max(n[o+3],al);n[o+4]*=1-al}}};
  await lay(q,0,-q.up,S.at);for(const s of on)await lay({...s,r:!!s.m},s.x,s.y,P.at);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),im=cx.createImageData(W,H),d=im.data,[A,B]=pair(q,pt).map(rgb);
  for(let o=0,k=0;k<d.length;o+=5,k+=4){const al=n[o+3];if(!al)continue;const v=n[o+4],b=Math.max(0,Math.min(1,v*2-1)),a=Math.max(0,Math.min(1,v*2)-b),l=(n[o]+n[o+1]+n[o+2])/al/765;for(let c=0;c<3;c++)d[k+c]=n[o+c]/al*(1-a-b)+l*(a*A[c]+b*B[c]);d[k+3]=al*255}
  cx.putImageData(im,0,0);const up=P&&fit.includes('p')&&q.bl[1];return{cv,x:x0,y:y0,w:W,h:H,pitch:q.pitch,n:up?q.bl[1]:q.bl[0],props:q.props.map(([x,y,r])=>[x,y,up?r*q.grow:r])}}
/* the blades, edge on. When they're turning you see a blur with a flicker in it */
function blades(cx,s,spin){for(const[x,y,R]of s.props){if(spin!=null){cx.fillStyle='rgba(253,241,224,.34)';cx.beginPath();cx.ellipse(x,y,R*.075,R,0,0,7);cx.fill()}
  for(let i=0;i<s.n;i++){const r=R*Math.cos((spin??.35)+i*2*Math.PI/s.n),w=R*.05;for(const[f,c]of spin!=null?[[1,'rgba(35,26,46,.6)']]:[[1,'#e8b04a'],[.9,'#231a2e']]){cx.fillStyle=c;cx.beginPath();cx.moveTo(x-w*.6,y);cx.lineTo(x-w,y-r*f*.5);cx.lineTo(x-w*.45,y-r*f);cx.lineTo(x+w*.45,y-r*f);cx.lineTo(x+w,y-r*f*.5);cx.lineTo(x+w*.6,y);cx.fill()}}}}
/* everything she covers, blades and all */
const span=s=>{const R=s.props.map(([x,y,r])=>[x-r*.08,y-r,x+r*.08,y+r]);return[Math.min(s.x,...R.map(r=>r[0])),Math.min(s.y,...R.map(r=>r[1])),Math.max(s.x+s.w,...R.map(r=>r[2])),0]};
/* in flight. The middle of her wheels sits at 70, 60 in flight.js's box, and one that sits on her tail levels out as she leaves the ground */
function paint(cx,s,spin,up,D){const[a,b,c]=span(s),z=Math.min(134/(c-a),58/-b),k=Math.max(.05,Math.round(z*D*200)/200);if(s.k!==k){s.k=k;const m=s.im=document.createElement('canvas');m.width=Math.ceil(s.w*k);m.height=Math.ceil(s.h*k);const x=m.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s.cv,0,0,m.width,m.height)}
  cx.save();cx.translate(70,60);cx.scale(z,z);const x=(a+c)/2;cx.translate(0,b/2);cx.rotate(s.pitch*Math.PI/180*(up||0));cx.translate(-x,-b/2);cx.drawImage(s.im,s.x,s.y,s.w,s.h);blades(cx,s,spin);cx.restore()}
/* from straight above, with her nose at the top. tops.bin has them all, and comes with the app. If it won't open, any plane's better than none */
let roof=null;const tops=()=>roof??=fetch('tops.bin').then(r=>{if(!r.ok)throw Error('tops.bin '+r.status);return r.arrayBuffer()}).then(open).catch(e=>{roof=null;throw e});
async function above(el){const{id,pt}=el.dataset,cx=el.getContext('2d');try{const[S,Q]=await Promise.all([tops(),sides()]),q=S.p[id];if(!q)throw Error('no '+id+' from above');const z=S.size,[n,m]=await Promise.all([dots(S.at(q.n)),dots(S.at(q.m))]),im=cx.createImageData(z,z),d=im.data,[A,B]=pair(Q.p[id],pt).map(rgb);
  for(let k=0;k<d.length;k+=4){const v=m[k]/255,b=Math.max(0,Math.min(1,v*2-1)),a=Math.min(1,v*2)-b,l=(n[k]+n[k+1]+n[k+2])/765;for(let c=0;c<3;c++)d[k+c]=n[k+c]*(1-a-b)+l*(a*A[c]+b*B[c]);d[k+3]=n[k+3]}
  el.width=el.height=z;cx.putImageData(im,0,0);cx.fillStyle='rgba(253,241,224,.6)';for(const[x,y,r]of q.props)cx.fillRect(x-r,y-1.3,r*2,2.6)}catch(e){note(e);el.width=el.height=208;cx.scale(208/24,208/24);cx.fillStyle='#fff';cx.fill(new Path2D('M21 15v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V8l-8 5v2l8-2.500V18l-2 1.500V21l3.500-1 3.500 1v-1.500L13 18v-5.500z'))}}
const top=(id,pt='classic')=>`<canvas class="ovh" data-id="${id}" data-pt="${pt}" width="208" height="208" aria-hidden="true"></canvas>`;
async function fill(el){if(el.matches('.ovh'))return above(el);const{id,pt,fit,see}=el.dataset,k=id+pt+fit+see;let s;try{s=await sprite(id,pt,fit,see)}catch(e){note(e);return}if(!el.isConnected||k!==el.dataset.id+el.dataset.pt+el.dataset.fit+el.dataset.see)return;
  const w=Math.round((el.clientWidth||150)*Math.min(3,devicePixelRatio||1)),h=Math.round(w*67/154),[a,b,c]=span(s),z=Math.min(w*.96/(c-a),h*.93/-b),cx=el.getContext('2d');el.width=w;el.height=h;cx.imageSmoothingQuality='high';cx.translate(w/2-(a+c)/2*z,h*.97);cx.scale(z,z);cx.drawImage(s.cv,s.x,s.y);blades(cx,s)}
const near=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){near.unobserve(e.target);fill(e.target)}},{rootMargin:'250px'});
const again=id=>{for(const e of document.querySelectorAll(`canvas.pl[data-id="${id}"]`))if(e.dataset.fit&&e.isConnected)near.observe(e)};
/* a side view for the page. It draws itself once it's there */
const side=(id,pt='classic',fit='',see='')=>`<canvas class="pl" data-id="${id}" data-pt="${pt}" data-fit="${fit}" data-see="${see}" width="154" height="67" aria-hidden="true"></canvas>`;

/* ---------- in 3D ---------- */
let T=null,three=null,R=null,S,C,sun,floor,dead=0,cur=null,live=null,raf=0,yaw=0,pit=.1,zoom=1,goal=null,last=0,spin=0,want='';
const cv=document.createElement('canvas');cv.className='gl';cv.tabIndex=0;
const engine=()=>three??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='three.min.js';s.onload=()=>{T=self.THREE;ok()};s.onerror=()=>{three=null;s.remove();no(Error('three.min.js didn\'t load'))};document.head.append(s)});
/* what stops a phone showing it, if anything does */
const can=()=>!dead&&!!self.DecompressionStream&&!!(self.WebGL2RenderingContext||self.WebGLRenderingContext);
function start(){if(R)return;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){dead=1;throw e}R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;S=new T.Scene;C=new T.PerspectiveCamera(22,1,.1,900);
  /* a dusk sky and some hangar lights, so the shiny bits have something to reflect */
  const c=document.createElement('canvas');c.width=16;c.height=256;const x=c.getContext('2d'),l=x.createLinearGradient(0,0,0,256);for(const[p,h]of[[0,'#8b9bd0'],[.3,'#d9cbe6'],[.44,'#ffe2bd'],[.5,'#fff2d8'],[.51,'#7d5a62'],[.7,'#4a3552'],[1,'#2c2038']])l.addColorStop(p,h);x.fillStyle=l;x.fillRect(0,0,16,256);const sky=new T.CanvasTexture(c);sky.encoding=T.sRGBEncoding;
  const E=new T.Scene;E.add(new T.Mesh(new T.SphereGeometry(50,24,16),new T.MeshBasicMaterial({map:sky,side:T.BackSide})));for(const[a,b,w]of[[-22,16,9],[14,26,14],[10,-28,12],[-12,-20,8]]){const m=new T.Mesh(new T.BoxGeometry(w,.6,5),new T.MeshBasicMaterial({color:new T.Color(4,3.8,3.4)}));m.position.set(a,26,b);E.add(m)}
  const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(E,.02).texture;pm.dispose();
  sun=new T.DirectionalLight(0xfff0da,2.1);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sun.shadow.radius=5;S.add(sun,sun.target);
  floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({color:0x140a20,opacity:.55}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;S.add(floor);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=1;note('the 3D view was switched off by the phone');stage()});cv.addEventListener('webglcontextrestored',()=>{dead=0;R=null;cur=null;stage()})}
/* a square of woven carbon */
const weave=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');for(let j=0;j<64;j++)for(let i=0;i<64;i++){const u=i>>3,v=j>>3,up=((u-v)%4+4)%4<2,k=(up?46:30)+16*Math.sin((up?i%8:j%8)/7*Math.PI)|0;x.fillStyle=`rgb(${k},${k+2},${k+7})`;x.fillRect(i,j,1,1)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
/* turns her file into something three.js can draw. In the file x runs from nose to tail, y to her right and z up */
async function build(id){const p=await get(id),raw=await new Response(new Blob([p.at(p.geo)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=p.nv,q=new Uint16Array(raw.slice(0,n*10)),end=n*10+p.ni*(p.big?4:2),ix=new(p.big?Uint32Array:Uint16Array)(raw.slice(n*10,end)),no=new Int8Array(raw,end),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),wv=new Float32Array(n*2),k=p.size/65535,wk=63/(p.len||p.size);
  for(let i=0;i<n;i++){const x=p.lo[0]+q[i]*k,y=p.lo[1]+q[n+i]*k,z=p.lo[2]+q[2*n+i]*k;pos.set([x,z,-y],i*3);nor.set([no[i]/127,no[2*n+i]/127,-no[n+i]/127],i*3);uv[i*2]=q[3*n+i]/32767;uv[i*2+1]=q[4*n+i]/32767;wv[i*2]=x*wk;wv[i*2+1]=y*wk}
  const at=(a,s)=>new T.BufferAttribute(a,s),P=at(pos,3),N=at(nor,3),U=at(uv,2),V=at(wv,2),I=at(ix,1),o=new T.Group,part={},A={value:new T.Color},B={value:new T.Color},mats={},tex=[];
  const pics=await Promise.all(p.skins.map(s=>s&&Promise.all(s.map(b=>pic(p.at(b))))));
  const skin=i=>{const[a,m]=pics[i].map((g,j)=>{const t=new T.Texture(g);t.format=j?T.LuminanceFormat:T.RGBFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;tex.push(t);return t}),M=new T.MeshStandardMaterial({map:a,roughness:.34,side:T.DoubleSide});M.envMapIntensity=.95;
    M.onBeforeCompile=s=>{Object.assign(s.uniforms,{uM:{value:m},uA:A,uB:B});s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uM;uniform vec3 uA,uB;').replace('#include <map_fragment>','vec3 pn=texture2D(map,vUv).rgb;float pv=texture2D(uM,vUv).r,pb=clamp(pv*2.-1.,0.,1.),pa=clamp(pv*2.,0.,1.)-pb;pn=pn*(1.-pa-pb)+dot(pn,vec3(.3333))*(pa*uA+pb*uB);diffuseColor.rgb*=pow(pn,vec3(2.2));')};return M};
  const plain=m=>{const[c,r=.4,me=0,,al=1]=p.mats[m]||['#c4c8cd'],M=new T.MeshStandardMaterial({roughness:r,metalness:me,side:T.DoubleSide});M.color.set(c).convertSRGBToLinear();M.envMapIntensity=.9;
    if(m==='carbon'){M.map=weave();tex.push(M.map);M.color.set('#ffffff');M.roughness=.5;M.envMapIntensity=.5}
    if(m==='glass'){M.transparent=true;M.opacity=.9;M.roughness=.06}
    if(m==='xray'||m==='xrayband'){M.transparent=true;M.depthTest=M.depthWrite=false;M.toneMapped=false;M.opacity=m==='xray'?.5:.9;M.emissive.set(m==='xray'?'#7a3c00':'#8a6a30').convertSRGBToLinear()}
    if(m==='fire'||m==='hot'){M.transparent=true;M.depthWrite=false;M.opacity=al;M.toneMapped=false;M.emissive.set(c).convertSRGBToLinear();M.emissiveIntensity=.8}return M};
  let r=0,top=0,mid=[1e9,-1e9];const c0=new T.Vector3;
  for(const[s,u,m,f,cnt]of p.mesh){const g=new T.BufferGeometry;g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('uv',m==='carbon'?V:U);g.setIndex(I);g.setDrawRange(f,cnt);const M=mats[m]??=m.startsWith('skin')?skin(+m.slice(4)):plain(m),x=new T.Mesh(g,M);x.frustumCulled=false;x.castShadow=x.receiveShadow=!/^(glass|xray|xrayband|fire|hot)$/.test(m);x.renderOrder=m.startsWith('xray')?5:m==='glass'?2:/fire|hot/.test(m)?3:0;
    const key=s+'|'+u;if(!part[key]){part[key]={s,u,g:new T.Group,k:1,b:[]};o.add(part[key].g)}part[key].g.add(x);if(m==='xray')part[key].in=1;
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let j=f;j<f+cnt;j++){const i=ix[j]*3;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],pos[i+k]);hi[k]=Math.max(hi[k],pos[i+k])}}part[key].b.push(lo,hi);if(!s){mid[0]=Math.min(mid[0],lo[0]);mid[1]=Math.max(mid[1],hi[0]);top=Math.max(top,hi[1])}}
  c0.set((mid[0]+mid[1])/2,0,0);const w=Array(18).fill(0);for(const[s,,,f,cnt]of p.mesh)if(!s)for(let j=f;j<f+cnt;j+=7){const i=ix[j]*3,x=pos[i]-c0.x,z=pos[i+2];r=Math.max(r,Math.hypot(x,z));for(let k=0;k<18;k++)w[k]=Math.max(w[k],Math.abs(x*Math.cos(k*Math.PI/18)+z*Math.sin(k*Math.PI/18)))}
  return{id,o,part,mats,A,B,c:c0,r,w,top,p,free(){for(const t of tex)t.dispose();for(const m of Object.values(mats))m.dispose();o.traverse(x=>x.geometry?.dispose())}}}
const FROM={e:[-1.6,.4,0],p:[-2,0,0],t:[0,-1.2,0],c:[0,1.6,0],h:[0,-1.4,-.6]};
/* puts her in her paint, with the right parts on. add is one that flies in */
function dress(m,pt,fit,add,see=live?.dataset.see){const q=m.p,[a,b]=pair(q,pt).map(rgb);m.A.value.setRGB(...a.map(v=>v/255));m.B.value.setRGB(...b.map(v=>v/255));for(const[k,h]of[['a',a],['b',b]])m.mats[k]?.color.setRGB(...h.map(v=>v/255)).convertSRGBToLinear();
  const slick=fit.includes('p')&&!q.mesh.some(x=>x[0]==='p'),sh=pt==='classic'?q.shine:0;for(const k in m.mats)if(k.startsWith('skin')){m.mats[k].metalness=slick?.45:sh;m.mats[k].roughness=slick?.13:sh?.3:.34}
  for(const x of Object.values(m.part)){x.g.visible=(!x.s||fit.includes(x.s))&&!(x.u&&fit.includes(x.u))&&(!x.in||see===x.s);x.k=add&&x.s===add&&!calm()?0:1;x.g.position.set(0,0,0)}R.shadowMap.needsUpdate=true}
/* how far she reaches each side of the middle, seen from any way round. It's worked out every 10 degrees */
const wide=(m,y)=>{const k=((y%Math.PI+Math.PI)%Math.PI)*18/Math.PI,i=k|0;return m.w[i]+(m.w[(i+1)%18]-m.w[i])*(k-i)};
function aim(){const m=cur,w=C.aspect,half=Math.tan(C.fov*Math.PI/360),d=(Math.max(wide(m,yaw)*.95/(half*w),m.top*.62/half)+wide(m,yaw+Math.PI/2)*.3)*zoom,t=new T.Vector3(m.c.x,m.top*.5,0);if(goal?.c)t.lerp(goal.c,goal.k);
  C.position.set(t.x-Math.sin(yaw)*Math.cos(pit)*d,t.y+Math.sin(pit)*d,Math.cos(yaw)*Math.cos(pit)*d);C.lookAt(t);C.near=d*.08;C.far=d*6;
  /* her wheels stand a little way up from the bottom, on the hangar floor */
  C.clearViewOffset();C.updateProjectionMatrix();C.updateMatrixWorld();const H=1e3/w,at=(1-new T.Vector3(m.c.x,0,0).project(C).y)/2;C.setViewOffset(1e3,H,0,(at-FLOOR)*H*(1-(goal?.k||0)),1e3,H);C.updateProjectionMatrix()}
const FLOOR=.87;
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return 0;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(w,h,false);C.aspect=w/h;return 1}
const kick=()=>{if(!raf&&cur&&live)raf=requestAnimationFrame(tick)};
/* only draws while something's moving, to save the battery */
function tick(t){raf=0;if(!cur||!live?.isConnected)return;const dt=Math.min(.05,(t-last)/1e3||.016);last=t;let more=0;
  for(const q of Object.values(cur.part))if(q.k<1){q.k=Math.min(1,q.k+dt*1.3);const e=(1-q.k)**3,f=FROM[q.s],z=cur.r*.5*e;q.g.position.set(f[0]*z,f[1]*z,f[2]*z);R.shadowMap.needsUpdate=true;more=1}
  if(goal){goal.t+=dt/goal.s;const e=calm()?1:Math.min(1,goal.t),k=e*e*(3-2*e);yaw=goal.y0+(goal.y1-goal.y0)*k;pit=goal.p0+(goal.p1-goal.p0)*k;zoom=goal.z0+(goal.z1-goal.z0)*k;goal.k=goal.c?goal.out?1-k:k:0;if(e<1)more=1;else if(goal.out||!goal.c)goal=null}
  if(Math.abs(spin)>.02){yaw+=spin*dt;spin*=Math.pow(.04,dt);more=1}
  aim();R.render(S,C);if(more)kick()}
const swing=(y,p,z,s,more={})=>{goal={t:0,s,y0:yaw,y1:yaw+Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw)),p0:pit,p1:p,z0:zoom,z1:z,k:0,...more};last=performance.now();kick()};
const say=(el,m)=>{let s=el.querySelector('small');if(!m)return void s?.remove();if(!s)el.append(s=document.createElement('small'));s.textContent=m;s.setAttribute('role','status')};
/* there's one 3D view, and the last place on the page that asked for it gets it. Until it's ready, and if it never is, the side view underneath does the job */
async function stage(){const el=[...document.querySelectorAll('.v3')].filter(e=>e.getClientRects().length).at(-1);if(!el){live=null;return}const{id,pt,fit='',add=''}=el.dataset,key=[id,pt,fit].join(),fresh=!live||add||cur?.id!==id,same=live===el;if(same&&want===key&&el.contains(cv))return;want=key;live=el;const ours=()=>live===el&&want===key;
  if(!can()){el.classList.remove('on');return say(el,'This phone can\'t show her in 3D, so here\'s her side view.')}
  try{if(cur?.id!==id){const w=setTimeout(()=>ours()&&say(el,'Getting her 3D model'),400);let m;try{const[,x]=await Promise.all([engine(),get(id)]);if(!ours())return;start();m=await build(id)}finally{clearTimeout(w)}if(!ours())return m.free();if(cur){S.remove(cur.o);cur.free()}cur=m;S.add(m.o);
      floor.position.set(m.c.x,.002*m.r,0);floor.scale.setScalar(m.r*8);sun.target.position.set(m.c.x,m.top*.4,0);sun.position.set(m.c.x-m.r*.7,m.r*1.9,m.r*.9);const s=sun.shadow.camera;s.left=s.bottom=-m.r*1.25;s.right=s.top=m.r*1.25;s.near=.1;s.far=m.r*5;s.updateProjectionMatrix()}
    say(el);dress(cur,pt,fit,add);if(!el.contains(cv)){el.append(cv);cv.setAttribute('role','img');cv.setAttribute('aria-label',`${el.dataset.n||'Your plane'} in 3D. Drag, or use the arrow keys, to turn her around.`)}
    if(!size())return;el.classList.add('on');zoom=1;spin=0;goal=null;if(fresh){if(calm()){yaw=.62;pit=.1}else{yaw=add?1.25:.05;pit=.06;swing(.62,.1,1,add?1.7:1.3)}}if(add)delete el.dataset.add;last=performance.now();kick()}
  catch(e){note(e);if(!ours())return;want='';el.classList.remove('on');say(el,dead?'This phone can\'t show her in 3D, so here\'s her side view.':navigator.onLine===false?'Her 3D model isn\'t on this phone yet. She\'ll be here once you\'ve got a signal.':'Her 3D model didn\'t download. Open the hangar again to have another go.')}}
/* a closer look at one part. If she hasn't got it, it goes on for a moment so you can see it */
let peek=0;const away=()=>document.querySelector('.close')?.classList.remove('close');
function look(s){const flat=live?.querySelector('canvas.pl');if(!live)return 0;clearTimeout(peek);if(!live.classList.contains('on')||!cur){const f=live.dataset.fit;flat.dataset.fit=f.includes(s)?f:f+s;flat.dataset.see=s;fill(flat);peek=setTimeout(()=>{flat.dataset.fit=f;flat.dataset.see='';fill(flat)},2600);return 1}const{pt,fit=''}=live.dataset,own=fit.includes(s),q=Object.values(cur.part).filter(x=>x.s===s);dress(cur,pt,own?fit:fit+s,own&&!q.some(x=>x.in)?'':s,s);const c=new T.Vector3(cur.c.x,cur.top*.5,0),b=q.flatMap(x=>x.b);let z=.85;if(b.length){const lo=[0,1,2].map(k=>Math.min(...b.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...b.map(v=>v[k])));c.set((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2);z=Math.min(1,Math.max(.3,Math.hypot(...hi.map((h,k)=>h-lo[k]))*.95/cur.r))}
  live.parentElement.classList.add('close');swing(s==='h'?.95:s==='t'?.5:.75,s==='c'&&z>.8?.34:s==='h'?.03:.09,z,.8,{c,s:.8});
  peek=setTimeout(()=>{if(!live)return;away();const d=live.dataset;dress(cur,d.pt,d.fit||'');const y=yaw,k={y0:yaw,p0:pit,z0:zoom};swing(.62,.1,1,.9,{c,out:1});goal.k=1},own?2600:3400);return 1}
/* the side facing you follows your finger. More yaw takes the camera round to the left, which brings that side to the right */
{let id=null,x=0,t=0;cv.addEventListener('pointerdown',e=>{id=e.pointerId;x=e.clientX;t=e.timeStamp;spin=0;goal=null;zoom=1;clearTimeout(peek);away();if(live&&cur)dress(cur,live.dataset.pt,live.dataset.fit||'');cv.setPointerCapture(id);kick()});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const d=e.clientX-x,k=Math.max(8,e.timeStamp-t);x=e.clientX;t=e.timeStamp;yaw+=d*.0095;spin=calm()?0:spin*.4+d*.0095/k*1e3*.6;kick()});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;if(e.timeStamp-t>90)spin=0;last=performance.now();kick()});
cv.addEventListener('keydown',e=>{const d={ArrowLeft:-.2,ArrowRight:.2}[e.key];if(!d)return;e.preventDefault();goal=null;zoom=1;yaw+=d;kick()})}
/* the place for it on a page, with her side view underneath */
const place=(id,pt,fit,n,add='')=>`<div class="v3" data-id="${id}" data-pt="${pt}" data-fit="${fit}" data-n="${n}" data-add="${add}" data-see="${add}">${side(id,pt,fit,add)}</div>`;

/* finds new side views and 3D places as pages are drawn */
new MutationObserver(l=>{let v=0;for(const m of l){for(const e of m.addedNodes)if(e.nodeType===1){for(const c of e.matches('canvas.pl,canvas.ovh')?[e]:e.querySelectorAll('canvas.pl,canvas.ovh'))near.observe(c);if(e.matches('.v3')||e.querySelector('.v3'))v=1}for(const e of m.removedNodes)if(e.nodeType===1&&(e.matches('.v3')||e.querySelector('.v3')))v=1}if(v)stage()}).observe(document.documentElement,{childList:true,subtree:true});
addEventListener('resize',()=>{if(cur&&live?.contains(cv)&&size())kick()});addEventListener('online',()=>{if(live&&!live.classList.contains('on'))stage()});
return{side,top,place,sprite,paint,look,get,have,sides,stage,warn,use(p,n){paints=p;note=n},get state(){return{on:!!live?.classList.contains('on'),id:cur?.id,moving:!!raf||!!goal,yaw,zoom,shown:cur?Object.values(cur.part).filter(q=>q.g.visible&&q.s).map(q=>q.s).filter((s,i,a)=>a.indexOf(s)===i).join(''):'',dead}}}})();
