"""Shapes for the parts, and for the planes nobody had a model of. Metres: x runs back from the nose, y out to the right, z up."""
import bpy,bmesh,math,numpy as np
from mathutils import Vector
OUT=[] # everything made, as (object, part, until, what it is)
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return[v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c]
#       colour, roughness, metal, coat, alpha, glow
KIND={'a':('#f6f1e6',.3,0,.7),'b':('#d9482b',.3,0,.7),'white':('#f4efe4',.3,0,.7),'chrome':('#dfe3e8',.12,1),'metal':('#a9afb8',.34,1),'burnt':('#8d7a6b',.38,1),'dark':('#12131a',.6),'blade':('#1a1c22',.35,0,.3),'tip':('#ffc25a',.4),'grey':('#c4c8cd',.35,0,.4),'fan':('#7d858f',.3,1),
 'spinner':('#20232b',.3,0,.4),'inner':('#b9b48f',.7),'hold':('#23252d',.9),'crate':('#c7ccd2',.45,.6),'wood':('#4a2c17',.55),'xray':('#ff9d1e',.5,0,0,.55,1),'xrayband':('#fff0c2',.5,0,0,.95,1),'tyre':('#17181d',.8),'rim':('#a9afb8',.34,1),'leg':('#c9ced4',.32,.5),'glass':('#16222c',.05,0,0,.86),
 'carbon':('#25272e',.6),'red':('#c8321f',.4),'fire':('#ff7a2a',.5,0,0,.75,1),'hot':('#ffe2a0',.5,0,0,.95,1),'lamp':('#f4efe4',.2)}
def mat(k):
    if k in bpy.data.materials:return bpy.data.materials[k]
    c,r,m,co,al,gl=(list(KIND[k])+[0]*6)[:6];al=al or 1;M=bpy.data.materials.new(k);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'].inputs;c=lin(c);b['Base Color'].default_value=(*c,1);b['Roughness'].default_value=r;b['Metallic'].default_value=m;b['Coat Weight'].default_value=co;b['Coat Roughness'].default_value=.08;b['Alpha'].default_value=al
    if gl:b['Emission Color'].default_value=(*c,1);b['Emission Strength'].default_value=gl
    return M
def put(name,v,f,m,part='',until='',role='part',smooth=40,mats=None,weld=1e-5):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,q)) for q in v],[],[tuple(map(int,q)) for q in f]);b=bmesh.new();b.from_mesh(me)
    if weld:bmesh.ops.remove_doubles(b,verts=b.verts,dist=weld)
    bmesh.ops.dissolve_degenerate(b,dist=1e-6,edges=b.edges);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(smooth));me.materials.append(mat(m) if isinstance(m,str) else m);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o['part']=part;o['until']=until;o['role']=role;OUT.append(o);return o
def grid(rows,m,caps=(0,0),wrap=True,**k):
    """a sheet through rows of points. wrap joins each row into a ring, and caps fill the ends"""
    n,w=len(rows),len(rows[0]);v=[p for r in rows for p in r];f=[]
    for i in range(n-1):
        for j in range(w if wrap else w-1):a,b=i*w+j,i*w+(j+1)%w;f.append((a,b,b+w,a+w))
    for on,i in((caps[0],0),(caps[1],n-1)):
        if on:v.append(np.mean(rows[i],0));c=len(v)-1;f+=[(i*w+j,i*w+(j+1)%w,c) for j in range(w)]
    return put(k.pop('name','part'),v,f,m,**k)
def curve(x,y):
    """a smooth line through points that never bulges past them"""
    from scipy.interpolate import PchipInterpolator
    x,y=np.array(x,float),np.array(y,float)
    if len(x)<3:return lambda v:np.interp(v,x,y)
    f=PchipInterpolator(x,y);return lambda v:f(np.clip(v,x[0],x[-1]))
def body(cuts,m,y=0,seg=None,step=None,**k):
    """a body from cuts across it: (x, top, bottom, half width, roundness of the top, roundness of the bottom, how far down it's widest). An end with no width is rounded off"""
    C=[(c+(2,)*(5-len(c)) if len(c)<5 else c) for c in map(tuple,cuts)];C=[(c+(c[4],) if len(c)<6 else c) for c in C];C=[(c+(.5,) if len(c)<7 else c) for c in C];X=[c[0] for c in C];n=len(C);r0=C[0][3]==0;r1=C[-1][3]==0;core=C[1 if r0 else 0:n-1 if r1 else n];fx=[curve([c[0] for c in core],[c[j] for c in core]) for j in range(1,7)];xs=set(X);w=max(c[3] for c in C);small=X[-1]-X[0]<.35*max(w,.05) or w<.03;seg=seg or(8 if w<.03 else 20 if w<.2 else 26);step=step or (X[-1]-X[0])/(1 if small else 14)
    xs|=set(np.arange(X[0],X[-1],step))
    for i in range(6):
        c=1-math.cos(i/5*math.pi/2)
        if r0:xs.add(X[0]+(X[1]-X[0])*c)
        if r1:xs.add(X[-1]-(X[-1]-X[-2])*c)
    xs=sorted(xs);xs=[v for i,v in enumerate(xs) if i==0 or v-xs[i-1]>step*.02];rows=[]
    for x in xs:
        t,b,w,p,q,kk=[float(f(x)) for f in fx];mid=t+(b-t)*kk;e=1
        if r0 and x<X[1]:u=(X[1]-x)/(X[1]-X[0]);e=math.sqrt(max(0,1-u*u));mid=C[0][1]+(mid-C[0][1])*(1-u*u)
        if r1 and x>X[-2]:u=(x-X[-2])/(X[-1]-X[-2]);e=math.sqrt(max(0,1-u*u));mid=C[-1][1]+(mid-C[-1][1])*(1-u*u)
        r=[]
        for j in range(seg):
            a=j/seg*2*math.pi;c,s=math.cos(a),math.sin(a);pw=2/(p if c>0 else q);r.append((x,y+w*e*math.copysign(abs(s)**pw,s),mid+((t-(t+(b-t)*kk)) if c>0 else ((t+(b-t)*kk)-b))*e*math.copysign(abs(c)**pw,c)))
        rows.append(r)
    return grid(rows,m,caps=(1,1),**k)
def lathe(pr,at,m,ax='x',seg=22,sm=0,squash=None,**k):
    """turned on a lathe: (along, radius)"""
    if sm:
        from scipy.interpolate import PchipInterpolator
        t=np.arange(len(pr));T=np.linspace(0,len(pr)-1,(len(pr)-1)*sm+1);A=np.array(pr,float);pr=np.stack([PchipInterpolator(t,A[:,0])(T),np.maximum(0,PchipInterpolator(t,A[:,1])(T))],-1)
    rows=[]
    for a,r in pr:
        q=[]
        for j in range(seg):
            h=j/seg*2*math.pi;c,s=math.cos(h)*r,math.sin(h)*r
            if squash:c,s=squash(c,s)
            q.append((at[0]+a,at[1]+s,at[2]+c) if ax=='x' else(at[0]+s,at[1]+a,at[2]+c) if ax=='y' else(at[0]+c,at[1]+s,at[2]+a))
        rows.append(q)
    return grid(rows,m,**k)
def tube(p,r,m,end='dark',seg=9,**k):
    """a bent pipe"""
    from scipy.interpolate import CubicSpline
    p=np.array(p,float);t=np.linspace(0,1,len(p));P=CubicSpline(t,p)(np.linspace(0,1,(len(p)-1)*3+1)) if len(p)>2 else p;rows=[];up=np.array((0,.3,1.))
    for i in range(len(P)):
        d=P[min(i+1,len(P)-1)]-P[max(0,i-1)];d/=np.linalg.norm(d);f=np.cross(d,up);f/=np.linalg.norm(f);u=np.cross(f,d);up=u;rows.append([P[i]+f*math.cos(a)*r+u*math.sin(a)*r for a in np.arange(seg)/seg*2*math.pi])
    o=grid(rows,m,**k)
    if end:grid([rows[-1],[P[-1]+(q-P[-1])*.02 for q in rows[-1]]],end,**k)
    return o
foil=lambda s:5*(.2969*np.sqrt(s)-.126*s-.3516*s*s+.2843*s**3-.1036*s**4)
def blade(st,m,K=9,**k):
    """a wing from cross-sections: o the front edge, c the way back to the rear edge, u the way up by its thickness"""
    rows=[]
    for q in st:
        o,c,u=[np.array(v,float) for v in q[:3]];h=q[3] if len(q)>3 else 0;r=[]
        for i in list(range(-K,K+1)):
            s=(1-math.cos(abs(i)/K*math.pi))/2;t=float(foil(s))*(1 if i<0 else -1)+h*4*s*(1-s);r.append(o+c*s+u*t)
        rows.append(r[:-1])
    return grid(rows,m,caps=(1,1),**k)
def wing(st,m,tip=0,side=0,hump=0,twist=0,**k):
    """a wing or tail: (y, front x, back x, z, thickness as a share of the chord). tip rounds the end off over that far"""
    for s in([side] if side else[-1,1]):
        l=[tuple(q) for q in st]
        if tip:
            e=l[-1];c=e[2]-e[1]
            for i in range(1,6):a=i/5*math.pi/2;l.append((e[0]+tip*math.sin(a),e[1]+c*.42*(1-math.cos(a)),e[2]-c*.16*(1-math.cos(a)),e[3]+(e[3]-l[len(st)-2][3])/max(1e-6,e[0]-l[len(st)-2][0])*tip*math.sin(a),e[4]*max(.05,math.cos(a))))
        blade([((a,s*y,z),(b-a,0,0),(0,0,(b-a)*t),hump) for y,a,b,z,t in l],m,**k)
def fin(st,m,y=0,tip=0,cant=0,**k):
    """a fin: (z, front x, back x, thickness as a share of the chord)"""
    l=[tuple(q) for q in st]
    if tip:
        e=l[-1];c=e[2]-e[1];d=1 if l[-1][0]>l[0][0] else -1
        for i in range(1,6):a=i/5*math.pi/2;l.append((e[0]+d*tip*math.sin(a),e[1]+c*.35*(1-math.cos(a)),e[2]-c*.05*(1-math.cos(a)),e[3]*max(.05,math.cos(a))))
    z0=l[0][0];return blade([((a,y+cant*(z-z0),z),(b-a,0,0),(0,(b-a)*t,0)) for z,a,b,t in l],m,**k)
def prop(at,R,n,m='blade',tip='tip',turn=.35,wide=1,bend=0,pitch=.95,**k):
    """a propeller. bend sweeps the tips back"""
    for i in range(n):
        a=turn+i/n*2*math.pi;out=np.array((0,math.sin(a),math.cos(a)));side=np.array((0,math.cos(a),-math.sin(a)))
        def st(lo,hi,N):
            l=[]
            for j in range(N+1):
                q=lo+(hi-lo)*j/N;w=R*wide*(.06+.095*math.sin(min(1,q*1.25)*math.pi*.62))*(math.sqrt(max(.012,1-((q-.86)/.141)**2)) if q>.86 else 1);b=math.atan(pitch/(2*math.pi*q)*1.55);c=np.array((math.sin(b),0,0))+side*math.cos(b);u=np.array((math.cos(b),0,0))-side*math.sin(b);t=w*max(.09,.42-.33*min(1,q*1.35));o=np.array(at)+out*q*R-c*w*.5-side*bend*R*max(0,q-.55)**2*2.2;l.append((o,c*w,u*t))
            return l
        blade(st(.05,.92 if tip else 1,12),m,K=5,**k)
        if tip:blade(st(.92,1,5),tip,K=5,**k)
def wheel(at,r,w,rim='rim',**k):
    lathe([(-w*.5,r*.58),(-w*.9,r*.68),(-w,r*.84),(-w*.7,r*.97),(0,r),(w*.7,r*.97),(w,r*.84),(w*.9,r*.68),(w*.5,r*.58)],at,'tyre',ax='y',**k);lathe([(-w*.45,0),(-w*.6,r*.2),(-w*.4,r*.32),(-w*.6,r*.58),(w*.6,r*.58),(w*.4,r*.32),(w*.6,r*.2),(w*.45,0)],at,rim,ax='y',seg=20,**k)
