"""Turns the flat passes from shoot.py into drawings, and packs every picture for the page.
   python ink.py WORK_FOLDER OUT PLANE [LOOK ...]   looks: plate, poster, plan, photo"""
import sys,os,json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as N
S,O,ID=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/',sys.argv[3];LOOKS=sys.argv[4:] or['plate','poster','plan','photo']
SETS={'c172':(['_','e','p','c','ep','ec','pc','epc'],['t','h']),'spitfire':(['_','e','p','ep'],['c','t','h']),'b737':(['_','e','p','c','ep','ec','pc','epc'],['h'])}[ID]
rgb=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255
lum=lambda a:a@np.array([.3,.59,.11],np.float32)
srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
def load(look,s):
    import OpenEXR
    g={}
    for q in OpenEXR.File(f'{S}out/{ID}_{look}_{s}.exr').parts:
        v=[c.pixels.astype(np.float32) for _,c in sorted(q.channels.items())];g[q.name().split('.')[-1].lower().replace(' ','')]=v[0] if len(v)==1 else np.stack(v,-1)
    # every picture on the page is 1400 by 790, so pad the side view and trim the other
    for k,a in g.items():
        h=round(a.shape[1]*790/1400/2)*2;d=h-a.shape[0];g[k]=np.pad(a,[(d//2,d-d//2)]+[(0,0)]*(a.ndim-1)) if d>0 else a[-d//2:-d//2+h]
    return g
def pick(g,*names):
    for n in names:
        for k in g:
            if k==n.lower().replace(' ',''):return g[k]
    raise KeyError(f'{names} not in {list(g)}')
def parts(look,s):
    g=load(look,s);c=pick(g,'Combined');idx=np.round(pick(g,'Object Index','IndexOB')).astype(int);idx=idx[...,0] if idx.ndim==3 else idx;z=pick(g,'Depth');z=z[...,0] if z.ndim==3 else z
    n=pick(g,'Normal')[...,:3];alb=pick(g,'Diffuse Color','DiffCol')[...,:3];dd=pick(g,'Diffuse Direct','DiffDir')[...,:3];di=pick(g,'Diffuse Indirect','DiffInd')[...,:3];gd=pick(g,'Glossy Direct','GlossDir')[...,:3];gi=pick(g,'Glossy Indirect','GlossInd')[...,:3];gc=pick(g,'Glossy Color','GlossCol')[...,:3]
    return dict(a=c[...,3],idx=idx,z=np.where(idx>0,z,1e4),n=n,alb=alb,dd=lum(dd),di=lum(di),gl=lum((gd+gi)*gc),metal=(lum(alb)<np.where((ID=='b737')&(idx>200),.004,.02))&(lum(gc)>.2)&(idx>0),gc=gc)
def edges(p,scale):
    """where one thing stops and another starts: 1 for the outline, less for folds and joins"""
    def d(a):return np.maximum(np.abs(a-np.roll(a,1,0)),np.abs(a-np.roll(a,1,1)))
    on=(p['idx']>0).astype(np.float32);out=d(on);dz=d(p['z'])*on*np.roll(on,1,0)*np.roll(on,1,1);jump=np.clip(dz/scale-.6,0,1);dot=np.maximum(1-(p['n']*np.roll(p['n'],1,0)).sum(-1),1-(p['n']*np.roll(p['n'],1,1)).sum(-1))*on;fold=np.clip((dot-.12)/.35,0,1);join=(d(p['idx'].astype(np.float32))>0)*on*.0
    return out,jump,fold
def thick(e,r):return N.gaussian_filter(N.grey_dilation(e,size=(r,r)),.6)
def over(b,c,a):a=np.clip(a,0,1)[...,None];return b*(1-a)+c*a
def lines(t):
    """panel lines, pulled out of the paint"""
    l=lum(t);return np.clip((N.gaussian_filter(l,3)-l)*9-.12,0,1)
def small(a,k=2):h,w=a.shape[0]//k*k,a.shape[1]//k*k;return Image.fromarray((np.clip(a[:h,:w],0,1)*255).astype('uint8')).resize((w//k,h//k),Image.LANCZOS)

def plate(p):
    """a side view from an aircraft recognition book: real paint, soft shade, inked edges on cream paper"""
    h,w=p['idx'].shape;rng=np.random.default_rng(3);paper=rgb('#f3ead6')[None,None]*(1+N.gaussian_filter(rng.standard_normal((h//2+1,w//2+1)),1.2).repeat(2,0).repeat(2,1)[:h,:w,None]*.035)
    al=srgb(np.clip(p['alb'],0,1));sheen=np.clip(p['gl']*2.1,0,1);al=np.where(p['metal'][...,None],srgb(np.clip(p['gc'],0,1))*.78,al);sh=np.clip(.55+.42*np.clip(p['dd'],0,1.5)+.38*np.clip(p['di'],0,1),0,1.14);sh=N.gaussian_filter(sh,1.2)
    col=al*sh[...,None]**.9;shade=np.clip(1-sh,0,1)[...,None];col=col*(1-shade*.25)+rgb('#3a3550')*shade*.25;col=over(col,np.ones(3),np.clip(srgb(sheen)-.32,0,1)*.62)
    foot=np.where(p['idx']>0)[0].max();on=(p['idx']>0).astype(np.float32);gs=np.zeros((h,w),np.float32);prof=N.gaussian_filter1d((on.sum(0)>0).astype(np.float32),40);yy=np.arange(h)[:,None];gs=prof[None]*np.exp(-((yy-foot-4)/9.)**2)*.5
    b=over(paper*np.ones((h,w,1),np.float32),rgb('#7b6a55'),gs);b=over(b,col,p['a']);o,j,f=edges(p,SC['side']);ink=rgb('#241a1e');b=over(b,ink,lines(al)*p['a']*.55);b=over(b,ink,thick(f,2)*.42);b=over(b,ink,thick(j,2)*.8);return over(b,ink,thick(o,3)*.95)
def sky(h,w,hor):
    y=np.arange(h)[:,None]/h;x=np.arange(w)[None]/w;b=np.zeros((h,w,3),np.float32);bands=[('#5b2147',0),('#8c2f4b',.16),('#c2452d',.30),('#e0702f',.44),('#f2993c',.56),('#ffc25a',.68)]
    for c,t in bands:b[(y[:,0]>=t*hor/.72)]=rgb(c)
    r=np.hypot((x-.70)*w,(y-hor*.70)*h)/h;b[r<.235]=rgb('#ffe3a0');b[r<.205]=rgb('#fff3cf')
    def ridge(base,amp,seed,c):
        X=x[0]*9+seed;l=hor-base-amp*(.5+.3*np.sin(X*1.3)+.2*np.sin(X*3.1+1)*np.sin(X*.7));flat=np.minimum(l,1);b[(y>=flat[None])]=rgb(c)
    ridge(.03,.09,1.1,'#a8393a');ridge(.0,.055,4.2,'#7a2547');b[y[:,0]>=hor]=rgb('#c04a2a');b[y[:,0]>=hor+.10]=rgb('#a93d26');b[y[:,0]>=hor+.24]=rgb('#8f3022');return b
def poster(p):
    """an old travel poster: flat paint, three tones and one big sun"""
    h,w=p['idx'].shape;hor={'c172':.40,'spitfire':.36,'b737':.42}[ID];b=sky(h,w,hor);on=p['idx']>0;sha=np.clip(p['a'],0,1)*(~on);b=over(b,rgb('#5b1f2c'),(N.gaussian_filter((sha>.33).astype(np.float32),1.0))*(np.arange(h)[:,None]>hor*h)*.85)
    al=srgb(np.clip(N.median_filter(p['alb'],size=(5,5,1)),0,1));
    if ID=='b737':wv=N.binary_closing((p['idx']>200)&(np.ptp(p['alb'],axis=-1)<.03)&(lum(p['alb'])<.2)&~p['metal'],iterations=2)&(p['idx']>200);al=np.where(wv[...,None],rgb('#4a4d57'),al);p['gl']=np.where(wv,0,p['gl']) # carbon weave is too fine to print
    al=np.where(p['metal'][...,None],np.array([.80,.79,.82],np.float32),al);g=lum(al)[...,None];al=np.clip(g+(al-g)*1.22,0,1);l=N.gaussian_filter(np.where(on,np.clip(p['dd'],0,3),0),1.4)/np.maximum(N.gaussian_filter(on.astype(np.float32),1.4),1e-3)
    lit=np.clip((l-.62)*14,0,1)[...,None];mid=np.clip((l-.10)*14,0,1)[...,None];dark=al*np.array([.40,.30,.50])+rgb('#3a1440')*.16;half=al*np.array([.80,.62,.66])+rgb('#8c2f4b')*.06;full=np.clip(al*np.array([1.06,.985,.86])+.015,0,1);c=dark*(1-mid)+half*mid;c=c*(1-lit)+full*lit
    c=over(c,rgb('#fff6dc'),np.clip((p['gl']-.55)*5,0,1));o,j,f=edges(p,SC['hero']);b=over(b,c,on.astype(np.float32));b=over(b,rgb('#3a1440'),thick(j,2)*.55);return b
def plan(p):
    """a workshop blueprint, with whatever's been added picked out in amber"""
    h,w=p['idx'].shape;b=np.ones((h,w,3),np.float32)*rgb('#123f78');yy,xx=np.mgrid[0:h,0:w]
    for g,k in((40,.055),(200,.13)):b=over(b,np.ones(3),((yy%g<2)|(xx%g<2)).astype(np.float32)*k)
    on=(p['idx']>0).astype(np.float32);new=(p['idx']>200).astype(np.float32);al=srgb(np.clip(p['alb'],0,1));f0=np.clip(1-np.abs(p['n'][...,1]),0,1);b=over(b,rgb('#0c3062'),on*.75);b=over(b,rgb('#8fc4ff'),on*(1-new)*np.clip(p['dd']*.13,0,.2));b=over(b,rgb('#e8912a')*(.72+.5*np.clip(p['dd'],0,1))[...,None],new*.86)
    o,j,f=edges(p,SC['hero']);ink=np.where(N.grey_dilation(new,size=(3,3))[...,None]>0,rgb('#ffe2a6'),rgb('#e9f4ff'));pat=np.clip(lines(N.gaussian_filter(al,(.9,.9,0)))*1.5-.1,0,1)*on;b=over(b,ink,pat*.55);l=N.gaussian_filter(lum(al),1.3);e=np.abs(l-np.roll(l,1,1))+np.abs(l-np.roll(l,1,0));b=over(b,ink,np.clip(e*9-.45,0,1)*on*.55);b=over(b,ink,thick(f,2)*.55);b=over(b,ink,thick(j,2)*.85);return over(b,ink,thick(o,4))
SC={'side':{'c172':.10,'spitfire':.10,'b737':.35}[ID],'hero':{'c172':.10,'spitfire':.10,'b737':.38}[ID]}
FN={'plate':(plate,'side'),'poster':(poster,'hero'),'plan':(plan,'hero')};os.makedirs(O,exist_ok=True);meta=json.load(open(O+ID+'.json')) if os.path.exists(O+ID+'.json') else {}
def save(im,n,q=82):im.save(f'{O}{ID}-{n}.webp',quality=q,method=6)
def patch(a,b,name):
    """only what a part changes, as a see-through patch to lay over any other picture"""
    A,B=np.asarray(a.convert('RGB')).astype(np.float32),np.asarray(b.convert('RGB')).astype(np.float32);d=np.abs(N.gaussian_filter(B-A,(1,1,0))).max(-1);m=N.gaussian_filter(N.binary_dilation(N.binary_opening(d>9,iterations=1),iterations=2).astype(np.float32),1.0);ys,xs=np.where(m>.02)
    if len(ys)==0:print('nothing changes in',name);return
    x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;Image.fromarray(np.dstack([B,m*255]).astype('uint8')[y0:y1,x0:x1],'RGBA').save(f'{O}{ID}-{name}.webp',quality=82,method=6);H,W=m.shape;meta[name]=[round(v,5) for v in(x0/W,y0/H,(x1-x0)/W,(y1-y0)/H)]
for look in LOOKS:
    if look=='photo':
        crop={'c172':(0,60,1400,850),'spitfire':(0,20,1400,810),'b737':(0,40,1400,830)}[ID];get=lambda s:Image.open(f'{S}out/{ID}_photo_{s}.png').convert('RGB').crop(crop)
    else:
        fn,cam=FN[look];get=lambda s,fn=fn,cam=cam:small(fn(parts(cam,s)))
    if look=='plan': # where each part is, for the labels
        meta['at']={}
        for s in SETS[0][1:]+SETS[1]+(['x'] if ID=='b737' else []):
            if len(s)>1:continue
            q=parts('hero',s);m=q['a']>.5 if s=='x' else q['idx']>200;lb,n=N.label(N.binary_dilation(m,iterations=3))
            if n:big=1+int(np.argmax(N.sum(m,lb,range(1,n+1))));ys,xs=np.where((lb==big)&m);j=np.argmin((ys-ys.mean())**2+(xs-xs.mean())**2);meta['at']['t' if s=='x' else s]=[round(float(xs[j]/m.shape[1]),4),round(float(ys[j]/m.shape[0]),4)]
    base=None
    for s in SETS[0]:
        im=get(s);base=base or im;save(im,f'{look}-{s}',80)
    for s in SETS[1]:patch(base,get(s),f'{look}-{s}')
    if ID=='b737': # the tanks inside show through
        if look=='photo':x=Image.open(f'{S}out/b737_photo_x.png').convert('RGBA').crop(crop);a=np.asarray(x).astype(np.float32);al=a[...,3]/255*.8;a[...,:3]=np.clip(rgb('#ff9a1f')*255*(.62+.5*lum(a[...,:3])[...,None]/255),0,255)
        else:q=parts(cam,'x');x=small(q['a']);al=np.asarray(x).astype(np.float32)/255*.62;a=np.zeros((*al.shape,4),np.float32);a[...,:3]=rgb('#ffb648' if look!='plan' else '#ffcf7a')*255
        e=np.clip(N.gaussian_gradient_magnitude(al,1.1)*3.2,0,1);A=np.clip(al+e*.5,0,1);a[...,:3]=a[...,:3]*(1-e[...,None])+255*np.array([1,.93,.75])*e[...,None];ys,xs=np.where(A>.02);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;Image.fromarray(np.dstack([a[...,:3],A*255]).astype('uint8')[y0:y1,x0:x1],'RGBA').save(f'{O}{ID}-{look}-t.webp',quality=82);H,W=A.shape;meta[look+'-t']=[round(v,5) for v in(x0/W,y0/H,(x1-x0)/W,(y1-y0)/H)]
    meta[look]=list(base.size);cur=json.load(open(O+ID+".json")) if os.path.exists(O+ID+".json") else {};cur.update(meta);json.dump(cur,open(O+ID+".json","w"));print(ID,look,base.size)
