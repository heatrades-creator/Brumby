"""The five parts. Each one is measured off the plane it's going on, so it fits her."""
import bpy,math,numpy as np,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import kit as K
class Probe:
    """feels where the skin is"""
    def __init__(s,obs):
        v,f=[],[]
        for o in obs:n=len(v);v+=[o.matrix_world@q.co for q in o.data.vertices];f+=[tuple(n+i for i in p.vertices) for p in o.data.polygons]
        s.t=BVHTree.FromPolygons(v,f);s.v=np.array([tuple(q) for q in v])
    def ray(s,o,d):h=s.t.ray_cast(Vector(o),Vector(d));return h[0]
    def top(s,x,y=0,z=1e3):h=s.ray((x,y,z),(0,0,-1));return h.z if h else None
    def bot(s,x,y=0,z=-1e3):h=s.ray((x,y,z),(0,0,1));return h.z if h else None
    def side(s,x,z,sg=-1):h=s.ray((x,sg*1e3,z),(0,-sg,0));return h.y if h else None
def bevel(v,n=0):return v
def inflate(obs,x0,x1,d,part,until='',fade=.35,mat=None,role='part',keep=lambda c:True):
    """a copy of the skin between x0 and x1, pushed out a bit: a fatter nose that still fits"""
    new=[]
    for o in obs:
        me=o.data;b=bmesh.new();b.from_mesh(me);b.transform(o.matrix_world);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4);b.normal_update();bmesh.ops.delete(b,geom=[f for f in b.faces if not(x0-1e-3<=f.calc_center_median().x<=x1+1e-3 and keep(f.calc_center_median()))],context='FACES')
        if not b.faces:b.free();continue
        b.normal_update();w=(x1-x0)*fade
        cen=sum((v.co for v in b.verts),Vector())/len(b.verts);out=sum((1 if v.normal.dot(v.co-cen)>0 else -1) for v in b.verts)
        if out<0:bmesh.ops.reverse_faces(b,faces=b.faces);b.normal_update()
        mv=[(v,v.normal.copy()) for v in b.verts]
        for v,n in mv:
            k=min(1,max(0,(x1-v.co.x)/w));k=k*k*(3-2*k);n=Vector((n.x*.5,n.y,n.z));v.co+=n*d*(.12+.88*k)
        q=bpy.data.meshes.new('inflate');b.to_mesh(q);b.free();q.set_sharp_from_angle(angle=math.radians(40));[q.materials.append(mat if mat else m) for m in(me.materials if not mat else[mat])];n=bpy.data.objects.new('inflate',q);bpy.context.scene.collection.objects.link(n);n['part']=part;n['until']=until;n['role']=role;K.OUT.append(n);new.append(n)
    return new
def copy(o,part,until='',f=None,mat=None):
    n=o.copy();n.data=o.data.copy();bpy.context.scene.collection.objects.link(n);n['part']=part;n['until']=until;n['role']='part'
    if f:
        for v in n.data.vertices:v.co=f(v.co)
    if mat:n.data.materials.clear();n.data.materials.append(mat);n.data.polygons.foreach_set('material_index',[0]*len(n.data.polygons))
    K.OUT.append(n);return n
def louvres(P,x,z,sg,n,l,h,part):
    """cooling slots in the side of a cowl"""
    for i in range(n):
        X=x+i*l*1.7;y=P.side(X,z,sg)
        if y is None:continue
        rows=[]
        for q,out in((0,.004),(.5,.35*l),(1,.004)):
            r=[]
            for j in range(7):
                zz=z-h/2+h*j/6;yy=P.side(X+q*l,zz,sg) or y;r.append((X+q*l,yy+sg*(out*math.sin(j/6*math.pi)**.4+.002),zz))
            rows.append(r)
        K.grid(rows,'dark',wrap=False,part=part)
def cowl(P,obs,x0,x1,k=1,style='piston',yc=0,ex=None,zlou=None,part='e',d=None,keep=lambda c:True):
    """a bigger engine: a fatter cowl, slots for more air, and exhausts to match"""
    L=x1-x0;d=d or .055*k;inflate(obs,x0,x1,d,part,keep=keep);xm=x0+L*.55;zt,zb=P.top(xm,yc),P.bot(xm,yc)
    if zt is None or zb is None:return
    h=zt-zb;zz=zlou if zlou is not None else zb+h*.42;w=[P.side(xm,zz,s) for s in(-1,1)]
    class Q: # the skin, pushed out
        side=staticmethod(lambda x,z,sg:(lambda y:None if y is None else y+sg*d*.9)(side1(P,x,z,sg,yc)))
    for sg in(-1,1):louvres(Q,x0+L*.40,zz,sg,5,.032*k,.17*h,part)
    if style=='piston':
        for sg in(-1,1):
            X=x0+L*(ex or .62);y=yc+sg*.24*h;b=(P.bot(X,y) or zb);K.tube([(X-.06*k,y,b+.05*k),(X,y,b-.07*k),(X+.12*k,y+sg*.01,b-.13*k),(X+.27*k,y+sg*.02,b-.15*k)],.042*k,'chrome',part=part)
    if style=='turbine':
        for sg in(-1,1):
            X=x0+L*(ex or .3);z=zb+h*.52;y=side1(P,X,z,sg,yc)
            if y is None:continue
            K.tube([(X-.10*k,y-sg*.05*k,z),(X-.02*k,y+sg*.10*k,z-.02*k),(X+.14*k,y+sg*.17*k,z-.05*k),(X+.34*k,y+sg*.18*k,z-.07*k)],.105*k,'burnt',part=part);K.lathe([(-.02*k,.108*k),(-.02*k,.122*k),(.03*k,.122*k),(.03*k,.108*k)],(X+.31*k,y+sg*.18*k,z-.067*k),'chrome',part=part)
def side1(P,x,z,sg,yc=0,far=4):
    """the skin of one engine, not whatever's further out"""
    h=P.ray((x,yc+sg*far*.5,z),(0,-sg,0));return h.y if h else None
def scoop(P,x,yc,k=1,part='c',off=-.3,side=0,w=.115,h=.15,z0=None):
    """a scoop on top of the cowl for the turbo's cooler, and its fat exhaust"""
    y=yc+off*.4*k;z=z0 if z0 is not None else P.top(x,y);z1=P.top(x+.42*k,y) if z0 is None else z0
    if z is None:return
    z1=z if z1 is None else z1;w,h=w*k,h*k;K.body([(x,z+h*.8,z-.03*k,w*.95,4,4),(x+.04*k,z+h,z-.05*k,w,4,4),(x+.2*k,z+h*.92,min(z,z1)-.05*k,w,3.4,4),(x+.42*k,z1+h*.5,z1-.06*k,w*.78,3,3),(x+.66*k,(P.top(x+.66*k,y) or z1)+.005 if z0 is None else z1,z1-.08*k,w*.3,2,2)],'metal',y=y,part=part)
    K.body([(x-.012*k,z+h*.7,z+.012*k,w*.78,4,4),(x+.012*k,z+h*.7,z+.012*k,w*.78,4,4)],'dark',y=y,part=part);K.body([(x-.016*k,z+h*.86,z-.02*k,w*1.03,4,4),(x-.004*k,z+h*.9,z-.03*k,w*1.05,4,4),(x+.018*k,z+h*.95,z-.03*k,w*1.03,4,4)],'chrome',y=y,part=part)
def chin(P,x,yc,k=1,part='c',L=.8,w=.2,h=.17,zb=None,m='metal'):
    """a cooler under the nose, for the air the turbo's already heated"""
    z=zb if zb is not None else P.bot(x+.1*k,yc);z1=zb if zb is not None else(P.bot(x+L*k,yc) or z)
    if z is None:return
    w,h,L=w*k,h*k,L*k;K.body([(x,z+.02*k,z-h*.85,w*.96,5,4),(x+.03*k,z+.05*k,z-h,w,5,4),(x+L*.45,(z+z1)/2+.06*k,(z+z1)/2-h*.95,w,5,4),(x+L*.8,z1+.06*k,z1-h*.5,w*.86,5,4),(x+L,z1+.05*k,z1-.01,w*.6,4,3)],m,y=yc,part=part)
    K.body([(x-.014*k,z-.012*k,z-h*.76,w*.84,5,4),(x+.012*k,z-.012*k,z-h*.76,w*.84,5,4)],'dark',y=yc,part=part);K.body([(x-.018*k,z+.01*k,z-h*.92,w*1.02,5,4),(x-.004*k,z+.02*k,z-h*.97,w*1.04,5,4),(x+.02*k,z+.02*k,z-h*.98,w*1.02,5,4)],'chrome',y=yc,part=part)
    for i in range(-2,3):K.body([(x-.018*k,z-.01*k,z-h*.8,.006*k,4,4),(x+.01*k,z-.01*k,z-h*.8,.006*k,4,4)],'metal',y=yc+i*w*.3,part=part)
def tank(at,L,r,part='t',fins=1,m='a',band='b',sg=1,**k):
    x,y,z=at;K.lathe([(0,0),(L*.012,r*.28),(L*.05,r*.56),(L*.13,r*.84),(L*.26,r*.99),(L*.42,r),(L*.60,r*.92),(L*.78,r*.66),(L*.92,r*.30),(L,.01*r)],(x,y,z),m,part=part,sm=2);K.lathe([(-.004*L,0),(L*.012,r*.30),(L*.05,r*.585),(L*.10,r*.79),(L*.101,r*.7)],(x,y,z),band,part=part,sm=2);K.lathe([(L*.335,r*.98),(L*.335,r*1.03),(L*.355,r*1.03),(L*.355,r*.98)],(x,y,z),band,part=part)
    if fins:
        for a in((0,) if fins==1 else(.6,-.6,math.pi-.6,math.pi+.6)):
            c,s=math.cos(a),math.sin(a);K.blade([((x+L*.72,y+s*r*.5,z+c*r*.5),(L*.24,0,0),(0,c*.02,-s*.02)),((x+L*.86,y+s*r*1.75,z+c*r*1.75),(L*.17,0,0),(0,c*.012,-s*.012))],band,part=part)
def tips(tp,k=1,part='t',**q):
    for s in(-1,1):c=tp['c'];r=c*.125*k;tank((tp['x']-c*.42,s*(tp['y']+r*.35),tp['z']),c*1.95,r,part=part,**q)
def drop(W,x,y,L,r,part='t',gap=.05,**q):
    """tanks hung under the wings"""
    for s in(-1,1):
        z=W.bot(x+L*.45,s*y)
        if z is None:continue
        tank((x,s*y,z-gap-r),L,r,part=part,fins=0,**q);K.blade([((x+L*.24,s*y,z+.03),(L*.34,0,0),(0,r*.34,0)),((x+L*.26,s*y,z-gap-r*.25),(L*.3,0,0),(0,r*.3,0))],'grey',part=part)
def xray(P,x0,x1,part='t',n=1,k=.62,yc=0,zk=.5,wm=9):
    """tanks inside. They show through the skin"""
    d=(x1-x0)/n
    for i in range(n):
        a,b=x0+i*d+d*.04,x0+(i+1)*d-d*.04;c=[]
        for q in(0,.14,.5,.86,1):
            X=a+(b-a)*q;t,o=P.top(X,yc+1e-3),P.bot(X,yc+1e-3)
            if t is None or o is None:return
            m=o+(t-o)*zk;w=side1(P,X,m,1,yc,40);w=abs((w if w is not None else yc+(t-o)*.4)-yc);c.append((X,m,(t-o)/2,w))
        z=np.mean([q[1] for q in c]);h=min(q[2] for q in c)*k*(1-abs(zk-.5)*1.2);w=min(min(q[3] for q in c),wm)*k*1.05
        K.body([(a,z,z,0),(a+(b-a)*.14,z+h,z-h,w,3,3),(a+(b-a)*.86,z+h,z-h,w,3,3),(b,z,z,0)],'xray',y=yc,part=part,seg=24)
        for q in(.2,.4,.6,.8):X=a+(b-a)*q;K.body([(X-(b-a)*.008,z+h*1.03,z-h*1.03,w*1.03,3,3),(X+(b-a)*.008,z+h*1.03,z-h*1.03,w*1.03,3,3)],'xrayband',y=yc,part=part,seg=24)
def pod(P,x0,x1,w,d,part='h',m='a',band='b',yc=0):
    """a cargo pod under the belly"""
    L=x1-x0;z=lambda q:P.bot(x0+L*q,yc);zs=[z(q) for q in(0,.13,.3,.55,.78,1)]
    if None in zs:zs=[v if v is not None else np.mean([q for q in zs if q is not None]) for v in zs]
    lo=min(zs[1:4])
    K.body([(x0,zs[0]-.02,zs[0]-.02,0),(x0+L*.13,zs[1]+.06,lo-d*.78,w*.8,3,2.6),(x0+L*.3,zs[2]+.08,lo-d,w,3.4,3),(x0+L*.55,zs[3]+.08,lo-d*.98,w,3.4,3),(x0+L*.80,zs[4]+.08,zs[4]-d*.62,w*.78,3,2.6),(x0+L*.95,zs[5]+.05,zs[5]-d*.12,w*.35,2.4,2.2),(x0+L,zs[5]+.02,zs[5]-.02,.02)],m,y=yc,part=part)
    zz=lo-d*.42;K.body([(x0+L*.24,zz+.018,zz-.018,w*1.012,8,8),(x0+L*.62,zz+.018,zz-.018,w*1.012,8,8)],band,y=yc,part=part)
    for s in(-1,1):
        for q in(.33,.52):X=x0+L*q;K.body([(X-.05,zz-d*.22+.014,zz-d*.22-.014,.012,4,4),(X+.05,zz-d*.22+.014,zz-d*.22-.014,.012,4,4)],'chrome',y=yc+s*(w*.985),part=part)
def legs(wheels,k=1.32,wide=1.4):
    """bigger wheels. Each one still stands on the same bit of ground"""
    for o in wheels:
        c=np.array([tuple(v.co) for v in o.data.vertices]);x=(c[:,0].min()+c[:,0].max())/2;y=(c[:,1].min()+c[:,1].max())/2;z=c[:,2].min();o['until']='h';copy(o,'h',f=lambda v:Vector((x+(v.x-x)*k,y+(v.y-y)*wide,z+(v.z-z)*k)))
def door(P,x0,x1,zlo,zhi,part='h',sg=-1,trim='chrome',crates=2,ang=100,deep=None):
    """a freight door, swung up, with something going in"""
    n,m=9,13;Y=lambda x,z:(P.side(x,z,sg) if P.side(x,z,sg) is not None else sg*1);X=np.linspace(x0,x1,n);Z=np.linspace(zlo,zhi,m);skin=np.array([[(x,Y(x,z)+sg*.012,z) for z in Z] for x in X]);H=zhi-zlo
    g=lambda a,mm:K.grid([list(r) for r in a],mm,wrap=False,part=part);g(skin,'hold')
    t=H*.045
    for r in(skin[:,0],skin[:,-1]):K.grid([[p+np.array((0,sg*.004,-t/2)) for p in r],[p+np.array((0,sg*(.018+t*.4),0)) for p in r],[p+np.array((0,sg*.004,t/2)) for p in r]],trim,wrap=False,part=part)
    for r in(skin[0],skin[-1]):K.grid([[p+np.array((-t/2,sg*.004,0)) for p in r],[p+np.array((0,sg*(.018+t*.4),0)) for p in r],[p+np.array((t/2,sg*.004,0)) for p in r]],trim,wrap=False,part=part)
    top=skin[:,-1].mean(0);a=math.radians(ang)*sg;ca,sa=math.cos(a),math.sin(a);R=lambda q:np.array((q[0],top[1]+(q[1]-top[1])*ca-(q[2]-top[2])*sa,top[2]+(q[1]-top[1])*sa+(q[2]-top[2])*ca))
    e=H*.05;out=np.array([[R(p) for p in r] for r in skin]);ins=np.array([[R(p-np.array((0,sg*e,0))) for p in r] for r in skin]);g(out,'a');g(ins,'inner')
    for i in(0,-1):K.grid([list(out[i]),list(ins[i])],'b',wrap=False,part=part)
    K.grid([list(out[:,0]),list(ins[:,0])],'b',wrap=False,part=part)
    for q in(.14,.86):x=x0+(x1-x0)*q;K.tube([(x,Y(x,zlo+H*.75)+sg*.02,zlo+H*.75),tuple(R(np.array((x,Y(x,zlo+H*.3),zlo+H*.3))))],H*.018,'chrome',end=None,part=part)
    # crates, just inside the opening
    w=(x1-x0)*.86/crates;zm=zlo+H*.04;hh=H*(.78,.6,.7)[0]
    for i in range(crates):
        a=x0+(x1-x0)*.07+i*w;h=H*(.78,.62,.7)[i%3];y=[Y(x,z) for x in(a+w*.05,a+w*.95) for z in(zm,zm+h)];y=(min(y) if sg<0 else max(y))+sg*.015;box=[(a+w*.05,zm),(a+w*.92,zm),(a+w*.92,zm+h),(a+w*.05,zm+h)]
        K.grid([[(x,y+sg*.0,z) for x,z in box],[(x+((a+w*.485)-x)*.04,y+sg*H*.03,z+((zm+h/2)-z)*.04) for x,z in box]],'crate' if i%2==0 else 'wood',caps=(0,1),part=part,smooth=20)
        for q in(.3,.68):K.grid([[(a+w*q-.012*H,y+sg*H*.034,z) for z in(zm+h*.03,zm+h*.97)],[(a+w*q+.03*H,y+sg*H*.034,z) for z in(zm+h*.03,zm+h*.97)]],'metal' if i%2==0 else 'b',wrap=False,part=part)
def winglet(tp,h,part='p',m='b',cant=.18,sweep=.75,until=None):
    """a wingtip that turns up"""
    c=tp['c']
    for s in(-1,1):
        x,y,z=tp['x'],s*tp['y'],tp['z'];K.blade([((x,y-s*.02*c,z),(c,0,0),(0,0,c*.10)),((x+c*.10,y+s*.10*h,z+.05*h),(c*.9,0,0),(0,-s*c*.05,c*.08)),((x+c*.24,y+s*.18*h,z+.18*h),(c*.76,0,0),(0,-s*c*.085,c*.03)),((x+c*.24+h*sweep*.42,y+s*(.18+cant*.4)*h,z+.58*h),(c*.55,0,0),(0,-s*c*.05,.006)),((x+c*.24+h*sweep*.86,y+s*(.18+cant)*h,z+h),(c*.32,0,0),(0,-s*c*.026,.002))],m,part=part)
def chev(at,r,L,part='e',m='b',n=12,sq=None):
    """a saw-tooth edge at the back of a jet engine, which keeps the noise down"""
    x,y,z=at;N=n*4;ring=lambda X,q,zig:[(X+(abs((j%4)/2-1)*zig-zig/2),y+math.sin(j/N*2*math.pi)*q,z+math.cos(j/N*2*math.pi)*q) for j in range(N)];K.grid([ring(x-L,r*1.03,0),ring(x-L*.4,r*1.012,0),ring(x,r*.985,L*.9),ring(x-L*.02,r*.955,L*.9),ring(x-L,r*.95,0)],m,part=part)
def fire(at,r,L,part='e'):
    """an afterburner: more fuel, lit in the jet pipe"""
    K.lathe([(-.1*r,r*.86),(L*.12,r*.92),(L*.4,r*.7),(L*.75,r*.33),(L,.01)],at,'fire',part=part,sm=2);K.lathe([(-.1*r,r*.52),(L*.1,r*.5),(L*.3,r*.33),(L*.55,.01)],at,'hot',part=part,sm=2);K.lathe([(-.06*r,r*.9),(-.06*r,r*1.08),(.10*r,r*1.05),(.10*r,r*.9)],at,'burnt',part=part)

def split(o,co,no):
    """cuts a mesh along a flat plane, so what moves away has a clean edge"""
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=co,plane_no=no,dist=1e-4);b.to_mesh(o.data);b.free()
def swing(c,cuts,pivot,axis,deg,part='h',skip=('gear','wheel','prop')):
    """part of the plane that opens on a hinge. cuts are (point, direction): whatever is on the far side of all of them moves"""
    M=__import__('mathutils').Matrix;R=M.Translation(pivot)@M.Rotation(math.radians(deg),4,axis)@M.Translation([-q for q in pivot]);cut=[(Vector(p),Vector(n)) for p,n in cuts];inside=lambda v:all((v-p).dot(n)>-1e-4 for p,n in cut)
    for o in list(c.obs):
        if o['role'] in skip or o['part']:continue
        v=[q.co for q in o.data.vertices]
        if not any(inside(q) for q in v):continue
        for p,n in cut:split(o,p,n)
        fr=[f.index for f in o.data.polygons if inside(f.center)]
        if not fr:continue
        s=set(fr);new=o.copy();new.data=o.data.copy();bpy.context.scene.collection.objects.link(new)
        for q,keep in((new,True),(o,False)):
            b=bmesh.new();b.from_mesh(q.data);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[f for f in b.faces if (f.index in s)!=keep],context='FACES');b.to_mesh(q.data);b.free()
        new['until']='h';c.obs.append(new);m=copy(new,part);m['until']='';m['role']=new['role'];m.data.transform(R)
    c.obs[:]=[o for o in c.obs if len(o.data.polygons)]
    return R
def ring(P,x,z0=None,yc=0,n=30,far=12):
    """the outline of the body at x"""
    t,b=P.top(x,.001),P.bot(x,.001);m=(t+b)/2;out=[]
    for i in range(n):
        a=i/n*2*math.pi;d=Vector((0,math.sin(a),math.cos(a)));h=P.ray(Vector((x,0,m))+d*far,-d);out.append((x,h.y,h.z) if h else (x,0,m))
    return out
def fans(c,k=1.2,part='e',down=1,yg=1.6,chevs=1,cx=None,out=0):
    """a bigger engine: the whole thing swells, and hangs from the same place"""
    g={}
    for o in c.by('eng'):
        import bmesh as bm
        b=bm.new();b.from_mesh(o.data);b.faces.ensure_lookup_table();cl={}
        for f in b.faces:y=f.calc_center_median().y;q=next((q for q in c.r['engines'] if abs(q[1]-y)<yg),None);cl.setdefault(q and q[1],[]).append(f.index)
        b.free()
        for y,ix in cl.items():
            if y is None:continue
            s=set(ix);n=copy(o,part);n['role']='eng2';b=bm.new();b.from_mesh(n.data);b.faces.ensure_lookup_table();bm.ops.delete(b,geom=[f for f in b.faces if f.index not in s],context='FACES');b.to_mesh(n.data);b.free();g.setdefault(y,[]).append(n)
        o['until']=part
    for x,y,z,R,L in c.r['engines']:
        X,Z=c.X(x),c.Z(z);dz=-(k-1)*R*.8*down;dy=(k-1)*R*out*(1 if y>0 else -1)
        for n in g.get(y,[]):
            for v in n.data.vertices:p=v.co;v.co=(X+(p.x-X)*(1+(k-1)*.45)-(k-1)*L*.12,y+dy+(p.y-y)*k,Z+dz+(p.z-Z)*k)
            for p in n.data.polygons:pass
        if chevs:K.lathe([(0,R*k*1.0),(.0,R*k*1.035),(L*.035,R*k*1.05),(L*.09,R*k*1.045),(L*.09,R*k*.98)],(X-(k-1)*L*.12+L*.10,y+dy,Z+dz),'b',part=part,seg=28)
def ramp(c,x0,x1,z0,w,deg=16,part='h'):
    """the back of a freighter, let down to the ground"""
    P=c.fus;inflate(c.by('fus'),x0,x1,.0,part,mat=K.mat('hold'),keep=lambda p:abs(p.y)<w and p.z<z0(p.x))
    for o in K.OUT[-3:]:
        if o.name.startswith('inflate'):
            for v in o.data.vertices:v.co.z-=.03
    zb=P.bot(x0,0);L=(zb-.05)/math.sin(math.radians(deg)) if deg<0 else None;L=min((x1-x0)*.62,(zb-.12)/math.sin(math.radians(deg)));d=math.radians(deg);p=lambda q,t:(x0+q*L*math.cos(d)-t*math.sin(d),zb-q*L*math.sin(d)+t*math.cos(d))
    rows=[[(p(q,t)[0],y,p(q,t)[1]) for t,y in((0,-w),(.0,w),(.12,w),(.12,-w))] for q in(0,1)];K.grid(rows,'grey',caps=(1,1),part=part,smooth=20)
    for i,(q,h,m) in enumerate(((.12,.62,'crate'),(.46,.5,'wood'))):
        s=w*1.15;a,b=p(q,.13),p(q+min(.32,s/L),.13);H=h*w*1.35;up=(-math.sin(d)*0,1);K.grid([[(X,y,Z) for X,Z in((a[0],a[1]),(b[0],b[1]),(b[0],b[1]+H),(a[0],a[1]+H))] for y in(-w*.62,w*.62)],m,caps=(1,1),part=part,smooth=20)
        for y in(-w*.3,w*.3):K.grid([[(a[0]-.02,y-.04*w,a[1]),(a[0]-.02,y-.04*w,a[1]+H+.02),(b[0]+.02,y-.04*w,b[1]+H+.02),(b[0]+.02,y-.04*w,b[1])],[(a[0]-.02,y+.04*w,a[1]),(a[0]-.02,y+.04*w,a[1]+H+.02),(b[0]+.02,y+.04*w,b[1]+H+.02),(b[0]+.02,y+.04*w,b[1])]],'metal',wrap=False,part=part)
