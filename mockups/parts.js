/* The parts that bolt on, for the three test planes. Centimetres, from the same middle point the FlightGear models use: X towards the tail, Y down, Z out to the right.
   node parts.js > parts.json, then build.py puts them on */
const KIT=require('./kit.js'),ref={s:100,x:0,g:0},skin={side:[0,0,1,1],plan:[0,0,1,1]},P={};
const plane=(id,f)=>{const m=KIT.make(ref,skin);f(m);P[id]=m.done().map(g=>({part:g.part,not:g.not,mat:g.mat,pos:[...g.pos].map(v=>+v.toFixed(4)),nrm:[...g.nrm].map(v=>+v.toFixed(3)),idx:[...g.idx]}))};
const both=f=>[-1,1].forEach(f);

plane('c172',m=>{
  /* a three-blade propeller with swept tips and a polished spinner */
  m.fit('p',()=>{m.prop(-192,5,0,95,3,{turn:.35,bend:.3,wide:1.15,pitch:.9,mat:'blade',tips:'tip'});m.lathe([[-226,0],[-222,3.2],[-213,7.2],[-201,10.8],[-190,12.6],[-183,13]],[0,5,0],'chrome');m.lathe([[-183,13],[-182.500,13.200],[-160,13]],[0,5,0],'dark',{sm:0})});
  /* a bigger cowl, with a ring round each intake and two exhausts */
  m.fit('e',()=>{m.body([[-181,-9,34,37,3.4,3.4],[-178.500,-15,47,45,3.4,3.4],[-172,-19.500,58,50.500,3.6,3.2],[-158,-22,70,54.500,3.8,3.2],[-135,-24,82,56.500,4,3.2],[-105,-24,86,57,4.2,3.2],[-74,-22,84,55.500,4.4,3.2]],'paint',{seg:40,step:4});m.body([[-150,31,36,56.800,8,8],[-76,28,33,58,8,8]],'white',{step:20});
    both(s=>{m.lathe([[3,11],[-1.500,13],[-4.500,12],[-3,9.600],[2,9]],[-180.500,2,s*22],'chrome',{squash:(a,b)=>[a*.78,b*1.15]});m.lathe([[0,0],[0,10]],[-181.500,2,s*22],'dark',{sm:0,squash:(a,b)=>[a*.78,b*1.15]});m.pipe([[-138,74,s*24],[-132,90,s*25],[-118,97,s*26],[-104,99,s*27]],4.2,'chrome','dark')});
    m.body([[-182.500,21,33,15,4,4],[-178,20,36,16,4,4],[-164,28,56,15,4,4]],'chrome');m.body([[-183.500,23,31,13,4,4],[-181,23,31,13,4,4]],'dark');
    both(s=>{for(let i=0;i<5;i++)m.body([[-112+i*7,26+i*.5,46+i*.5,1.2,4,4],[-108+i*7,25+i*.5,47+i*.5,3.2,4,4],[-107+i*7,25+i*.5,47+i*.5,.8,4,4]],'dark',{z:s*57.5,step:2})})});
  /* a scoop for the turbo's cooler, and its fat exhaust */
  m.fit('c',()=>{m.body([[-140,-41,-24,11,4,4],[-136,-42.5,-20,12.5,4,4],[-118,-41,-16,13,3.4,4],[-96,-33,-14,10,3,3],[-78,-22,-14,2,2,2]],'metal',{z:-25});m.body([[-141,-39,-26,9.4,4,4],[-138,-39,-26,9.4,4,4]],'dark',{z:-25});
    m.pipe([[-118,58,-44],[-116,66,-55],[-102,72,-63],[-82,75,-65],[-66,76,-65]],5.6,'burnt','dark');m.body([[-128,44,60,0],[-124,40,64,7],[-112,40,64,7],[-108,44,60,0]],'burnt',{z:-54,step:2})});
  /* tip tanks */
  m.fit('t',()=>both(s=>{m.body([[-52,-46,-46,0],[-30,-58,-35,11.5],[10,-63,-31,16],[70,-61,-32,15],[125,-54,-38,8],[164,-47,-46,.5]],'white',{z:s*573,step:5});m.body([[-52.5,-46,-46,0],[-37,-57,-36.3,10.2],[-36,-57.4,-36,10.6]],'paint',{z:s*573,step:3});m.body([[8,-63.6,-30.4,16.6],[12,-63.6,-30.4,16.6]],'paint',{z:s*573,step:2});m.fin([[-46,124,166,3],[-74,146,172,2]],{mat:'paint',z:s*573,tip:2})}));
  /* a pod under the belly */
  m.fit('h',()=>{m.body([[-62,86,86,0],[-34,78,107,31,3,2.6],[10,74,117,41,3.4,3],[90,72,118,41,3.4,3],[150,70,109,33,3,2.6],[205,66,88,12,2.4,2.2],[228,68,72,1]],'white',{seg:34});m.body([[-4,95,97.500,42.600,8,8],[128,93,95.500,39.500,8,8]],'paint',{step:20});
    both(s=>{for(const x of[18,66])m.body([[x,99,102,1.6,4,4],[x+12,99,102,1.6,4,4]],'chrome',{z:s*39.8,step:20})})});
});

plane('spitfire',m=>{
  /* the bumps a Griffon engine needs over its cylinders */
  m.fit('e',()=>both(s=>{m.body([[104,-41,-41,0],[126,-55,-24,10.5],[165,-64,-22,15.5],[220,-65,-24,16.5],[275,-61,-28,13.5],[338,-50,-40,.8]],'camo',{z:s*24,seg:34,step:5})}));
  /* hoops for the kegs */
  m.fit('h',()=>both(s=>{for(const[x,r]of[[-12,33.600],[12,33.600],[-33,29.500],[33,29.500]])m.lathe([[x-2.200,r-1.500],[x-2.200,r],[x+2.200,r],[x+2.200,r-1.500]],[321,95.700,s*200],'metal',{sm:0,seg:30})}));
  /* deeper radiators, one each side. The left one cools the oil and the air from the supercharger */
  m.fit('c',()=>both(s=>{m.body([[322,58,97,35,6,5],[326,55,101,37.5,6,5],[360,54,103,38,6,5],[410,56,100,37,6,5],[462,60,84,34,6,5]],'sky',{z:s*84,seg:34});m.body([[320.500,60,94,33,6,5],[324,60,94,33,6,5]],'dark',{z:s*84});m.body([[319.500,59,98.500,36.600,6,5],[321.500,57,99.500,37.300,6,5]],'chrome',{z:s*84,ends:0});for(let i=-2;i<3;i++)m.body([[319.800,61,93,.5,6,6],[322,61,93,.5,6,6]],'metal',{z:s*84+i*11,step:3})}));
});

plane('b737',m=>{const tau=2*Math.PI;
  /* a fan 13% wider, like the 737 MAX's, with a saw-tooth edge at the back to keep the noise down */
  m.fit('e',()=>both(s=>{const X=0,Y=113,Z=s*515,N=72,ring=(x,r,zig=0)=>Array.from({length:N+1},(_,j)=>{const h=j/N*tau,c=-Math.cos(h),k=c>0?1-.1*c**3:1;return[x+(zig?Math.abs((j%8)/4-1)*zig-zig/2:0),Y+c*r*k,Z+Math.sin(h)*r*(1+.025*Math.max(0,c))]});
    m.sheet([[-655,96],[-664,103],[-668,109],[-664,115],[-655,119],[-640,122.500]].map(([x,r])=>ring(x,r)),'chrome');
    m.sheet([[-640,122.500],[-610,126.500],[-560,129],[-480,128],[-400,123],[-330,115],[-272,106]].map(([x,r])=>ring(x,r)),'white');m.sheet([[-272,106],[-252,103],[-232,99,34]].map(q=>ring(...q)),'accent');m.sheet([[-232,98,34],[-262,94],[-420,96]].map(q=>ring(...q)),'dark');
    m.sheet([[-655,96],[-640,94],[-590,93],[-540,94]].map(([x,r])=>ring(x,r)),'metal');m.sheet([[-540,94],[-539,0]].map(([x,r])=>ring(x,r)),'dark');
    m.lathe([[-604,0],[-600,7],[-585,17],[-565,24],[-548,27]],[0,Y,Z],'spinner');for(let i=0;i<18;i++){const a=i/18*tau,st=[];for(let k=0;k<=8;k++){const r=24+k/8*68,w=11+k*1.5,b=.35+k*.1,o=[0,-Math.cos(a),Math.sin(a)],t=[0,Math.sin(a),Math.cos(a)],c=[Math.cos(b),Math.sin(b)*t[1],Math.sin(b)*t[2]],u=[-Math.sin(b),Math.cos(b)*t[1],Math.cos(b)*t[2]],bow=Math.sin(k/8*3.1)*-5;st.push({o:[-562+bow-c[0]*w*.5,Y+o[1]*r-c[1]*w*.5,Z+o[2]*r-c[2]*w*.5],c:c.map(v=>v*w*1.5),u:u.map(v=>v*.9)})}m.blade(st,'fan',null,6)}
    m.lathe([[-300,78],[-240,74],[-180,60],[-120,44]],[0,Y+2,Z],'burnt');m.lathe([[-120,43],[-150,30],[-110,20],[-60,1]],[0,Y+2,Z],'burnt')}));
  /* long tanks in the holds. They're inside, so they show through the skin */
  m.fit('t',()=>{for(const[a,b]of[[-960,-640],[400,680]])for(const s of[-1,1]){m.body([[a,60,60,0],[a+26,18,98,38],[b-26,18,98,38],[b,60,60,0]],'xray',{z:s*48,step:20});for(let x=a+60;x<b-30;x+=70)m.body([[x,16,100,40],[x+7,16,100,40]],'xrayband',{z:s*48,step:20})}});
  /* a freighter door on the left, hinged along the top */
  m.fit('h',()=>{const R=190,cy=-68,arc=(x0,x1,a0,a1,r,mat,n=14)=>m.sheet([x0,x1].map(x=>Array.from({length:n+1},(_,j)=>{const a=(a0+(a1-a0)*j/n)*Math.PI/180;return[x,cy-Math.sin(a)*r,-Math.cos(a)*r]})),mat,null,[0,.3,-1]);
    const A=-1330,B=-975;arc(A,B,-13,57,R-1,'hold');arc(A-7,A+5,-15,59,R+1.500,'chrome');arc(B-5,B+7,-15,59,R+1.500,'chrome');arc(A,B,-16,-13,R+1.500,'chrome',2);arc(A,B,57,60,R+1.500,'chrome',2);
    /* what's inside: containers on the floor */
    for(let i=0;i<2;i++){const x=A+22+i*166;m.body([[x,-196,-32,33,14,14],[x+148,-196,-32,33,14,14]],'crate',{z:-149,step:60});for(let k=0;k<4;k++)m.body([[x+4+k*45,-194,-34,1.5,8,8],[x+9+k*45,-194,-34,1.5,8,8]],'metal',{z:-182.500,step:30})}
    /* the door itself, swung up out of the way */
    const h=58*Math.PI/180,hy=cy-Math.sin(h)*(R+1),hz=-Math.cos(h)*(R+1),sw=-82*Math.PI/180,rows=(r,mat,f)=>m.sheet([A+3,B-3].map(x=>Array.from({length:15},(_,j)=>{const a=(57-68*j/14)*Math.PI/180,y=cy-Math.sin(a)*r-hy,z=-Math.cos(a)*r-hz;return[x,hy+y*Math.cos(sw)-z*Math.sin(sw),hz+y*Math.sin(sw)+z*Math.cos(sw)]})),mat,null,f);rows(R+1,'white',[0,1,-.3]);rows(R-9,'inner',[0,-1,.2]);
    for(const x of[A+3,B-3])m.sheet([R+1,R-9].map(r=>Array.from({length:15},(_,j)=>{const a=(57-68*j/14)*Math.PI/180,y=cy-Math.sin(a)*r-hy,z=-Math.cos(a)*r-hz;return[x,hy+y*Math.cos(sw)-z*Math.sin(sw),hz+y*Math.sin(sw)+z*Math.cos(sw)]})),'accent',null,[x===A+3?1:-1,0,0]);
    for(const x of[A+40,B-40])m.strut([x,-70,-196],[x,-215,-300],7,7,'chrome')});
  /* a rounded tip, until the winglets go on */
  m.until('p',()=>both(s=>{m.wing([[1688,336,500,-101,18],[1712,352,504,-104,14]],{mat:'grey',tip:18,sides:[s],n:4})}));
});
process.stdout.write(JSON.stringify(P));
