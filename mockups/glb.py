"""Saves a plane as a small .glb for the browser: one mesh for each part and material. python glb.py PLANE WORK_FOLDER"""
import bpy,sys,os
from collections import defaultdict
ID,S=sys.argv[-2],sys.argv[-1].rstrip('/')+'/';bpy.ops.wm.open_mainfile(filepath=S+ID+'.blend')
for im in bpy.data.images:
    if im.size[0]>2048 or im.size[0]==2048 and ID!='b737':
        k=1024/im.size[0] if ID!='b737' else .75;im.scale(int(im.size[0]*k),int(im.size[1]*k))
G=defaultdict(list)
for o in[o for o in bpy.data.objects if o.type=='MESH']:
    for u in list(o.data.uv_layers)[1:]:o.data.uv_layers.remove(u)
    if not o.data.uv_layers:o.data.uv_layers.new(name='UVMap')
    o.data.uv_layers[0].name='UVMap';G[(o['part'],o['until'])].append(o)
for(p,u),l in G.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:o.select_set(True)
    bpy.context.view_layer.objects.active=l[0];bpy.ops.object.join();l[0].name=f"{p or 'x'}_{u or 'x'}"
bpy.ops.export_scene.gltf(filepath=S+ID+'.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_yup=True,export_extras=False,export_animations=False)
print(ID,os.path.getsize(S+ID+'.glb')//1024,'KB')
