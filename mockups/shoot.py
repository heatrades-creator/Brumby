"""Takes the pictures. python shoot.py PLANE LOOK WORK_FOLDER [SETS]. LOOK is photo, side or hero (the last two are flat passes that ink.py turns into drawings).
   SETS is which parts to fit in each picture, like _,e,p,ep. The first one is the bare plane."""
import sys,math,os,bpy,random
ID,LOOK,S,SETS=sys.argv[-4],sys.argv[-3],sys.argv[-2].rstrip('/')+'/',sys.argv[-1].split(',')
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=S+ID+'.blend');C=bpy.context;SC=C.scene;OB=[o for o in bpy.data.objects if o.type=='MESH'];SC.render.engine='CYCLES';cy=SC.cycles;cy.use_denoising=True;cy.max_bounces=6
#        yaw, pitch, lens, how far, look at (along, up)
CAM={'c172':(36,5,70,24,(.1,1.45)),'spitfire':(38,6.5,70,22.5,(0,1.75)),'b737':(42,11,70,80,(.6,4.2))}[ID];BIG={'b737':4.2}.get(ID,1)
def cam(yaw,pit,lens,dist,at,ortho=0):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);SC.collection.objects.link(o);SC.camera=o;y,p=math.radians(yaw),math.radians(pit);d=Vector((-math.cos(p)*math.cos(y),-math.cos(p)*math.sin(y),math.sin(p)));t=Vector((at[0],0,at[1]));o.location=t+d*dist;o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();c.lens=lens;c.clip_end=9000
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    return o
def sun(e,rot,angle,col=(1,1,1)):
    l=bpy.data.lights.new('s','SUN');l.energy=e;l.angle=math.radians(angle);l.color=col;o=bpy.data.objects.new('s',l);o.rotation_euler=[math.radians(v) for v in rot];SC.collection.objects.link(o);return o
W=bpy.data.worlds.new('w');SC.world=W;W.use_nodes=True;N=W.node_tree;bg=N.nodes['Background']
if LOOK=='photo':
    # late sun on a red dirt strip
    SC.render.resolution_x,SC.render.resolution_y=1400,860;cy.samples=int(os.environ.get("SPP",110));cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03;SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=.15
    g=N.nodes.new('ShaderNodeTexCoord');s=N.nodes.new('ShaderNodeSeparateXYZ');r=N.nodes.new('ShaderNodeValToRGB');N.links.new(g.outputs['Generated'],s.inputs[0]);N.links.new(s.outputs['Z'],r.inputs[0]);N.links.new(r.outputs[0],bg.inputs[0]);e=r.color_ramp.elements;e[0].position=0;e[0].color=(1,.46,.2,1);e[1].position=1;e[1].color=(.07,.17,.42,1)
    for p,c in((.05,(1,.6,.32,1)),(.16,(.82,.62,.5,1)),(.4,(.22,.36,.62,1))):q=e.new(p);q.color=c
    bg.inputs[1].default_value=.95;sun(4.6,(66,0,-62),.8,(1,.8,.58))
    m=bpy.data.materials.new('dirt');m.use_nodes=True;T=m.node_tree;b=T.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.95;co=T.nodes.new('ShaderNodeTexCoord');ma=T.nodes.new('ShaderNodeMapping');ma.inputs['Scale'].default_value=(.5/BIG,.8/BIG,1);T.links.new(co.outputs['Object'],ma.inputs[0])
    def noise(sc,src=ma,d=8):n=T.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=d;T.links.new(src.outputs[0] if src is ma else co.outputs['Object'],n.inputs['Vector']);return n
    a,f=noise(.55),noise(9/BIG,co);rp=T.nodes.new('ShaderNodeValToRGB');el=rp.color_ramp.elements;el[0].position=.3;el[0].color=(.28,.075,.03,1);el[1].position=.72;el[1].color=(.46,.155,.065,1);mx=T.nodes.new('ShaderNodeMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=.45;T.links.new(f.outputs[0],mx.inputs[0]);T.links.new(a.outputs[0],mx.inputs[2]);sb=T.nodes.new('ShaderNodeMath');sb.operation='SUBTRACT';sb.inputs[1].default_value=.22;T.links.new(mx.outputs[0],sb.inputs[0]);T.links.new(sb.outputs[0],rp.inputs[0]);T.links.new(rp.outputs[0],b.inputs['Base Color']);bu=T.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.5;bu.inputs['Distance'].default_value=.05*BIG;T.links.new(f.outputs[0],bu.inputs['Height']);T.links.new(bu.outputs[0],b.inputs['Normal'])
    bpy.ops.mesh.primitive_plane_add(size=6000);bpy.context.object.data.materials.append(m)
    random.seed(7);hm=bpy.data.materials.new('hill');hm.use_nodes=True;hb=hm.node_tree.nodes['Principled BSDF'];hb.inputs['Base Color'].default_value=(.2,.07,.07,1);hb.inputs['Roughness'].default_value=1;hb.inputs['Emission Color'].default_value=(.62,.27,.2,1);hb.inputs['Emission Strength'].default_value=.42
    for ring,h,n in((2300,85,300),(1500,34,300)): # a line of low ranges
        v,fc=[],[]
        ph=[random.random()*9 for _ in range(6)]
        for i in range(n+1):
            t=i/n*math.pi*2;y=h*max(.12,.55+.45*math.sin(t*5+ph[0])*math.sin(t*3+ph[1])+.16*math.sin(t*23+ph[2])+.07*math.sin(t*61+ph[3]));v+=[(math.cos(t)*ring,math.sin(t)*ring,-2),(math.cos(t)*(ring+h),math.sin(t)*(ring+h),y)]
        for i in range(n):fc.append((2*i,2*i+2,2*i+3,2*i+1))
        me=bpy.data.meshes.new('h');me.from_pydata(v,[],fc);me.materials.append(hm);SC.collection.objects.link(bpy.data.objects.new('h',me))
    c=cam(*CAM);c.data.dof.use_dof=True;c.data.dof.focus_distance=CAM[3]-2*BIG;c.data.dof.aperture_fstop=5.6/BIG
else:
    SC.render.film_transparent=True;cy.samples=int(os.environ.get("SPP",20));SC.view_settings.view_transform='Raw';bg.inputs[0].default_value=(.75,.85,1,1);bg.inputs[1].default_value=.75;vl=SC.view_layers[0]
    for k in('use_pass_normal','use_pass_z','use_pass_diffuse_color','use_pass_diffuse_direct','use_pass_glossy_color','use_pass_object_index','use_pass_glossy_direct','use_pass_glossy_indirect','use_pass_diffuse_indirect'):setattr(vl,k,True)
    for i,o in enumerate(OB):o.pass_index=i+1+(200 if o['part'] else 0)
    im=SC.render.image_settings
    try:im.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    im.file_format='OPEN_EXR_MULTILAYER';im.color_depth='16'
    if LOOK=='side':
        ln={'c172':8.3,'spitfire':9.5,'b737':39.6}[ID];SC.render.resolution_x,SC.render.resolution_y=2600,1240;hh={'c172':1.42,'spitfire':1.98,'b737':5.9}[ID];cam(90,0,50,100,(0,hh),ln*1.09);sun(3.2,(38,0,-28),2)
    else:SC.render.resolution_x,SC.render.resolution_y=2000,1240;y,p,l,d,a=CAM;cam(y+2,p+5,l,d*1.0,a);sun(4,(52,0,-70),1);bpy.ops.mesh.primitive_plane_add(size=900);SHADE=bpy.context.object;SHADE.is_shadow_catcher=True;SHADE.pass_index=0
for s in SETS:
    fit='' if s=='_' else s
    for o in OB:o.hide_render=(o['part']!='' and o['part'] not in fit) or (o['until']!='' and o['until'] in fit) or 'xray' in o.name
    SC.render.filepath=f'{S}out/{ID}_{LOOK}_{s}'+('.png' if LOOK=='photo' else '.exr');bpy.ops.render.render(write_still=True)
if ID=='b737' and SETS[0]=='_': # the tanks on their own, to lay over the skin
    for o in OB:o.hide_render='xray' not in o.name
    for o in bpy.data.objects:
        if o.type=='MESH' and o not in OB:o.hide_render=True
    SC.render.film_transparent=True;SC.render.filepath=f'{S}out/{ID}_{LOOK}_x'+('.png' if LOOK=='photo' else '.exr');cy.samples=16;SC.render.image_settings.color_mode='RGBA' if LOOK=='photo' else SC.render.image_settings.color_mode;bpy.ops.render.render(write_still=True)
