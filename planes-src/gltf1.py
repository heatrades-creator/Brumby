"""Reads one of Flightradar24's old .glb files (glTF 1.0) into Blender: x aft, y to the right, z up."""
import json,struct,os,bpy,numpy as np
from mathutils import Matrix
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(path,tmp,skip=lambda n:False):
    b=open(path,'rb').read();_,_,_,cl,_=struct.unpack('<4sIIII',b[:20]);j=json.loads(b[20:20+cl]);body=b[20+cl:];name=os.path.basename(path)[:-4];out=[];os.makedirs(tmp,exist_ok=True)
    def bv(k):v=j['bufferViews'][k];return body[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    def acc(k):
        a=j['accessors'][k];d=np.dtype(T[a['componentType']]);n=N[a['type']];r=bv(a['bufferView']);st=a.get('byteStride') or d.itemsize*n;o=a.get('byteOffset',0)
        if st==d.itemsize*n:return np.frombuffer(r,d,a['count']*n,o).reshape(-1,n)
        return np.stack([np.frombuffer(r,d,n,o+i*st) for i in range(a['count'])])
    mats={}
    def mat(k):
        if k in mats:return mats[k]
        m=j['materials'][k];v=m.get('values',{});M=bpy.data.materials.new(k);M.use_nodes=True;s=M.node_tree.nodes['Principled BSDF'];d=v.get('diffuse',[.8,.8,.8,1]);M['tex']='';M['rgb']=(1,1,1);s.inputs['Roughness'].default_value=.4
        if isinstance(d,str):
            i=j['images'][j['textures'][d]['source']];e=i['extensions']['KHR_binary_glTF'];f=f"{tmp}/{name}_{j['textures'][d]['source']}.{e['mimeType'].split('/')[1]}";open(f,'wb').write(bv(e['bufferView']));n=M.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(f,check_existing=True);M.node_tree.links.new(n.outputs['Color'],s.inputs['Base Color']);M['tex']=j['textures'][d]['source']
        else:s.inputs['Base Color'].default_value=(*d[:3],1);M['rgb']=d[:3];M['trans']=1-v.get('transparency',1)
        mats[k]=M;return M
    def node(k,W):
        n=j['nodes'][k];X=W@(Matrix([n['matrix'][i::4] for i in range(4)]) if 'matrix' in n else Matrix.Identity(4))
        for mk in n.get('meshes',[]):
            if skip(n.get('name',k)):continue
            for q,p in enumerate(j['meshes'][mk]['primitives']):
                if p.get('mode',4)!=4:continue
                pos=acc(p['attributes']['POSITION']);ix=acc(p['indices']);ix=ix[:len(ix)//3*3].reshape(-1,3);me=bpy.data.meshes.new(f"{n.get('name',k)}");me.from_pydata(pos.tolist(),[],ix.tolist())
                uv=p['attributes'].get('TEXCOORD_0')
                if uv:
                    u=acc(uv);l=me.uv_layers.new(name='UVMap');v=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',v);l.data.foreach_set('uv',np.stack([u[v,0],1-u[v,1]],-1).astype('f4').ravel())
                me.materials.append(mat(p['material']));me.transform(X);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.validate();o=bpy.data.objects.new(n.get('name',k)+(f'.p{q}' if q else ''),me);bpy.context.scene.collection.objects.link(o);out.append(o)
        for c in n.get('children',[]):node(c,X)
    for k in j['scenes'][j['scene']]['nodes']:node(k,Matrix.Identity(4))
    for o in out:o.data.transform(Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))))
    # weld, or it can't be smoothed
    import bmesh,math
    for o in out:
        m=bmesh.new();m.from_mesh(o.data);bmesh.ops.remove_doubles(m,verts=m.verts,dist=1e-4);m.to_mesh(o.data);m.free();o.data.set_sharp_from_angle(angle=math.radians(40))
    return out
