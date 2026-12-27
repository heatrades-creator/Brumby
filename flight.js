/* The little flight along the top of a lesson. The plane moves on as you answer, bumps about when you slip up and gets a tailwind when you're on a roll. */
const Flight=(()=>{
const SKY={outback:['#4a2358','#e8703a','#8a3a22','#b8542a','#c9673a'],tropic:['#1d5a86','#8fdcd0','#2a7a5a','#1f9a8c','#e8c98a'],sea:['#1c3f7a','#7cc4e0','#2a5a94','#1c6a94','#e8d2a0'],mountain:['#2c4a86','#c4dcf0','#8fa2c4','#4a6a58','#5a7a5a'],desert:['#7a3a5a','#ffcf8a','#d99a5a','#e8b46a','#e0a85a'],city:['#2a2350','#f08a6a','#4a3a6a','#3a2c54','#5a5a66'],ice:['#23406a','#cfeaf4','#a8cfe4','#e4f4fa','#f0f8fc'],storm:['#1c2438','#6a7a90','#3a4a5e','#2a5a6a','#5a6a5a']};
const LAND={3:'outback',4:'outback',5:'tropic',6:'mountain',7:'desert',8:'mountain',9:'city',10:'ice',11:'mountain',12:'storm',17:'mountain',2:'ice',16:'sea',1:'sea',13:'ice',14:'city',15:'sea'};
const cv=document.createElement('canvas');cv.className='fly';cv.setAttribute('aria-hidden','true');const cx=cv.getContext('2d');
let W=0,H=0,D=1,raf=0,on=0,o={},ship=null,x=0,to=0,sc=0,bump=0,wind=0,gloom=0,puffs=[],last=0;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const alt=p=>ease((p-.03)/.2)*(1-ease((p-.76)/.21));
function size(){const b=cv.getBoundingClientRect();if(!b.width)return false;D=Math.min(2,devicePixelRatio||1);if(b.width!==W||b.height!==H||cv.width!==Math.round(b.width*D)){W=b.width;H=b.height;cv.width=Math.round(W*D);cv.height=Math.round(H*D)}return true}
const hills=(base,amp,len,par,seed,c,sharp)=>{cx.fillStyle=c;cx.beginPath();cx.moveTo(0,H);for(let i=0;i<=W+8;i+=sharp?14:7){const u=(i+sc*par)/len+seed;let h=sharp?Math.abs(((u*1.7)%2+2)%2-1)*.7+Math.abs(((u*3.1+.4)%2+2)%2-1)*.3:.5+.32*Math.sin(u*2.1)+.18*Math.sin(u*5.3+1);cx.lineTo(i,base-h*amp)}cx.lineTo(W,H);cx.fill()};
function blocks(base,par,c,lit){for(let i=-1;i<W/22+2;i++){const n=i+Math.floor(sc*par/22),h=14+((n*7919%23)+23)%23,px=n*22-sc*par;cx.fillStyle=c;cx.fillRect(px,base-h,19,h+30);if(lit){cx.fillStyle='rgba(255,217,138,.75)';for(let k=0;k<3;k++)if((n*31+k*17)%5>1)cx.fillRect(px+4+(k%2)*8,base-h+5+k*7,3,3)}}}
function draw(t){if(!size())return;const S=SKY[o.land]||SKY.outback,g0=H-13,px=W*(.17+.5*x),al=alt(x);cx.setTransform(D,0,0,D,0,0);
  let g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,S[0]);g.addColorStop(1,S[1]);cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.fillStyle='rgba(255,240,205,.8)';cx.beginPath();cx.arc(W*.8,H*.42,8,0,7);cx.fill();
  if(o.land==='city')blocks(g0-2,.25,S[2],1);else hills(g0,o.land==='mountain'||o.land==='ice'?46:o.land==='sea'?9:24,o.land==='mountain'?70:95,.2,2,S[2],o.land==='mountain'||o.land==='ice');
  cx.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<4;i++){const u=((i*137.5-sc*.45)%(W+90)+W+90)%(W+90)-45,v=H*(.16+.11*(i%3));cx.beginPath();cx.ellipse(u,v,19,5,0,0,7);cx.ellipse(u+9,v-4,10,5.500,0,0,7);cx.fill()}
  if(o.land==='sea'||o.land==='tropic'||o.land==='storm'){cx.fillStyle=S[3];cx.fillRect(0,g0-6,W,30);cx.strokeStyle='rgba(255,255,255,.35)';cx.lineWidth=1.5;for(let i=0;i<14;i++){const u=((i*61-sc*.9)%(W+30)+W+30)%(W+30)-15;cx.beginPath();cx.moveTo(u,g0+1+(i%3)*4);cx.lineTo(u+10,g0+1+(i%3)*4);cx.stroke()}}else hills(g0+3,11,60,.8,5,S[3]);
  /* a strip to leave from and a strip to land on */
  const far=W*1.9;for(const r of[W*.02-x*far,W*.44+(1-x)*far]){if(r>W||r<-W*.6)continue;cx.fillStyle=S[4];cx.fillRect(r-20,g0+1,W*.52+40,14);cx.fillStyle='#4a4352';cx.fillRect(r,g0+3,W*.52,8);cx.fillStyle='#fff';for(let i=8;i<W*.5;i+=22)cx.fillRect(r+i,g0+6.200,11,1.800)}
  if(gloom>0){cx.fillStyle=`rgba(20,16,40,${Math.min(.42,gloom*.09)})`;cx.fillRect(0,0,W,H)}
  if(wind>0){cx.strokeStyle=`rgba(255,217,138,${Math.min(.8,wind)})`;cx.lineWidth=2;for(let i=0;i<7;i++){const u=((i*83-t*.42)%(W+80)+W+80)%(W+80)-40,v=12+i*(H-34)/7;cx.beginPath();cx.moveTo(u,v);cx.lineTo(u+34,v);cx.stroke()}}
  for(const p of puffs){cx.fillStyle=`rgba(60,48,80,${p.a})`;cx.beginPath();cx.ellipse(p.x,p.y,p.r*1.5,p.r,0,0,7);cx.fill()}
  const k=Math.min(.62,H/118),sh=bump>0&&!still()?Math.sin(t/38)*7*bump:0,bob=still()?0:Math.sin(t/620)*1.8*al,py=g0+5-59*k-al*(H-76*k-8)+sh+bob,tilt=(alt(x+.02)-alt(x-.02))*-.75+(bump>0&&!still()?Math.sin(t/55)*.16*bump:0);
  cx.save();cx.translate(px,py+32*k);cx.rotate(tilt);cx.scale(k,k);cx.translate(-70,-32);if(o.roll>=5){cx.strokeStyle='rgba(255,194,90,.7)';cx.lineWidth=3;cx.beginPath();cx.moveTo(2,30);cx.lineTo(-90,30+Math.sin(t/160)*3);cx.stroke()}if(ship)MODELS.paint(cx,ship,still()?null:t/40,al*(1-ease((x-.86)/.1)),k*D);cx.restore();
  cx.fillStyle='rgba(20,10,32,.55)';cx.fillRect(0,H-4,W,4);cx.fillStyle='#ffc25a';cx.fillRect(0,H-4,W*x,4)}
function loop(t){raf=0;if(!on)return;const dt=Math.min(60,t-last||16);last=t;if(!document.hidden&&cv.isConnected){const f=dt/16.700;x+=(to-x)*(1-Math.pow(.955,f));if(Math.abs(to-x)<.0006)x=to;const taxi=x<.02||x>.985;sc+=(taxi?0:1.1+wind*2.500+Math.abs(to-x)*26)*f;bump=Math.max(0,bump-.014*f);wind=Math.max(0,wind-.010*f);for(const p of puffs){p.x-=2.200*f;p.a-=.006*f}puffs=puffs.filter(p=>p.a>0);draw(t)}
  if(on)raf=requestAnimationFrame(loop)}
const kick=()=>{if(still()){x=to;requestAnimationFrame(t=>on&&draw(t))}else if(!raf)raf=requestAnimationFrame(loop)};
return{open(p){const me=o={land:LAND[p.c]||'outback',roll:0};ship=null;MODELS.sprite(p.plane,p.paint,p.fit).then(s=>{if(o===me){ship=s;if(on)kick()}},MODELS.warn);x=to=p.at||0;sc=p.c*400||0;bump=wind=gloom=0;puffs=[];on=1;kick()},
 /* the lesson redraws itself for every question, so the canvas is moved into each new header */
 mount(el){if(el){el.replaceWith(cv);W=0;if(on)kick()}},go(p){to=Math.max(0,Math.min(1,p));if(on)kick()},
 hit(){o.roll=0;bump=1;gloom=Math.min(5,gloom+1);puffs=Array.from({length:5},(_,i)=>({x:W*(.3+.13*i)+W*.3*x,y:H*(.2+.14*(i%3)),r:9+i%3*4,a:.6}));if(on)kick()},
 roll(n){o.roll=n;gloom=Math.max(0,gloom-.5);if(n>=3)wind=1;if(on)kick()},close(){on=0;if(raf)cancelAnimationFrame(raf);raf=0}}})();
