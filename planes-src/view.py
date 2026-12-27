"""view.py OUT ID:yaw:pitch:parts:zoom:cx:cz ... close looks at saved planes, stuck together"""
import bpy,sys,math,os,numpy as np
from mathutils import Vector
from PIL import Image,ImageDraw
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('tmp',exist_ok=True);W,H=930,560;ims=[]
def one(a):
    p=a.split(':')+['']*7;ID,yaw,pit,ps,zoom,cx,cz=p[0],float(p[1]),float(p[2]),p[3],float(p[4] or 1),p[5],p[6];bpy.ops.wm.open_mainfile(filepath=f'work/{ID}.blend');s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=6;s.cycles.use_denoising=True;s.render.threads_mode='FIXED';s.render.threads=1;s.view_settings.view_transform='Standard';s.cycles.max_bounces=4;s.cycles.transparent_max_bounces=6;s.world=bpy.data.worlds.new('w');s.world.use_nodes=True;g=s.world.node_tree.nodes['Background'];g.inputs[0].default_value=(.62,.7,.8,1);g.inputs[1].default_value=.8;l=bpy.data.lights.new('sun','SUN');l.energy=2.2;L=bpy.data.objects.new('sun',l);L.rotation_euler=(math.radians(40),0,math.radians(-35));s.collection.objects.link(L)
    al=[o for o in s.objects if o.type=='MESH'];base=[o for o in al if o['part']==''];v=np.array([tuple(o.matrix_world@Vector(c)) for o in base for c in o.bound_box]);A,B=v.min(0),v.max(0);c=Vector((A+B)/2);r=float(np.linalg.norm(B-A));cam=bpy.data.cameras.new('c');C=bpy.data.objects.new('c',cam);s.collection.objects.link(C);s.camera=C;cam.clip_end=1e4;cam.lens=80*zoom
    if cx:c.x=A[0]+float(cx)*(B[0]-A[0])
    if cz:c.z=A[2]+float(cz)*(B[2]-A[2])
    for o in al:o.hide_render=(o['part']!='' and o['part'] not in ps) or(o['until']!='' and o['until'] in ps)
    y,q=math.radians(yaw),math.radians(pit);d=Vector((-math.cos(q)*math.cos(y),-math.cos(q)*math.sin(y),math.sin(q)));C.location=c+d*r*2.4;C.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();s.render.resolution_x,s.render.resolution_y=W,H;f=f'tmp/v{os.getpid()}.png';s.render.filepath=os.path.abspath(f);bpy.ops.render.render(write_still=True);im=Image.open(f).convert('RGB');ImageDraw.Draw(im).text((5,5),a,fill='red');return im
if len(sys.argv)>2 and sys.argv[1]=='-':one(sys.argv[2]).save(sys.argv[3])
else:
    import subprocess;a=sys.argv[2:];ps=[]
    for i,q in enumerate(a):
        ps.append(subprocess.Popen([sys.executable,__file__,'-',q,f'tmp/w{i}.png'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL))
        if len(ps)>=4:ps.pop(0).wait()
    [p.wait() for p in ps];n=2;R=(len(a)+1)//2;o=Image.new('RGB',(W*n,H*R))
    for i in range(len(a)):
        try:o.paste(Image.open(f'tmp/w{i}.png'),(W*(i%n),H*(i//n)))
        except Exception as e:print(a[i],e)
    o.save(sys.argv[1],quality=86)
