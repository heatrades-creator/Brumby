"""Puts a test plane together in Blender from the FlightGear model and our own parts, and saves it as a .blend and a .glb.
   python build.py PLANE WORK_FOLDER. The work folder holds the downloaded models (fg/dl), parts.json from parts.js and the paint (tx)."""
import sys,os,json,math,bpy
ID,S=sys.argv[-2],sys.argv[-1].rstrip('/')+'/'
import ac3d
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True);SC=bpy.context.scene;D=S+'fg/dl/';OB=[]
def mat(name,rgb,rough=.4,metal=0,coat=0,alpha=1,img=None,emit=0):
    if name in bpy.data.materials:return bpy.data.materials[name]
    M=bpy.data.materials.new(name);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];c=[int(rgb[i:i+2],16)/255 for i in(1,3,5)];c=[v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c]
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.08;b.inputs['Alpha'].default_value=alpha
    if emit:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emit
    if img:n=M.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(img,check_existing=True);M.node_tree.links.new(n.outputs['Color'],b.inputs['Base Color'])
    return M
KIND={'paint':('#1b3472',.28,0,.7),'accent':('#d9482b',.28,0,.7),'white':('#f4efe4',.3,0,.7),'chrome':('#dfe3e8',.12,1),'metal':('#a9afb8',.34,1),'burnt':('#8d7a6b',.38,1),'dark':('#12131a',.6),'blade':('#1a1c22',.35,0,.3),'tip':('#ffc25a',.4),'camo':('#56636e',.55),'sky':('#8f9a9e',.55),'grey':('#c4c8cd',.35,0,.4),'fan':('#7d858f',.3,1),'spinner':('#20232b',.3,0,.4),'inner':('#b9b48f',.7),'hold':('#23252d',.9),'crate':('#c7ccd2',.45,.6),
 'xray':('#ffb648',.5,0,0,.55,None,1.2),'xrayband':('#fff0c8',.5,0,0,.9,None,1.6),'t':('#17181d',.8),'m':('#a9afb8',.34,1),'k':('#1a1c22',.5)}
kind=lambda k:mat(k,*KIND[k])
def tag(obs,part='',until=''):
    for o in obs:o['part']=part;o['until']=until;OB.append(o)
    return obs
def move(obs,x=0,y=0,z=0,rot=None):
    for o in obs:o.data.transform(Matrix.Translation((x,y,z)) if rot is None else rot)
def recolour(obs,M):
    for o in obs:o.data.materials.clear();o.data.materials.append(M);[setattr(p,'material_index',0) for p in o.data.polygons]
def ours():
    for i,g in enumerate(json.load(open(S+'parts.json'))[ID]):
        p,n,ix=g['pos'],g['nrm'],g['idx'];me=bpy.data.meshes.new(g['mat']);v=[(-p[k],p[k+2],p[k+1]) for k in range(0,len(p),3)];f=[(ix[k],ix[k+1],ix[k+2]) for k in range(0,len(ix),3) if len({v[ix[k]],v[ix[k+1]],v[ix[k+2]]})==3]
        me.from_pydata(v,[],f);me.polygons.foreach_set('use_smooth',[True]*len(f));me.normals_split_custom_set_from_vertices([(-n[k],n[k+2],n[k+1]) for k in range(0,len(n),3)]);me.materials.append(kind(g['mat']));o=bpy.data.objects.new(f"{g['part'] or 'x'}_{g['mat']}_{i}",me);SC.collection.objects.link(o);tag([o],g['part'],g['not'])
def principled(o,**k):
    for m in o.data.materials:
        b=m.node_tree.nodes['Principled BSDF']
        for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
def unalpha(M):
    for l in list(M.node_tree.links):
        if l.to_socket.name=='Alpha':M.node_tree.links.remove(l)
    M.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=1
glass=mat('glass','#16222c',.05,0,0,.86)

if ID=='c172':
    bad=('HotSpot','Hotspot','GROUP_','interior','interiour','Seat','carpet','glovebox','panel','Panel','handle','light','courtesy','blocker','Fast','Plane','Off','radiator','cable','DomeS','TieDown')
    o=ac3d.load(D+'c172p/Models/c172-common.ac',skip=lambda n:any(b in n for b in bad),tex={f'{k}.png':f'../../../../tx/c172_{k}.png' for k in('fuselage','tail','wing')})
    for m in bpy.data.materials:
        if m.get('tex'):unalpha(m)
        if m.get('tex')and m['tex'].split('.')[0] in('fuselage','tail','wing'):b=m.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.3;b.inputs['Coat Weight'].default_value=.6;b.inputs['Coat Roughness'].default_value=.08
    recolour([x for x in o if x.name.startswith(('glas','leftwindow','rightwindow'))],glass)
    tag([x for x in o if x.name in('Propeller','Spinner')],until='p');recolour([x for x in o if x.name=='Spinner'],kind('blade'));tag([x for x in o if x.name not in('Propeller','Spinner')]);ours()
if ID=='spitfire':
    M=D+'spitfireIX/Models/';o=ac3d.load(M+'spitfire9.ac',skip=lambda n:n.startswith(('lftip','exttip','wheel14')))
    for m in bpy.data.materials:
        if m.get('tex'):unalpha(m);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.52
    recolour([x for x in o if 'glass' in x.name],glass)
    for s,l in((-1,'L'),(1,'R')): # the wheels, folded down the way the simulator does it
        c=Vector((3.085,s*.713,-.63));a=Vector((3.133-3.042,s*(.580-.606),-.647+.6228)).normalized();sg=1 if s<0 else -1
        move([x for x in o if x.name in(f'gear.{l}',f'wheel.{l}',f'wheel1.{l}')],rot=Matrix.Translation(c)@Matrix.Rotation(math.radians(sg*95),4,a)@Matrix.Translation(-c))
    old=ac3d.load(M+'Propeller/propeller.ac',texdir=M);move(old,.80,0,.125);new=ac3d.load(M+'Propeller/5propeller.ac',texdir=M);move(new,.86,0,.125);recolour(old+new,kind('blade'))
    tag(old,until='p');tag(new,'p');cool=[x for x in o if x.name.startswith('cool')];tag(cool,until='c');tag([x for x in o if x not in cool])
    t=ac3d.load(M+'stores/90gal.ac');move(t,3.1373,0,-.779);recolour(t,kind('metal'));tag(t,'t')
    wood=mat('wood','#4a2c17',.55)
    for s in(-1,1):
        p=ac3d.load(M+'stores/wingpylon.ac');move(p,3.197,s*2.0216,-.5928);recolour(p,kind('sky'));k=ac3d.load(M+'stores/modXXX.ac');move(k,3.21,s*2,-.957);recolour([x for x in k if x.name.startswith('barrel1')],wood);recolour([x for x in k if not x.name.startswith('barrel1')],wood);tag(p+k,'h')
    ours()
if ID=='b737':
    o=[]
    for f in('737-800','LWing','RWing','HorzStab','VertStab','winglet','nosegear'):o+=ac3d.load(D+f'737NG/Models/{f}.ac',skip=lambda n:n.startswith('windows') and n!='windows')
    skin=mat('skin','#ffffff',.26,0,.8,1,S+'tx/b737_side.png');SK=('fuselage','door','dorr','Eexit','cargodoor','vstab','rudder','apuexht','collar');grey=kind('grey');white=kind('white')
    for x in o:
        n=x.name
        if n.startswith(SK) and not n.startswith('fuselage.001'):
            recolour([x],skin);uv=x.data.uv_layers[0].data
            for p in x.data.polygons:
                star=p.center.y>0
                for li in p.loop_indices:c=x.data.vertices[x.data.loops[li].vertex_index].co;uv[li].uv=((c.x+20.3)/41,((c.z+1.8)/(41*1200/4096)+star)/2)
        elif n=='windows':recolour([x],glass)
        elif 'tyre' in n:recolour([x],kind('t'))
        elif any(k in n for k in('rim','strut','link','axle','steer','Circle')):recolour([x],kind('metal'))
        elif n.startswith(('engnose.001','No2engfancase','lreverserib_1','No2reverser_1','No2reverser','lreverserib','lhwinglet','rhwinglet')) and not n.endswith('_0'):recolour([x],white)
        elif n in('engnose','engnose.003') or n.startswith('slat') or 'ble' in n:recolour([x],kind('chrome') if n.startswith('eng') else mat('slat','#d5d9de',.3,.8))
        elif n.startswith(('fan',)):recolour([x],kind('dark') if not n.startswith('fairing') else grey)
        elif n.startswith(('engcore','tailpipe')):recolour([x],kind('burnt'))
        elif n.startswith('ductinner') or 'ww' in n:recolour([x],kind('dark'))
        else:recolour([x],grey)
    eng=[x for x in o if x.name.startswith(('engnose','No2','lreverserib','ductinner','fan','engcore','tailpipe','rhnacascoop')) and not x.name.startswith('fairing')];wl=[x for x in o if 'winglet' in x.name]
    wing=[x for x in o if x.name.startswith(('obwing','winginbd','panelupperob','panel1upper','rhpanel1upper','spoiler','lowerpanel','rhlowerpanel'))];tag(eng,until='e');tag(wl,'p');recolour(wl,kind('accent'));tag(wing,until='c')
    from PIL import Image
    im=Image.new('RGB',(64,64))
    for y in range(64):
        for x in range(64):u,v=x//8,y//8;up=((u-v)%4)<2;t=(x%8 if up else y%8)/7;k=int((46 if up else 30)+16*math.sin(t*math.pi));im.putpixel((x,y),(k,k+2,k+7))
    im.save(S+'tx/carbon.png');carbon=mat('carbon','#ffffff',.7,0,0,1,S+'tx/carbon.png');carbon.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.12 # satin, or it only shows the sky
    for w in wing:
        c=w.copy();c.data=w.data.copy();SC.collection.objects.link(c);recolour([c],carbon);tag([c],'c')
        for l in c.data.loops:q=c.data.vertices[l.vertex_index].co;c.data.uv_layers[0].data[l.index].uv=(q.x*1.6,q.y*1.6)
    tag([x for x in o if x not in eng and x not in wl and x not in wing]);ours()

# stand her on the ground
bpy.context.view_layer.update();pitch={'spitfire':-11.6,'b737':-1.0}.get(ID,0)
for x in OB:x.data.transform(Matrix.Rotation(math.radians(pitch),4,'Y'))
low=min(v.co.z for x in OB if 'heel' in x.name or 'tyre' in x.name for v in x.data.vertices);xs=[v.co.x for x in OB if not x['part'] for v in x.data.vertices];mid=(min(xs)+max(xs))/2
for x in OB:x.data.transform(Matrix.Translation((-mid,0,-low)));x.name=f"{x['part'] or '_'}|{x['until'] or '_'}|{x.name}"
print(ID,'long',max(xs)-min(xs),'faces',sum(len(x.data.polygons) for x in OB))
bpy.ops.wm.save_as_mainfile(filepath=S+ID+'.blend')
