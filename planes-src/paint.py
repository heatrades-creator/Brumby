"""Repaints a model. Every dot of its texture knows which bit of the plane it lands on, so paint can be described by place: how far back, how far up the body, which wing.
   Two pictures come out: N is the plane with its paint left plain, and M says where the main paint (red) and the second paint (green) go. The app dyes them in whatever colours people have bought."""
import numpy as np,bpy,os,math
from PIL import Image
from scipy import ndimage as nd
ROLE=['fus','fin','wing','tail','eng','spat','strut']
hexc=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255
class Place:pass
def dye(N,M,a,b):
    """the same sum the app does"""
    m=M.astype(np.float32)/255;n=N.astype(np.float32)/255;ma,mb=m[...,:1],m[...,1:2];l=n.mean(-1,keepdims=True);return np.clip(n*(1-ma-mb)+l*(ma*hexc(a)+mb*hexc(b)),0,1)
def project(obs,L,H,W,hw):
    """for models with no texture: flattens the sides, top and underneath onto one square picture, with a strip for each"""
    s=max(L*1.02,W*.5);flat=('wing','tail')
    for o in obs:
        me=o.data;r=o['role'];r='wing' if r in flat else 'eng' if r in('eng','spat','strut') else 'fus'
        while me.uv_layers:me.uv_layers.remove(me.uv_layers[0])
        uv=me.uv_layers.new(name='UVMap').data;ew=max([abs(v.co.y) for v in me.vertices]+[.1])
        for p in me.polygons:
            n=p.normal;up=abs(n.z)>abs(n.y)*(1.0 if r=='wing' else 1.35)
            for li in p.loop_indices:
                c=me.vertices[me.loops[li].vertex_index].co;u=c.x/s+.5;h=min(1,max(0,c.z/H));side=0 if n.y<0 else 1
                if r=='fus':v=(.60+.07*(n.z<0)+(.5+max(-.5,min(.5,c.y/hw/2)))*.06) if up else side*.22+h*.21
                elif r=='eng':v=(.74+(.5+c.y/ew/2)*.05) if up else .45+side*.07+h*.065
                else:v=(.80+.10*(n.z<0)+(c.y/W+.5)*.09) if up else .45+side*.07+h*.065
                uv[li].uv=(u,v)
def rast(obs,size):
    """where on the plane each dot is"""
    P=np.zeros((size,size,3),np.float32);R=np.full((size,size),-1,np.int16);Nr=np.zeros((size,size,3),np.float32)
    for o in obs:
        me=o.data;me.calc_loop_triangles();n=len(me.loop_triangles)
        if not n or not me.uv_layers:continue
        vi=np.empty(n*3,int);me.loop_triangles.foreach_get('vertices',vi);li=np.empty(n*3,int);me.loop_triangles.foreach_get('loops',li);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
        V=co[vi].reshape(-1,3,3);U=uv[li].reshape(-1,3,2).copy();U-=np.floor(U.min(1,keepdims=True)+1e-4)*(U.min(1,keepdims=True)<-.001)+np.floor(U.min(1,keepdims=True))*(U.min(1,keepdims=True)>=1);T=np.stack([U[...,0]*size,(1-U[...,1])*size],-1);nn=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);r=ROLE.index(o['role'])
        for t in range(n):
            a,b,c=T[t];x0,y0=np.floor(T[t].min(0)).astype(int)-1;x1,y1=np.ceil(T[t].max(0)).astype(int)+2;x0,y0=max(0,x0),max(0,y0);x1,y1=min(size,x1),min(size,y1)
            if x1<=x0 or y1<=y0:continue
            d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(d)<1e-9:continue
            X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;l2=1-l0-l1;e=-.9/max(1,math.sqrt(abs(d)));m=(l0>=e)&(l1>=e)&(l2>=e)
            if not m.any():continue
            ins=(l0>=0)&(l1>=0)&(l2>=0);sub=R[y0:y1,x0:x1];m&=ins|(sub<0);q=l0[...,None]*V[t,0]+l1[...,None]*V[t,1]+l2[...,None]*V[t,2];P[y0:y1,x0:x1][m]=q[m];sub[m]=r;Nr[y0:y1,x0:x1][m]=nn[t]
    return P,R,Nr
def paint(obs,img,size,geo,spec,wipe,out,dirt=.75):
    P,R,Nr=rast(obs,size);on=R>=0;print('  dots used',round(float(on.mean()),2))
    if img:o=np.asarray(Image.open(img).convert('RGB').resize((size,size),Image.LANCZOS)).astype(np.float32)/255;l=o@np.array([.3,.59,.11],np.float32);k=max(5,size//200)|1;lines=np.clip((nd.grey_closing(l,size=(k,k))-l)*1.5-.05,0,1)
    else:o=np.ones((size,size,3),np.float32);l=o[...,0];lines=np.zeros((size,size),np.float32)
    c=Place();c.x,c.y,c.z=P[...,0],P[...,1],P[...,2];c.nx,c.ny,c.nz=Nr[...,0],Nr[...,1],Nr[...,2];c.o,c.l=o,l;c.ay=abs(c.y);c.S=(c.x-geo['x0'])/geo['len'];zt,zb=np.interp(c.x,geo['xs'],geo['top']),np.interp(c.x,geo['xs'],geo['bot']);pt,pb=np.interp(c.x,geo['xs'],geo['ptop']),np.interp(c.x,geo['xs'],geo['pbot']);c.ptop,c.pbot=pt,pb;c.H=(c.z-pb)/np.maximum(pt-pb,.05);c.top,c.bot=zt,zb;c.span=c.ay/geo['semi']
    for i,n in enumerate(ROLE):setattr(c,n,R==i)
    c.geo=geo;c.x1=geo['x0']+geo['len']-geo['X'](0);c.finx,c.finb,c.fw=geo['finx'],geo['finb'],geo['fw'];c.X,c.Z=geo['X'],geo['Z'];N=np.ones((size,size,3),np.float32);A=np.ones((size,size),np.float32);B=np.zeros((size,size),np.float32);keepn=np.zeros((size,size),bool)
    soft=lambda m:m.astype(np.float32) if m.dtype==bool else np.clip(m,0,1)
    def b(m):m=soft(m);nonlocal A,B;B=np.maximum(B*(1-m),m);A=A*(1-m)
    def a(m):m=soft(m);nonlocal A,B;A=np.maximum(A*(1-m),m);B=B*(1-m)
    def fix(m,h):
        nonlocal A,B,N;m=soft(m);A=A*(1-m);B=B*(1-m);N=N*(1-m[...,None])+hexc(h)*m[...,None]
    def keep(m):
        nonlocal A,B,N,keepn;m=soft(m);A=A*(1-m);B=B*(1-m);N=N*(1-m[...,None])+o*m[...,None];keepn|=m>.5
    def shade(m,k):
        nonlocal N;m=soft(m)[...,None];N=N*(1-m*(1-k))
    def edge(d,w):
        """a soft-edged band: d is how far inside it, in metres"""
        return np.clip(d/w+.5,0,1)
    c.b,c.a,c.fix,c.keep,c.shade,c.edge=b,a,fix,keep,shade,edge
    def win(x0,pitch,n,z,w,h,r=.45,skip=()):
        """a row of cabin windows"""
        m=np.zeros((size,size),np.float32)
        for i in range(n):
            if i in skip:continue
            dx=abs(c.x-(x0+i*pitch))/(w/2);dz=abs(c.z-(z(x0+i*pitch) if callable(z) else z))/(h/2);q=(dx**3.2+dz**3.2)**(1/3.2);m=np.maximum(m,np.clip((1-q)*w/2/geo['dot']+.5,0,1))
        m*=c.fus&(abs(c.ny)>.35);fix(m,'#1b2730');return m
    def box(x0,x1,z0,z1,r=.12,t=0):
        """a door, or anything with round corners. t is how thick its outline is, or 0 to fill it"""
        dx=np.maximum(np.maximum(x0+r-c.x,c.x-x1+r),0);dz=np.maximum(np.maximum(z0+r-c.z,c.z-z1+r),0);q=np.hypot(dx,dz)-r;q=np.where((dx==0)&(dz==0),np.maximum(np.maximum(x0-c.x,c.x-x1),np.maximum(z0-c.z,c.z-z1)),q);m=np.clip(-q/geo['dot']+.5,0,1);return m if not t else np.clip((t/2-abs(q))/geo['dot']+.5,0,1)
    def poly(pts,sm=1):
        """inside a shape drawn on the side view, in metres"""
        x,z=c.x,c.z;ins=np.zeros((size,size),bool);d=np.full((size,size),1e9,np.float32);n=len(pts)
        for i in range(n):
            (x1,z1),(x2,z2)=pts[i],pts[(i+1)%n];cr=((z1>z)!=(z2>z))&(x<(x2-x1)*(z-z1)/((z2-z1) or 1e-9)+x1);ins^=cr;t=np.clip(((x-x1)*(x2-x1)+(z-z1)*(z2-z1))/max(1e-9,(x2-x1)**2+(z2-z1)**2),0,1);d=np.minimum(d,np.hypot(x-x1-t*(x2-x1),z-z1-t*(z2-z1)))
        return np.clip(np.where(ins,d,-d)/geo['dot']+.5,0,1)
    c.win,c.box,c.poly=win,box,poly
    spec(c)
    # letters and badges are small, and the gaps between panels are long
    lab,n=nd.label(lines>.12,np.ones((3,3)))
    if n:
        ob=nd.find_objects(lab);big=np.zeros(n+1,bool)
        for i,q in enumerate(ob):big[i+1]=max(q[0].stop-q[0].start,q[1].stop-q[1].start)>size*.055
        band=np.zeros((size,size),bool)
        for x0,x1,z0,z1 in spec.band if hasattr(spec,'band') else []:band|=(c.x>x0)&(c.x<x1)&(c.z>z0)&(c.z<z1)
        lines=np.where(big[lab]|(lines<=.12)|band,lines,0)
    if getattr(spec,'clean',0):lines=np.where(c.fus|c.fin|c.eng,0,lines)
    for x0,x1,z0,z1 in wipe:lines=np.where((c.x>x0)&(c.x<x1)&(c.z>z0)&(c.z<z1)&(c.fus|c.fin|c.eng),0,lines)
    N=np.where(keepn[...,None],N,N*(1-lines[...,None]*dirt));M=np.dstack([A,B,np.zeros_like(A)])
    # let the paint run past the edges, so no seams show
    i=nd.distance_transform_edt(~on,return_distances=False,return_indices=True);N,M=N[i[0],i[1]],M[i[0],i[1]]
    Image.fromarray((np.clip(N,0,1)*255).astype('uint8')).save(out+'_N.png');Image.fromarray((np.clip(M,0,1)*255).astype('uint8')).save(out+'_M.png')
