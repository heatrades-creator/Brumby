"""Draws the small side views. python pics.py ID ... reads work/ID.blend and writes work/pics/ID.npz, ready for pack.py.
   Everything is drawn from the left and then flipped, so she flies to the right. N is the plane with her paint left plain, m says where each paint goes (0 none, half the first, 1 the second), and r is what a part covers."""
import bpy,sys,os,math,json,time,bmesh,numpy as np
from mathutils import Vector
from PIL import Image
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__))+'/';WORK=HERE+'work/';os.makedirs(HERE+'tmp',exist_ok=True);os.makedirs(WORK+'pics',exist_ok=True);W=640;SS=2
ink=np.array([.12,.09,.12],np.float32)
srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
def exr(f):
    import OpenEXR
    g={}
    for q in OpenEXR.File(f).parts:
        v=[c.pixels.astype(np.float32) for _,c in sorted(q.channels.items())]
        for k,c in q.channels.items():
            a=c.pixels.astype(np.float32);nm=q.name().split('.')[-1].lower().replace(' ','')
            if a.ndim==3:
                for i in range(a.shape[2]):g[nm+'.'+('xyz' if nm=='normal' else 'rgba')[i]]=a[...,i]
            else:g[nm+'.'+k.split('.')[-1].lower()]=a
    return g
def pick(g,n):
    for k in g:
        if k.startswith(n):return g[k]
    raise KeyError(n+' '+str(list(g)))
def one(ID):
    t0=time.time();bpy.ops.wm.open_mainfile(filepath=f'{WORK}{ID}.blend');s=bpy.context.scene;OB=[o for o in s.objects if o.type=='MESH'];s.render.engine='CYCLES';cy=s.cycles;cy.use_denoising=True;cy.max_bounces=3;cy.transparent_max_bounces=8;s.render.threads_mode='FIXED';s.render.threads=1
    base=[o for o in OB if o['part']==''];part=lambda k:[o for o in OB if o['part']==k];mats=lambda o:[m.name for m in o.data.materials if m]
    v=lambda l:np.array([tuple(q.co) for o in l for q in o.data.vertices])
    b=v([o for o in base if o['role']!='prop']);lo,hi=b.min(0),b.max(0);L=float(hi[0]-lo[0])
    # the blades are drawn by the app so they can spin. The spinner stays
    props=[]
    def hubs(l,near=None):
        out=[]
        if not l:return out
        a=v(l)
        for side in(-1,0,1):
            q=a[(a[:,1]*side>.6) if side else abs(a[:,1])<=.6] if near is None else a
            if len(q)<12:continue
            ys=np.unique(np.round(q[:,1],2));groups=[];st=0
            cl=np.sort(q[:,1]);cut=np.where(np.diff(cl)>(.9 if ID=='guppy' else .25))[0];b0=[cl[0]]+[cl[i+1] for i in cut];b1=[cl[i] for i in cut]+[cl[-1]]
            for y0,y1 in zip(b0,b1):
                p=q[(q[:,1]>=y0-1e-4)&(q[:,1]<=y1+1e-4)]
                if np.ptp(p[:,2])<.5:continue
                # the middle is where the blades meet: fit it from the bounding circle
                c=np.array([(p[:,1].min()+p[:,1].max())/2,(p[:,2].min()+p[:,2].max())/2])
                for _ in range(60):
                    d=p[:,1:3]-c;r=np.hypot(d[:,0],d[:,1]);k=r.argmax();c=c+d[k]/r[k]*(r[k]-np.sort(r)[-max(4,len(r)//30)])*.35+0*c
                    break
                out.append([float(np.median(p[:,0])),float(c[0]),float(c[1]),p])
        return out
    pr=[o for o in base if o['role']=='prop'];new=[o for o in part('p') if ID not in PLAIN and any(k in('blade','tip') for k in mats(o))]
    if pr:
        known=json.loads(s.get('hubs') or '[]');a=v(pr)
        for x,y,z,R1,n1 in known or [(x,y,z,0,5) for x,y,z,_ in hubs(pr)]:
            if any(abs(q['x']-x)<.3 and abs(q['z']-z)<.3 for q in props):continue
            c=a[abs(a[:,0]-x)<max(1,R1*.6)];d=np.hypot(c[:,1]-y,c[:,2]-z);R=float(d[d<R1*1.3].max() if R1 else d.max() if len(hubs(pr))<2 else max(np.hypot(p[:,1]-y,p[:,2]-z).max() for *_,p in hubs(pr)[:1]));props.append(dict(x=x,z=z,R=R,y=y,n=n1,R1=R1 or R))
    n0=n1=0
    def count(l,q):
        a=v(l);a=a[(abs(a[:,0]-q['x'])<q['R']*.6)&(np.hypot(a[:,1]-q['y'],a[:,2]-q['z'])<q['R']*1.35)];d=np.hypot(a[:,1]-q['y'],a[:,2]-q['z']);R=d.max();a=a[d>R*.8];t=np.sort(np.arctan2(a[:,1]-q['y'],a[:,2]-q['z']));g=np.diff(np.append(t,t[0]+2*math.pi));return int((g>.35).sum()),float(R)
    if props:
        if os.environ.get('DBG'):print('PROPS',props,[(o.name,mats(o),v([o]).min(0),v([o]).max(0)) for o in new][:9])
        n0,_=count(pr,props[0]);n1,r1=props[0]['n'],props[0]['R1']
        for o in pr: # cut the blades off at the spinner
            b=bmesh.new();b.from_mesh(o.data);bad=[]
            for f in b.faces:
                c=f.calc_center_median();q=min(props,key=lambda q:abs(q['x']-c.x)+abs(abs(q['y'])-abs(c.y))+abs(q['z']-c.z)*.2);yy=abs(q['y'])*(1 if c.y>0 else -1) if abs(q['y'])>.3 else q['y'];
                if max(math.hypot(w.co.y-yy,w.co.z-q['z']) for w in f.verts)>q['R']*(.25 if ID=='mustang' else .2):bad.append(f)
            bmesh.ops.delete(b,geom=bad,context='FACES');b.to_mesh(o.data);b.free()
    for o in new:o.name='gone';OB.remove(o);bpy.data.objects.remove(o)
    states={'_':''}
    x='xray' in [m for o in part('t') for m in mats(o)]
    for k in 'eptch':
        if part(k) and not(k=='t' and x):states[k]=k
    allv=v([o for o in OB]);a0,a1=allv.min(0),allv.max(0);px=W*SS/L
    # a frame with room for everything, on whole pixels, with her wheels on the bottom row
    ml,mr=[int(math.ceil(max(0,d)*px/SS)+4)*SS for d in(lo[0]-a0[0],a1[0]-hi[0])];mt=int(math.ceil(a1[2]*px/SS)+4)*SS;mb=4*SS;FW,FH=W*SS+ml+mr,mt+mb
    s.render.resolution_x,s.render.resolution_y=FW,FH;cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.clip_end=1e4;cam.ortho_scale=max(FW,FH)/px;C=bpy.data.objects.new('c',cam);s.collection.objects.link(C);s.camera=C;C.location=(lo[0]+(FW/2-ml)/px,-300,(FH/2-mb)/px);C.rotation_euler=(math.pi/2,0,0)
    l=bpy.data.lights.new('sun','SUN');l.energy=2.35;l.angle=.05;S=bpy.data.objects.new('sun',l);S.rotation_euler=(math.radians(42),0,math.radians(-24));s.collection.objects.link(S);w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;g=w.node_tree.nodes['Background'];g.inputs[0].default_value=(.80,.88,1,1);g.inputs[1].default_value=.62
    s.render.film_transparent=True;s.view_settings.view_transform='Raw';im=s.render.image_settings
    try:im.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    im.file_format='OPEN_EXR_MULTILAYER';im.color_depth='16';vl=s.view_layers[0]
    for k in('use_pass_normal','use_pass_z','use_pass_object_index'):setattr(vl,k,True)
    for i,o in enumerate(OB):o.pass_index=i+1
    def img(m):return next((n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'),None)
    skins=[m for m in bpy.data.materials if m.use_nodes and m.name.startswith('skin') and img(m)];pic={m.name:(bpy.data.images.load(f'{WORK}{ID}_{m.name[4:].split(".")[0]}_N.png'),bpy.data.images.load(f'{WORK}{ID}_{m.name[4:].split(".")[0]}_M.png')) for m in skins}
    for a,b in pic.values():b.colorspace_settings.name='Non-Color'
    was={}
    def neutral():
        for m in bpy.data.materials:
            if not m.use_nodes:continue
            nt=m.node_tree;out=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None);p=nt.nodes.get('Principled BSDF')
            if not out or not p:continue
            for lk in list(out.inputs[0].links):nt.links.remove(lk)
            nt.links.new(p.outputs[0],out.inputs[0])
            if m in skins:img(m).image=pic[m.name][0]
            if m.name in('a','b'):p.inputs['Base Color'].default_value=(1,1,1,1)
            if m.name in('skin','a','b','white') or m in skins:p.inputs['Metallic'].default_value=0;p.inputs['Roughness'].default_value=.42;p.inputs['Coat Weight'].default_value=.25
    def masks():
        for m in bpy.data.materials:
            if not m.use_nodes:continue
            nt=m.node_tree;out=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
            if not out or not nt.nodes.get('Principled BSDF'):continue
            e=nt.nodes.get('mask') or nt.nodes.new('ShaderNodeEmission');e.name='mask'
            for lk in list(out.inputs[0].links):nt.links.remove(lk)
            nt.links.new(e.outputs[0],out.inputs[0])
            if m in skins:n=img(m);n.image=pic[m.name][1];nt.links.new(n.outputs[0],e.inputs[0])
            else:e.inputs[0].default_value=(1,0,0,1) if m.name=='a' else(0,1,0,1) if m.name=='b' else(0,0,0,1)
    def show(fit,only=None):
        for o in OB:o.hide_render=(o['part']!='' and o['part'] not in fit) or(o['until']!='' and o['until'] in fit) or('xray' in mats(o) or 'xrayband' in mats(o)) if only is None else not only(o)
    def shot(n,spp):cy.samples=spp;f=f'{HERE}tmp/{ID}_{n}.exr';s.render.filepath=f;bpy.ops.render.render(write_still=True);g=exr(f);os.remove(f);return g
    def down(a):h,w=a.shape[0]//SS,a.shape[1]//SS;return a[:h*SS,:w*SS].reshape(h,SS,w,SS,*a.shape[2:]).mean((1,3))
    def picture(g):
        rgb=np.stack([pick(g,'combined.'+c) for c in 'rgb'],-1);al=np.clip(pick(g,'combined.a'),0,1);ix=np.round(pick(g,'objectindex')) if any(k.startswith('objectindex') for k in g) else np.round(pick(g,'indexob'));z=pick(g,'depth');n=np.stack([pick(g,'normal.'+c) for c in 'xyz'],-1);c=srgb(np.clip(rgb/np.maximum(al,1e-3)[...,None],0,1.4));c=np.clip(c,0,1)
        on=(al>.5).astype(np.float32);d=lambda a:np.maximum(abs(a-np.roll(a,1,0)),abs(a-np.roll(a,1,1)));zz=np.where(on>0,z,0);edge=nd.grey_dilation(d(on),size=(3,3));jump=np.clip(d(zz)*on*np.roll(on,1,0)*np.roll(on,1,1)/(L*.011)-.6,0,1);dot=np.maximum(1-(n*np.roll(n,1,0)).sum(-1),1-(n*np.roll(n,1,1)).sum(-1))*on;fold=np.clip((dot-.15)/.4,0,1)
        k=np.maximum(np.maximum(nd.gaussian_filter(edge,.6)*.9,nd.gaussian_filter(nd.grey_dilation(jump,size=(2,2)),.5)*.72),fold*.30)[...,None];k=np.clip(k,0,1);c=c*(1-k)+ink*k;return np.dstack([c,al]),n,k[...,0]
    neutral();shots={}
    for k,f in list(states.items())+[('all',''.join(q for q in 'eptch'))]:show(f);shots[k]=picture(shot('n',10))
    if x:show('',lambda o:o['part']=='t');xr=picture(shot('n',8))[0]
    masks();ms={}
    cy.use_denoising=False
    for k,f in list(states.items())+[('all','eptch')]:
        show(f);g=shot('m',6);r,gr=[np.clip(pick(g,'combined.'+c)/np.maximum(pick(g,'combined.a'),1e-3),0,1) for c in 'rg'];q=1-np.clip(shots[k][2],0,1);ms[k]=(r*q,gr*q)
    # --- shrink, find what each part changes
    def small(k):
        p,_,_=shots[k];a=p[...,3];A=down(a);rgb=down(p[...,:3]*a[...,None])/np.maximum(A,1e-3)[...,None];r,gr=[down(q*a)/np.maximum(A,1e-3) for q in ms[k]];return np.dstack([rgb,A]),r*.5+gr,r,gr
    B=small('_');out={'_':B};pre=lambda p:p[0][...,:3]*p[0][...,3:];chg={}
    for k in states:
        if k=='_':continue
        q=small(k);d=np.maximum(abs(pre(q)-pre(B)).max(-1),np.maximum(abs(q[0][...,3]-B[0][...,3]),np.maximum(abs(q[2]-B[2]),abs(q[3]-B[3]))*.6));m=nd.binary_opening(d>.045,iterations=1);m=nd.binary_dilation(m,iterations=2);m=nd.binary_closing(np.pad(m,4),iterations=3)[4:-4,4:-4];chg[k]=np.clip(nd.gaussian_filter(m.astype(np.float32),.7),0,1);out[k]=q
    if ID in SHEEN: # smoother skin: a polished highlight along her back
        p,n,_=shots['_'];band=np.exp(-((n[...,2]-.62)/.13)**2)*(n[...,1]<-.1);sh=down(band*p[...,3]*np.clip(ms['_'][0]+ms['_'][1],0,1));q=B[0].copy();sh=np.clip(nd.gaussian_filter(sh,.8)*1.1,0,1)[...,None]*.62;q[...,:3]=q[...,:3]*(1-sh)+sh;out['p']=(q,B[1]*(1-sh[...,0]),B[2],B[3]);chg['p']=np.clip(nd.gaussian_filter((sh[...,0]>.03).astype(np.float32),.8),0,1)
    if x:a=xr[...,3];lu=np.clip(xr[...,:3].mean(-1,keepdims=True),0,1);xr=np.dstack([lu**1.6*np.array([1.0,.70,.24],np.float32)+.10*np.array([1,.5,.1],np.float32),a]);A=down(a);out['t']=(np.dstack([down(xr[...,:3]*a[...,None])/np.maximum(A,1e-3)[...,None],A*.66]),A*0,A*0,A*0);chg['t']='over'
    # --- does stacking the parts up look like all of them together?
    acc=[pre(B).copy(),B[0][...,3].copy()]
    for k in ORDER:
        if k in chg and not(k=='p' and ID in SHEEN) and k!='t' or(k=='t' and k in chg and not isinstance(chg[k],str)):r=chg[k][...,None];acc[0]=acc[0]*(1-r)+pre(out[k])*r;acc[1]=acc[1]*(1-r[...,0])+out[k][0][...,3]*r[...,0]
    T=small('all');err=abs(acc[0]-pre(T)).max(-1);bad=float((err>.12).sum()/max(1,(T[0][...,3]>.5).sum()))
    save={}
    for k,(n,m,_,_) in out.items():
        save['n_'+k]=(np.clip(n,0,1)[:,::-1]*255+.5).astype('uint8');save['m_'+k]=(np.clip(m,0,1)[:,::-1]*255+.5).astype('uint8')
        if k!='_' and not isinstance(chg[k],str):save['r_'+k]=(chg[k][:,::-1]*255+.5).astype('uint8')
    save['truth']=(np.clip(T[0],0,1)[:,::-1]*255+.5).astype('uint8');save['tm']=(np.clip(T[1],0,1)[:,::-1]*255+.5).astype('uint8')
    k=W/L;fx=lambda x:round(float((mr/SS)+(hi[0]-x)*k),1);fz=lambda z:round(float(mt/SS-z*k),1)
    meta=dict(own=[list(s['own'])[0],list(s['own'])[1]],ox=mr//SS,oy=mt//SS,w=FW//SS,h=FH//SS,len=L,pitch=float(s['pitch']),props=[[fx(q['x']),fz(q['z']),round(q['R']*k,1)] for q in props],blades=[n0,n1],grow=round(r1/props[0]['R'],3) if props and n1 else 1,x=bool(x),bad=round(bad,4))
    np.savez_compressed(f'{WORK}pics/{ID}.npz',meta=json.dumps(meta),**save);print(ID,'drawn in',round(time.time()-t0,1),{k:v for k,v in meta.items() if k in('w','h','props','blades','grow','bad')},list(out))
ORDER='cethp';PLAIN=();SHEEN=('t38','concorde','er2','sr71')
if __name__=='__main__':
    for i in sys.argv[1:]:one(i)
