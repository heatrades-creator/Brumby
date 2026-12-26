/* Everything you can buy with gold: paint, outfits for Brumby and things for the hangar. Looks only. Nothing here changes a question or a score. */
const HANGAR=(()=>{
const PLANE=PLANES; /* planes.js draws them, and fleet.js says what they are. You earn those on side trips */
const PAINT={
classic:{n:'Bush classic',p:0,a:'#fdf1e0',b:'#e0562f'},wattle:{n:'Wattle',p:150,a:'#ffc25a',b:'#2f6b4a'},reef:{n:'Reef',p:150,a:'#5fd0d8',b:'#174f8a'},gum:{n:'Gum leaf',p:250,a:'#a9cf9c',b:'#1f7a70'},galah:{n:'Galah',p:400,a:'#f08ba6',b:'#8c8798'},
dusk:{n:'Outback dusk',p:600,a:'#e0562f',b:'#5b2147'},midnight:{n:'Night freight',p:800,a:'#3b4a86',b:'#ffc25a'},opal:{n:'Black opal',p:1500,a:'#2b2f4a',b:'#38e0c8'}};
const HAT={none:{n:'Just the mullet',p:0},cap:{n:'Trucker cap',p:200},beanie:{n:'Beanie',p:300},akubra:{n:'Bush hat',p:600},flyer:{n:'Leather helmet',p:900},crown:{n:'Birdsville crown',p:3000}};
const SHADES={sunset:{n:'Sunset',p:0,c:['#2b1b4a','#c2452d','#ffc25a','#3a1716']},ice:{n:'Glacier',p:200,c:['#12305a','#4aa8d8','#dff6ff','#123a5a']},gum:{n:'Gum',p:200,c:['#0f3a2c','#2f9a68','#d9f5a8','#0f3a2c']},galah:{n:'Galah',p:350,c:['#5a1a3a','#e85a8a','#ffd7e2','#4a1430']},gold:{n:'Gold rush',p:1200,c:['#8a5a10','#f0b33c','#fff3c8','#9a6a1a']}};
const JACKET={teal:{n:'Teal fleece',p:0,c:['#3f9c8c','#1c5f59','#174f4b']},red:{n:'Flying doctor',p:250,c:['#d8432f','#8e2418','#731c12']},khaki:{n:'Station khaki',p:250,c:['#b39a66','#6e5a34','#5a4a2a']},hivis:{n:'Hi-vis',p:400,c:['#ff9a2c','#d95a10','#b8480a']},navy:{n:'Airline navy',p:700,c:['#3a4f8c','#1b2750','#141d3e']},gold:{n:'Gold lamé',p:2000,c:['#ffd97a','#c4851a','#a06a10']}};
/* things for the hangar, drawn in a 390 by 220 scene */
const DECOR={
swag:{n:'Swag and pillow',p:100,s:'<path d="M34 196h50q8 0 8-9t-8-9H34z" fill="#5a7a4a"/><circle cx="34" cy="187" r="9" fill="#3f5a34"/><circle cx="34" cy="187" r="4" fill="#5a7a4a"/><path d="M50 178v18M70 178v18" stroke="#2a1230" stroke-width="3"/>'},
esky:{n:'Esky',p:200,s:'<path d="M98 176h36v20H98z" fill="#d8432f"/><path d="M95 168h42v9H95z" fill="#fdf1e0"/><path d="M108 168v-6h16v6" stroke="#cdb6d2" stroke-width="3" fill="none"/>'},
sock:{n:'Windsock',p:300,s:'<path d="M360 196V92" stroke="#cdb6d2" stroke-width="4"/><path d="M358 92l-40 8v10l40 8z" fill="#e0562f"/><path d="M348 94v22l-10-2v-18zM330 98v14l-8-2v-10z" fill="#fdf1e0"/>'},
dog:{n:'Blue heeler',p:700,s:'<path d="M262 196c-4-18 2-30 14-32l4-12-2-10 8 7h10l7-7-1 12c4 6 2 12-6 14-2 10 2 20 0 28z" fill="#6a7488"/><path d="M270 196c-2-12 2-22 8-24 4 8 4 16 2 24zM290 156h12q2 8-8 9z" fill="#c98a4b"/><path d="M278 142l8 7-6 5zM303 142l-7 7 6 5z" fill="#2a1230"/><circle cx="288" cy="156" r="2" fill="#1b0e29"/><circle cx="298" cy="156" r="2" fill="#1b0e29"/><path d="M291 162h6l-3 3z" fill="#1b0e29"/><path d="M262 194q-14-2-12-14" stroke="#6a7488" stroke-width="6" fill="none" stroke-linecap="round"/>'},
jukebox:{n:'Jukebox',p:1000,s:'<path d="M8 196v-62q0-22 21-22t21 22v62z" fill="#7a2f5a"/><path d="M14 150v-16q0-16 15-16t15 16v16z" fill="#ffc25a"/><path d="M19 148v-13q0-11 10-11t10 11v13z" fill="#fff3c8"/><path d="M14 158h30v30H14z" fill="#2a1230"/><path d="M18 164h22M18 172h22M18 180h22" stroke="#38e0c8" stroke-width="3"/>'},
neon:{n:'Neon sign',p:1400,s:'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="142" y="22" width="106" height="36" rx="10" stroke="#ff6fa0" stroke-width="3.500"/><rect x="142" y="22" width="106" height="36" rx="10" stroke="#ff6fa0" stroke-width="10" opacity=".25"/></g><text x="195" y="41" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="700" fill="#8ff5e6" style="font-family:var(--h)">COLD DRINKS</text>'},
ute:{n:'The ute',p:2600,s:'<path d="M300 172h34l12-20h26q8 0 8 8v24h-80z" fill="#3f86c8"/><path d="M340 168l8-12h12v12z" fill="#bfe3ff"/><path d="M296 162h40v6h-40z" fill="#2d64a8"/><circle cx="316" cy="188" r="10" fill="#17101f"/><circle cx="364" cy="188" r="10" fill="#17101f"/><circle cx="316" cy="188" r="4" fill="#cdb6d2"/><circle cx="364" cy="188" r="4" fill="#cdb6d2"/>'}};
const CAT={paint:['Paint',PAINT],hat:['Hats',HAT],shades:['Sunnies',SHADES],jacket:['Jackets',JACKET],decor:['For the hangar',DECOR]};
const FREE={paint:'classic',hat:'none',shades:'sunset',jacket:'teal'};
const col=(k,pt)=>({a:PAINT[pt].a,b:PAINT[pt].b,g:'#7fc4e8',k:'#231a2e',m:'#9aa3b5',w:'rgba(27,14,41,.28)'})[k];
const open=d=>!/z/i.test(d); /* struts and legs are lines, everything else is filled */
const props=id=>{const q=PLANE[id].prop;return!q?[]:q[0].length?q:[q]};
const planeIn=(id,pt)=>PLANE[id].s.map(([k,d])=>open(d)?`<path d="${d}" stroke="${col(k,pt)}" stroke-width="2.500" fill="none"/>`:`<path d="${d}" fill="${col(k,pt)}"/>`).join('')+props(id).map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="2.200" ry="${r}" fill="#231a2e"/><circle cx="${x}" cy="${y}" r="${Math.min(3,r/5)}" fill="${PAINT[pt].b}"/>`).join('');
const plane=(id,pt='classic')=>`<svg class="pl" viewBox="-7 -5 154 67" aria-hidden="true">${planeIn(id,pt)}</svg>`;
/* the same drawing for the canvas in flight.js */
const cache={};
function paint(cx,id,pt,spin){for(const[k,d]of PLANE[id].s){const p=cache[d]??=new Path2D(d);if(open(d)){cx.strokeStyle=col(k,pt);cx.lineWidth=2.5;cx.stroke(p)}else{cx.fillStyle=col(k,pt);cx.fill(p)}}
  for(const[x,y,r]of props(id)){cx.fillStyle=spin==null?'#231a2e':'rgba(253,241,224,.38)';cx.beginPath();cx.ellipse(x,y,spin==null?2.2:4,r,0,0,7);cx.fill();if(spin!=null){cx.fillStyle='rgba(35,26,46,.75)';cx.beginPath();cx.ellipse(x,y,1.6,Math.abs(Math.cos(spin))*r+1,0,0,7);cx.fill()}
  cx.fillStyle=PAINT[pt].b;cx.beginPath();cx.arc(x,y,Math.min(3,r/5),0,7);cx.fill()}}
/* selling up leaves a bit over, so a new plane counts as gold back. The made-up planes the hangar sold at first have no price any more, which hands their gold back too. WAS is what each one cost */
const WAS={taildragger:400,floaty:800,biplane:1200,duster:1800,twin:2500,warbird:3500,jet:5000};
const price=k=>{const[c,i]=k.split(':');return c==='air'?-FLEET.PROFIT:CAT[c]?.[1][i]?.p??0};
function scene(eq,own,brumby){let s='<defs><linearGradient id="hs" x2="0" y2="1"><stop stop-color="#5b2147"/><stop offset=".7" stop-color="#e0562f"/><stop offset="1" stop-color="#ffc25a"/></linearGradient></defs><path d="M0 0h390v220H0z" fill="#2f2040"/>';
  for(let x=0;x<390;x+=13)s+=`<path d="M${x} 0v180" stroke="#382749" stroke-width="5"/>`;
  s+='<path d="M62 180V66h266v114z" fill="url(#hs)"/><circle cx="270" cy="146" r="22" fill="#ffd98a"/><path d="M62 164q60-14 130-6t136-4v26H62z" fill="#4a1f33"/><path d="M62 66h266M62 66v114M328 66v114" stroke="#1b0e29" stroke-width="6" fill="none"/><path d="M0 180h390v40H0z" fill="#4b3a58"/><path d="M0 180h390" stroke="#5f4b6e" stroke-width="3"/>';
  for(const k of['neon','jukebox','sock','ute'])if(own['decor:'+k])s+=DECOR[k].s;
  s+=`<ellipse cx="196" cy="200" rx="96" ry="9" fill="#1b0e29" opacity=".45"/><g transform="translate(96 108) scale(1.44)">${planeIn(eq.plane,eq.paint)}</g>`;
  for(const k of['swag','esky','dog'])if(own['decor:'+k])s+=DECOR[k].s;
  return `<div class="hgr"><svg viewBox="0 0 390 220" role="img" aria-label="Your hangar">${s}</svg>${brumby}</div>`}
return{WAS,PAINT,HAT,SHADES,JACKET,DECOR,CAT,FREE,plane,paint,price,scene}})();
