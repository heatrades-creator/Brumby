import bpy,os,shlex,math
def load(path,texdir=None,skip=lambda n:False,only=None,coll=None,tex=None):
    """Reads an AC3D file into Blender: x aft, y to the right, z up."""
    texdir=texdir or os.path.dirname(path); L=open(path,encoding='latin1').read().split('\n'); mats=[];out=[];i=1;cache={}
    def mat(m,t):
        k=(m,t)
        if k in cache:return cache[k]
        d=mats[m];M=bpy.data.materials.new(os.path.basename(t or d['name'] or 'mat'));M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[c**2.2 for c in d['rgb']],1);b.inputs['Roughness'].default_value=.4
        M['rgb']=d['rgb'];M['trans']=d['trans'];M['tex']=t or ''
        if d['trans']>0:b.inputs['Alpha'].default_value=1-d['trans']
        if t:
            p=os.path.join(texdir,(tex or {}).get(os.path.basename(t),os.path.basename(t)))
            if os.path.exists(p):
                n=M.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(p,check_existing=True);M.node_tree.links.new(n.outputs['Color'],b.inputs['Base Color']);M.node_tree.links.new(n.outputs['Alpha'],b.inputs['Alpha'])
        cache[k]=M;return M
    def obj(i,off):
        o={'name':'','v':[],'s':[],'tex':None,'rep':(1,1),'loc':(0,0,0),'crease':45};
        while i<len(L):
            w=L[i].split(' ',1);k=w[0]
            if k=='name':o['name']=shlex.split(L[i])[1]
            elif k=='texture':o['tex']=shlex.split(L[i])[1]
            elif k=='loc':o['loc']=tuple(map(float,L[i].split()[1:4]))
            elif k=='crease':o['crease']=float(w[1])
            elif k=='data':i+=1
            elif k=='numvert':
                n=int(w[1])
                for q in range(n):i+=1;o['v'].append(tuple(map(float,L[i].split()[:3])))
            elif k=='numsurf':
                for q in range(int(w[1])):
                    i+=1;f=int(L[i].split()[1],16);m=0;i+=1
                    if L[i].startswith('mat'):m=int(L[i].split()[1]);i+=1
                    r=[]
                    for z in range(int(L[i].split()[1])):i+=1;a=L[i].split();r.append((int(a[0]),float(a[1]),float(a[2])))
                    if f&15==0:o['s'].append((f,m,r))
            elif k=='kids':
                n=int(w[1]);off=tuple(a+b for a,b in zip(off,o['loc']));ok=o['v'] and o['s'] and not skip(o['name']) and (only is None or only(o['name']))
                if ok:build(o,off)
                i+=1
                for q in range(n):i=obj(i+1,off)
                return i
            i+=1
        return i
    def build(o,off):
        me=bpy.data.meshes.new(o['name']);fs=[];uv=[];ms=[];sm=[];ml=[]
        for f,m,r in o['s']:
            ids=[a[0] for a in r]
            if len(set(ids))<3:continue
            fs.append(ids);uv+=[(a[1],a[2]) for a in r];M=mat(m,o['tex']);ms.append(M);sm.append(bool(f&16))
        me.from_pydata([(x+off[0],-(z+off[2]),y+off[1]) for x,y,z in o['v']],[],fs)
        for M in ms:
            if M not in ml:ml.append(M);me.materials.append(M)
        u=me.uv_layers.new(name='UVMap')
        if len(u.data)==len(uv):
            for d,c in zip(u.data,uv):d.uv=c
        for p,M,s in zip(me.polygons,ms,sm):p.material_index=ml.index(M);p.use_smooth=s
        me.validate();me.set_sharp_from_angle(angle=math.radians(min(o['crease'],60)))
        ob=bpy.data.objects.new(o['name'],me);(coll or bpy.context.scene.collection).objects.link(ob);out.append(ob)
    while i<len(L):
        if L[i].startswith('MATERIAL'):
            a=shlex.split(L[i]);r=a.index('rgb');mats.append({'name':' '.join(a[1:r]),'rgb':tuple(map(float,a[r+1:r+4])),'trans':float(a[len(a)-a[::-1].index('trans')])})
        elif L[i].startswith('OBJECT'):i=obj(i+1,(0,0,0));
        i+=1
    return out
