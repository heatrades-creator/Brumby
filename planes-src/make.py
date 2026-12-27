"""Puts a plane together. python make.py ID [ID ...] reads its recipe, builds it and saves work/ID.blend, with a quick look in work/look."""
import sys,os,re,math,json,time,bpy,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit as K,parts as Q,paint as PT,ac3d,gltf1,importlib
from src import D,F
from mathutils import Matrix,Vector
WORK=os.path.dirname(os.path.abspath(__file__))+'/work/';os.makedirs(WORK+'look',exist_ok=True);os.makedirs(WORK+'tex',exist_ok=True)
SKIP=r'^HDR|^cable|flotteur|gouvernail|rouebush|[Ss]tairs|[Tt]owbar|Damaged|^Fast|[Dd]is[ckq]|blur|PitotTubeCover|[Hh]ot[Ss]pot|[Ii]nterior|[Ss]eat|[Pp]ilot|[Ss]trobe|[Ff]lash|[Ss]hadow|cone$|[Cc]arpet|[Yy]oke|NavigationLight|LogoLight|LNDlight|LndLight'
RULES=[('glass',r'^vitre|^hublot|[Gg]lass|[Ww]indow|[Ww]indscreen|[Ww]indshield'),('prop',r'^helice|^bol|[Pp]ropeller|[Ss]pinner'),('wheel',r'^roue|[Ww]heel$|[Tt]yre|[Tt]ire'),('gear',r'^axe|^articul|^temp|^rotation|[Ss]trut|[Gg]ear|^porte(A|roue)|^marchepied|^structure$'),
('tail',r'^ailes2|^profondeur|[Ee]levator|[Ss]tabil'),('fin',r'^direction|[Rr]udder'),('wing',r'^ailes$|^aileron|^volet|^flap|^slat|^spoiler|[Ww]ing|^tipwing|[Aa]ileron|^[Ff]lap|[Ff]lap$'),('eng',r'^moteur|^ailette|^capot|^pylone'),('ex',r'^echapp|^sorties|[Ee]xhaust'),('dark',r'^trous'),('lamp',r'[Ll]amp|[Ll]ight|[Bb]eacon')]
def img_of(m):
    if not m.use_nodes:return None
    for n in m.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.image:return n.image
def facecol(o):
    """the old colour of each face, from the old picture"""
    me=o.data;out=np.ones((len(me.polygons),3),np.float32)*.8;cache={}
    for i,p in enumerate(me.polygons):
        if not me.materials:break
        m=me.materials[min(p.material_index,len(me.materials)-1)];im=img_of(m)
        if im is None:c=m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value;out[i]=[v**(1/2.2) for v in c[:3]];continue
        if im.name not in cache:
            a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);cache[im.name]=a.reshape(im.size[1],im.size[0],4)
        a=cache[im.name];u=np.mean([me.uv_layers[0].data[l].uv[:] for l in p.loop_indices],0)%1;out[i]=a[int(u[1]*(a.shape[0]-1)),int(u[0]*(a.shape[1]-1)),:3]
    return out
def flat(o,mats,idx=None):
    me=o.data;me.materials.clear()
    for k in mats:me.materials.append(K.mat(k))
    me.polygons.foreach_set('material_index',list(idx) if idx is not None else[0]*len(me.polygons));me.update()
def thin(o,k):
    if k>=1 or len(o.data.polygons)<40:return
    m=o.modifiers.new('d','DECIMATE');m.ratio=k;bpy.context.view_layer.objects.active=o
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
def cull(obs,gap=.004):
    """throws away everything you can't see from outside: seats, pedals, the back of the panel"""
    import bmesh
    from mathutils.bvhtree import BVHTree
    V,FF=[],[]
    for o in obs:
        if o['role'] in('prop','x'):continue
        n=len(V);V+=[v.co.copy() for v in o.data.vertices];FF+=[tuple(n+i for i in p.vertices) for p in o.data.polygons]
    t=BVHTree.FromPolygons(V,FF);g=[];N=18
    for i in range(N):z=1-2*(i+.5)/N;a=i*2.39996;q=math.sqrt(1-z*z);g.append(Vector((q*math.cos(a),q*math.sin(a),z)))
    was=now=0
    for o in list(obs):
        if o['role'] in('prop','wheel','gear'):continue
        bad=[]
        for p in o.data.polygons:
            c,n=p.center,p.normal
            if n.length<.5:bad.append(p.index);continue
            see=False
            for q in [c]+[c.lerp(o.data.vertices[i].co,.82) for i in p.vertices]:
                for d in g:
                    s=1 if d.dot(n)>0 else -1
                    if t.ray_cast(q+n*s*gap+d*.001,d)[0] is None:see=True;break
                if see:break
            if not see:bad.append(p.index)
        was+=len(o.data.polygons);now+=len(o.data.polygons)-len(bad)
        if len(bad)==len(o.data.polygons):obs.remove(o);bpy.data.objects.remove(o)
        elif bad:
            b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.faces[i] for i in bad],context='FACES');b.to_mesh(o.data);b.free()
    print('  hidden faces gone',was,'to',now)
def tri(o):return sum(len(p.vertices)-2 for p in o.data.polygons)
def build(ID,R,size=2048,quick=True):
    t0=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);K.OUT=[];SC=bpy.context.scene;r=R;obs=[]
    # --- the model
    if r.get('make'):r['make'](K,Q);obs=list(K.OUT);K.OUT=[]
    for fi,f in enumerate(r.get('src',[])):
        f,xf=f if isinstance(f,tuple) else(f,None);l=ac3d.load(D+f,skip=lambda n:False) if f.endswith('.ac') else gltf1.load(F+f+'.glb',WORK+'tex')
        if r.get('pick') and r['pick'][fi]:
            for o in list(l):
                if not re.search(r['pick'][fi],o.name):l.remove(o);bpy.data.objects.remove(o)
        if r.get('only') and f in r['only']:
            for o in l:
                if not re.search(r['only'][f],o.name):bpy.data.objects.remove(o)
                else:obs.append(o)
        else:obs+=l
        if xf:[o.data.transform(xf) for o in l]
    for f,at,pit in r.get('extra',[]): # things kept in files of their own, each with its place on the plane
        for o in [q for q in ac3d.load(D+f,skip=lambda n:False) if len(q.data.polygons)>20 or bpy.data.objects.remove(q)]:o.data.transform(Matrix.Translation(at)@Matrix.Rotation(math.radians(pit),4,'Y'));o['x']=1;o['role']='metal' if 'moteur.ac' in f else 'eng';obs.append(o)
    for o in list(obs):
        if not len(o.data.polygons) or(re.search(SKIP,o.name) and not(r.get('keep') and re.search(r['keep'],o.name))) or(r.get('drop') and re.search(r['drop'],o.name)):obs.remove(o);bpy.data.objects.remove(o)
    seen=set()
    for o in list(obs): # one model has four copies of itself, one inside the other
        v=[q.co for q in o.data.vertices];key=(len(v),len(o.data.polygons),*[round(f(q[i] for q in v),2) for i in range(3) for f in(min,max)],round(sum(q.x+2*q.y+3*q.z for q in v),1))
        if key in seen:obs.remove(o);bpy.data.objects.remove(o)
        seen.add(key)
    for m in bpy.data.materials:m.name='old_'+m.name
    for o in obs: # a few models have a corner or two miles away
        far=[p.index for p in o.data.polygons if any(not o.data.vertices[i].co.length<90 for i in p.vertices)]
        if far:
            import bmesh;b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.faces[i] for i in far],context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');b.to_mesh(o.data);b.free()
    for o in obs:
        b=__import__('bmesh').new();b.from_mesh(o.data);l=[v for v in b.verts if not v.link_faces];__import__('bmesh').ops.delete(b,geom=l,context='VERTS');b.to_mesh(o.data);b.free()
    obs=[o for o in obs if len(o.data.polygons)]
    if r.get('turn'):[o.data.transform(Matrix.Rotation(math.radians(r['turn']),4,'Z')) for o in obs]
    rules=[(k,v) for k,v in r.get('roles',{}).items()]+RULES
    for o in obs:
        if not o.get('role') or o['role']=='part':o['role']=next((k for k,v in rules if re.search(v,o.name)),'fus')
        o['was']=o.get('was',o.name);o['part']=o.get('part','');o['until']=o.get('until','')
    # --- some models are all one piece, so sort their faces by where they are
    if r.get('sort'):
        import bmesh
        for o in list(obs):
            g={}
            for p in o.data.polygons:g.setdefault(r['sort'](o,p.center,p.normal,o.name) or o['role'],[]).append(p.index)
            if len(g)==1:o['role']=next(iter(g));continue
            for role,ix in g.items():
                n=o.copy();n.data=o.data.copy();SC.collection.objects.link(n);b=bmesh.new();b.from_mesh(n.data);s=set(ix);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[f for f in b.faces if f.index not in s],context='FACES');b.to_mesh(n.data);b.free();n['role']=role;obs.append(n)
            obs.remove(o);bpy.data.objects.remove(o)
        obs=[o for o in obs if o['role']!='x' or bpy.data.objects.remove(o)]
    if r.get('fix'):r['fix'](obs,K,Q)
    if r.get('blades'):
        for x,y,z,R,rr in r['hubs']:K.prop((x,y,z),R,r['blades'],role='prop',turn=.2,wide=r.get('wide',1),bend=r.get('bend',0));rr and K.lathe([(-2.7*rr,0),(-2.6*rr,.26*rr),(-2.0*rr,.58*rr),(-1.1*rr,.86*rr),(-.2*rr,1.0*rr),(.9*rr,1.03*rr)],(x,y,z),r.get('spin','b'),role='prop',sm=3)
    obs+= [o for o in K.OUT];K.OUT=[]
    if r.get('cull',1):cull(obs,r.get('gap',.004))
    if r.get('scale'):[o.data.transform(Matrix.Scale(r['scale'],4)) for o in obs]
    # --- the middle goes at the middle
    nx=[v.co.x for o in obs if o['role'] not in('prop',) and not o['part'] for v in o.data.vertices];lo,hi=min(nx),max(nx);mid=(lo+hi)/2
    wz=[v.co.z for o in obs if o['role']=='wheel' for v in o.data.vertices];gz=min(wz) if wz else min(v.co.z for o in obs for v in o.data.vertices);T=Matrix.Translation((-mid,0,-gz))
    for o in obs:o.data.transform(T)
    r['mid'],r['gz']=mid,gz;print(ID,'x',round(lo,2),round(hi,2),'gz',round(gz,2),{k:len(by0) for k in set(o['role'] for o in obs) for by0 in [[o for o in obs if o['role']==k]]})
    low=[o.name for o in obs if o['role'] not in('prop','wheel') and min(v.co.z for v in o.data.vertices)<-.04]
    if low:print(ID,'under the ground:',low[:12])
    by=lambda *k:[o for o in obs if o['role'] in k]
    # --- how big she is, and the line of her body
    body=Q.Probe(by('fus','fin') or obs);xs=np.linspace(lo-mid+.001,hi-mid-.001,90);hw=max(abs(v.co.y) for o in by('fus') for v in o.data.vertices) if by('fus') else 1;hw=min(hw,r.get('hw',99));top,bot=[],[]
    for x in xs:
        y=[abs(h) for h in(body.side(x,z,-1) for z in np.linspace(.05,max(v.co.z for o in obs for v in o.data.vertices),40)) if h is not None];w=min(hw,np.percentile(y,85)) if y else .1;q=w*.45;top.append(body.top(x,q));bot.append(body.bot(x,q))
    f=lambda a:np.interp(xs,[x for x,v in zip(xs,a) if v is not None],[v for v in a if v is not None]);semi=max(abs(v.co.y) for o in(by('wing') or obs) for v in o.data.vertices);H=max(v.co.z for o in obs if o['role']!='prop' for v in o.data.vertices)
    from scipy.ndimage import median_filter,gaussian_filter1d
    sm=lambda a:gaussian_filter1d(median_filter(f(a),7),3,mode='nearest')
    pf=lambda a:np.polyval(np.polyfit(xs[4:-6],f(a)[4:-6],r.get('smooth',3)),xs)
    geo=dict(ptop=pf(top),pbot=pf(bot),x0=lo-mid,len=hi-lo,xs=xs,top=sm(top),bot=sm(bot),semi=semi,H=H,dot=(hi-lo)/size*1.3,X=lambda x:x-mid,Z=lambda z:z-gz)
    # --- wheels, legs and the rest only need a plain colour
    for o in obs:
        k=o['role'];lum=None
        if o.data.materials and o.data.materials[0].name in K.KIND:continue
        if k in('metal','fan'):flat(o,['metal' if k=='metal' else 'fan'])
        if k in('wheel','gear','ex','lamp','glass','dark','prop'):
            c=facecol(o);l=c.mean(1);sat=c.max(1)-c.min(1)
            if k=='wheel':
                if np.ptp(l)<.08 or r.get('tyres'):
                    v=np.array([tuple(q.center) for q in o.data.polygons]);w=v.copy();im=np.abs(v[:,1])>1e9;ids=[]
                    for q in v:ids.append((round(q[0]/1.6),0 if abs(q[1])<.35 else 1 if q[1]>0 else -1))
                    rim=np.zeros(len(v),int)
                    for key in set(ids):
                        m=np.array([i==key for i in ids]);cx,cz=[(v[m][:,i].min()+v[m][:,i].max())/2 for i in(0,2)];d=np.hypot(v[m][:,0]-cx,v[m][:,2]-cz);rim[m]=d<.58*d.max()
                    flat(o,['tyre','rim'],rim)
                else:flat(o,['tyre','rim'],(l>.24).astype(int))
            elif k=='gear':flat(o,['leg','tyre'],((l<.13)&(np.mean(l<.13)<.7)).astype(int))
            elif k=='ex':flat(o,['burnt'])
            elif k=='lamp':flat(o,['lamp','red'],((c[:,0]>.5)&(c[:,1]<.35)).astype(int))
            elif k=='glass':flat(o,['glass'])
            elif k=='dark':flat(o,['dark'])
            else:flat(o,['blade','tip','chrome'],np.where(l>.55,2,0)*(sat<.25)+((sat>.45)&(l>.3)))
    if r.get('after'):r['after'](obs,K,geo)
    fv=np.array([tuple(v.co) for o in by('fin') for v in o.data.vertices]) if by('fin') else None;geo['finx']=float(np.percentile(fv[:,0],3)) if fv is not None else hi-mid-geo['len']*.12;fx=geo['finx'];geo['finb']=float(np.interp(fx,xs,geo['top']));geo['fw']=hw
    if r.get('finx') is not None:geo['finx']=r['finx']-mid
    if r.get('finb') is not None:geo['finb']=r['finb']-gz
    print(ID,'fin from',round(geo['finx']+mid,2),'up from',round(geo['finb']+gz,2),'length',round(geo['len'],2),'span',round(semi*2,2))
    # --- paint
    groups={};pr=PT.ROLE
    for o in obs:
        if o['role'] in pr and not(o.data.materials and o.data.materials[0].name in K.KIND):groups.setdefault((lambda i:i.name if i else '')(img_of(o.data.materials[0]) if o.data.materials and o.data.uv_layers and not r.get('project') else None),[]).append(o)
    skins=[];print(ID,'pictures',{k:len(v) for k,v in groups.items()})
    for gi,(name,l) in enumerate(sorted(groups.items(),key=lambda q:-sum(tri(o) for o in q[1]))):
        img=bpy.path.abspath(bpy.data.images[name].filepath) if name else None
        r['paint'].clean=r.get('clean',0);r['paint'].band=[(geo['X'](a),geo['X'](b),geo['Z'](c),geo['Z'](d)) for a,b,c,d in r.get('band',[])]
        if not name:PT.project(l,geo['len'],geo['H'],semi*2,hw)
        sz=(r.get('sizes') or[size]*9)[gi];out=f'{WORK}{ID}_{gi}';PT.paint(l,img,sz,geo,r['paint'],[(geo['X'](a),geo['X'](b),geo['Z'](c),geo['Z'](d)) for a,b,c,d in r.get('wipe',[])],out,r.get('dirt',.75));own=r['own'];N,Mk=[np.asarray(PT.Image.open(out+s)) for s in('_N.png','_M.png')];PT.Image.fromarray((PT.dye(N,Mk,*own)*255).astype('uint8')).save(out+'_C.png')
        m=K.mat('a').copy();m.name=f'skin{gi}';n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(out+'_C.png');m.node_tree.links.new(n.outputs['Color'],m.node_tree.nodes['Principled BSDF'].inputs['Base Color']);skins.append(sz)
        for k,v in r.get('skin',{}).items():m.node_tree.nodes['Principled BSDF'].inputs[k].default_value=v
        for o in l:o.data.materials.clear();o.data.materials.append(m);o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
    for k,h in(('a',r['own'][0]),('b',r['own'][1])):K.mat(k).node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*K.lin(h),1)
    # --- lighter on phones
    n=sum(map(tri,obs));cap=r.get('tris',16000)
    small=[o for o in obs if o['role'] in('wheel','gear','lamp','ex','prop','dark','metal') and tri(o)>120];k=r.get('thin',.4)
    for o in small:thin(o,k)
    m=sum(map(tri,obs))
    if m>cap:
        big=[o for o in obs if o not in small and tri(o)>200];s=sum(map(tri,big));q=max(.25,1-(m-cap)/s)
        for o in big:thin(o,q)
    print(ID,'triangles',n,'then',sum(map(tri,obs)))
    # --- the five parts
    for k,rx in r.get('asparts',{}).items(): # some models already carry a part we want
        for o in obs:
            if re.search(rx,o.get('was','')):o['part']=k;o['role']='part'
    P=lambda *k:Q.Probe(by(*k));wing=by('wing');tip=None
    if wing:
        v=np.array([tuple(q.co) for o in wing for q in o.data.vertices]);yy=v[:,1].max();e=v[v[:,1]>yy*.93];c=v[(v[:,1]>yy*.90)];tip=dict(x=float(c[:,0].min()),y=float(yy),z=float(c[c[:,0]<c[:,0].min()+.6*(np.ptp(c[:,0])+.01)][:,2].mean()),c=float(np.ptp(c[:,0])))
        if r.get('tip'):tip.update(r['tip'])
    ctx=PT.Place();ctx.X=lambda x:x-mid;ctx.Z=lambda z:z-gz;ctx.obs,ctx.by,ctx.P,ctx.K,ctx.Q,ctx.tip,ctx.geo,ctx.r,ctx.mid,ctx.gz=obs,by,P,K,Q,tip,geo,r,mid,gz;ctx.x0,ctx.x1=lo,hi;ctx.fus=Q.Probe(by('fus','fin','eng') if r.get('single',1) else by('fus','fin'));ctx.wing=Q.Probe(wing) if wing else None;ctx.nac=Q.Probe(by('eng')) if by('eng') else None
    K.OUT=[];spun=[];kp=K.prop # where each propeller turns, for the side view
    def prop(at,R,n,*l,**q):
        if q.get('part')=='p':spun.append([*map(float,at),float(R),n])
        return kp(at,R,n,*l,**q)
    K.prop=prop
    try:r['parts'](ctx)
    finally:K.prop=kp
    new=list(K.OUT)
    # anything left on the plane until a part goes on
    if r.get('until'):
        for k,rx in r['until'].items():
            for o in obs:
                if re.search(rx,o.get('was','')):o['until']=k
    if r.get('carbon',1) and r.get('kind') in('t','j','s'):
        for o in wing:o['until']='c';Q.copy(o,'c',mat=K.mat('carbon'))['role']='wing2'
        new+=[o for o in K.OUT if o not in new]
    # --- sit her on her wheels
    al=obs+new
    if r.get('pitch')=='tail':
        w=np.array([tuple(v.co) for o in obs if o['role']=='wheel' for v in o.data.vertices]);cut=(w[:,0].min()+w[:,0].max())/2;f,b=w[w[:,0]<cut],w[w[:,0]>=cut];r['pitch']=math.degrees(math.atan2(b[:,2].min()-f[:,2].min(),b[b[:,2].argmin(),0]-f[f[:,2].argmin(),0]));print(ID,'sits nose up',round(r['pitch'],1))
    SC['pitch']=float(r.get('pitch') or 0)
    if r.get('pitch'):
        M=Matrix.Rotation(math.radians(r['pitch']),4,'Y')
        for o in al:o.data.transform(M)
        gz2=min(v.co.z for o in obs if o['role']=='wheel' for v in o.data.vertices);[o.data.transform(Matrix.Translation((0,0,-gz2))) for o in al]
        spun=[[*(Matrix.Translation((0,0,-gz2))@M@Vector(h[:3])),*h[3:]] for h in spun]
    for o in al:
        o.name=f"{o['part'] or '_'}|{o['until'] or '_'}|{o['role']}"
    SC['hubs']=json.dumps(spun);SC['id']=ID;SC['mid']=mid;SC['gz']=gz;SC['skins']=skins;SC['own']=list(r['own']);print(ID,'part triangles',sum(map(tri,new)),{p:sum(tri(o) for o in new if o['part']==p) for p in 'eptch'})
    bpy.ops.wm.save_as_mainfile(filepath=WORK+ID+'.blend',compress=True)
    print(ID,'built in',round(time.time()-t0,1))
    if quick:look(ID,al,r)
    print(ID,'took',round(time.time()-t0,1))
def carbon():
    m=K.mat('carbon')
    if any(n.type=='TEX_IMAGE' for n in m.node_tree.nodes):return
    f=WORK+'carbon.png'
    if not os.path.exists(f):
        im=PT.Image.new('RGB',(64,64))
        for y in range(64):
            for x in range(64):u,v=x//8,y//8;up=((u-v)%4)<2;t=(x%8 if up else y%8)/7;k=int((50 if up else 32)+16*math.sin(t*math.pi));im.putpixel((x,y),(k,k+2,k+7))
        im.save(f)
    nt=m.node_tree;n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(f);g=nt.nodes.new('ShaderNodeNewGeometry');mp=nt.nodes.new('ShaderNodeMapping');nt.links.new(g.outputs['Position'],mp.inputs[0]);nt.links.new(mp.outputs[0],n.inputs[0]);nt.links.new(n.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']);s=1.6*8.3/max(8,bpy.context.scene.get('len',12))*2;mp.inputs['Scale'].default_value=(s,s,1);nt.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.2
def look(ID,al,r):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.use_denoising=True;s.render.threads_mode='FIXED';s.render.threads=int(os.environ.get('T','1'));s.view_settings.view_transform='Standard';s.cycles.max_bounces=4;s.cycles.transparent_max_bounces=6
    s.world=bpy.data.worlds.new('w');s.world.use_nodes=True;g=s.world.node_tree.nodes['Background'];g.inputs[0].default_value=(.62,.7,.8,1);g.inputs[1].default_value=.8
    l=bpy.data.lights.new('sun','SUN');l.energy=2.6;L=bpy.data.objects.new('sun',l);L.rotation_euler=(math.radians(40),0,math.radians(-35));s.collection.objects.link(L);bpy.context.view_layer.update()
    base=[o for o in al if o['part']==''];v=np.array([tuple(o.matrix_world@Vector(c)) for o in base for c in o.bound_box]);a,b=v.min(0),v.max(0);s['len']=float((b-a)[0]);carbon();c=Vector((a+b)/2);rr=float(np.linalg.norm(b-a));cam=bpy.data.cameras.new('c');s['mid']=r['mid'];s['gz']=r['gz'];C=bpy.data.objects.new('c',cam);s.collection.objects.link(C);s.camera=C;cam.clip_end=1e4;W,H=620,384;fs=[]
    for n,yaw,pit,ps,zoom in(('a',40,10,'',1),('b',40,10,'eptch',1),('c',90,0,'eptch',0),('d',215,28,'eptch',1),('e',90,0,'',0),('f',20,-6,'eptch',.62)):
        for o in al:o.hide_render=(o['part']!='' and o['part'] not in ps) or(o['until']!='' and o['until'] in ps)
        y,p=math.radians(yaw),math.radians(pit);d=Vector((-math.cos(p)*math.cos(y),-math.cos(p)*math.sin(y),math.sin(p)));C.location=c+d*rr*2.4;C.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();s.render.resolution_x,s.render.resolution_y=W,H
        if zoom:cam.type='PERSP';cam.lens=80/zoom
        else:cam.type='ORTHO';cam.ortho_scale=max((b-a)[0]*1.12,(b-a)[2]*1.2*W/H)
        f=f'{WORK}look/{ID}_{n}.png';s.render.filepath=f;bpy.ops.render.render(write_still=True);fs.append(f)
    im=PT.Image.new('RGB',(W*3,H*2))
    for i,f in enumerate(fs):im.paste(PT.Image.open(f).convert('RGB'),(i%3*W,i//3*H));os.remove(f)
    im.save(f'{WORK}look/{ID}.jpg',quality=88)
if __name__=='__main__':
    import recipes
    for i in sys.argv[1:]:build(i,recipes.R[i],size=int(os.environ.get('SIZE','2048')),quick=not os.environ.get('NOLOOK'))
