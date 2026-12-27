"""Packs the planes for the app. python pack.py OUT ID ... writes OUT/planes/ID.bin (the model, her paint and her parts, side on), and python pack.py OUT writes OUT/sides.bin (every plane side on).
   Both start with four bytes saying how long the header is, then the header in JSON, then everything it points to."""
import sys,os,json,io,zlib,hashlib,struct,glob,numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/';WORK=HERE+'work/'
SHINE={'dc3':.6,'mustang':.65}
def webp(a,q,**k):b=io.BytesIO();Image.fromarray(a).save(b,'WEBP',quality=q,method=6,**k);return b.getvalue()
class Box:
    def __init__(s):s.b=[];s.n=0
    def add(s,d):s.b.append(d);s.n+=len(d);return[s.n-len(d),len(d)]
    def save(s,f,h):j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(f,'wb').write(struct.pack('<I',len(j))+j+b''.join(s.b))
def crop(d,k):
    r=d['r_'+k] if 'r_'+k in d else d['n_'+k][...,3];y,x=np.where(r>4);return(x.min(),x.max()+1,y.min(),y.max()+1) if len(y) else None
def plane(out,ID):
    import bpy
    from kit import KIND
    bpy.ops.wm.open_mainfile(filepath=f'{WORK}{ID}.blend');s=bpy.context.scene;B=Box();gs={}
    for o in s.objects:
        if o.type!='MESH':continue
        me=o.data;me.calc_loop_triangles();nt=len(me.loop_triangles)
        if not nt:continue
        g=lambda src,a,n,t:(lambda x:(src.foreach_get(a,x),x)[1])(np.empty(n,t));li=g(me.loop_triangles,'loops',nt*3,'i4');vi=g(me.loop_triangles,'vertices',nt*3,'i4');mi=g(me.loop_triangles,'material_index',nt,'i4');co=g(me.vertices,'co',len(me.vertices)*3,'f4').reshape(-1,3)[vi];no=g(me.corner_normals,'vector',len(me.loops)*3,'f4').reshape(-1,3)[li];uv=g(me.uv_layers[0].data,'uv',len(me.loops)*2,'f4').reshape(-1,2)[li] if me.uv_layers else np.zeros((nt*3,2),'f4')
        for m in np.unique(mi):
            mt=me.materials[min(m,len(me.materials)-1)].name.split('.')[0];k=np.repeat(mi==m,3);u=uv[k]
            if mt.startswith('skin'):t=u.reshape(-1,3,2);t=t-np.floor(t.min(1,keepdims=True)+1e-4);u=t.reshape(-1,2)
            else:u=u*0
            gs.setdefault((o['part'],o['until'],mt),[]).append((co[k],no[k],np.clip(u,0,1.999)))
    P=np.concatenate([q[0] for l in gs.values() for q in l]);lo,hi=P.min(0),P.max(0);sz=float((hi-lo).max());pos,nor,uvs,idx,mesh=[],[],[],[],[];nv=ni=0
    for (p,u,m),l in sorted(gs.items()):
        c,n,t=[np.concatenate([q[i] for q in l]) for i in range(3)];a=np.concatenate([np.round((c-lo)/sz*65535),np.round((n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9))*127)+200,np.round(t*32767)],1).astype('i4');q,inv=np.unique(a,axis=0,return_inverse=True);inv=inv.ravel()
        # in the order they're used, which squashes smaller
        first=np.full(len(q),len(inv));np.minimum.at(first,inv,np.arange(len(inv)));order=np.argsort(first);rank=np.empty(len(q),int);rank[order]=np.arange(len(q));q=q[order];inv=rank[inv];T=inv.reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];pos.append(q[:,:3]);nor.append(q[:,3:6]-200);uvs.append(q[:,6:8]);idx.append(T+nv);mesh.append([p,u,m,ni,len(T)*3]);nv+=len(q);ni+=len(T)*3
    pos,nor,uvs,idx=[np.concatenate(x) for x in(pos,nor,uvs,idx)];big=nv>65535
    raw=pos.T.astype('<u2').tobytes()+uvs.T.astype('<u2').tobytes()+idx.ravel().astype('<u4' if big else '<u2').tobytes()+nor.T.astype('i1').tobytes();c=zlib.compressobj(9,zlib.DEFLATED,31);h=dict(v=1,id=ID,len=float(s['len']) if 'len' in s else 0,lo=[round(float(v),5) for v in lo],size=sz,nv=nv,ni=ni,big=int(big),pitch=round(float(s['pitch']),3),own=list(s['own']),shine=SHINE.get(ID,0),mesh=mesh,geo=B.add(c.compress(raw)+c.flush()),skins=[],mats={m:list(KIND[m]) for m in{k[2] for k in gs} if m in KIND})
    for i in range(9):
        f=f'{WORK}{ID}_{i}_N.png'
        if not any(k[2]==f'skin{i}' for k in gs):
            if i>=len(s['skins']):break
            h['skins'].append(0);continue
        n=Image.open(f).convert('RGB');m=np.asarray(Image.open(f.replace('_N','_M')).convert('RGB')).astype('f4');m=Image.fromarray(np.clip(m[...,0]*.5+m[...,1]+.5,0,255).astype('uint8'));w=2048 if i==0 else 1024;n,m=[x.resize((w,w),Image.LANCZOS) if x.width!=w else x for x in(n,m)];h['skins'].append([B.add(webp(np.asarray(n),80)),B.add(webp(np.asarray(m),84))])
    d=dict(np.load(f'{WORK}pics/{ID}.npz'));M=json.loads(str(d['meta']));h['side']={}
    for k in 'cethp':
        if 'n_'+k not in d or not(c:=crop(d,k)):continue
        x0,x1,y0,y1=[int(v) for v in c];q=dict(x=x0-M['ox'],y=y0-M['oy'],w=x1-x0,h=y1-y0,n=B.add(webp(d['n_'+k][y0:y1,x0:x1],82,alpha_quality=80)))
        if 'r_'+k in d:q['m']=B.add(webp(np.vstack([d['m_'+k][y0:y1,x0:x1],d['r_'+k][y0:y1,x0:x1]]),84))
        h['side'][k]=q
    os.makedirs(out+'/planes',exist_ok=True);f=f'{out}/planes/{ID}.bin';B.save(f,h);print(ID,'packed',round(os.path.getsize(f)/1024),'KB. Shape',h['geo'][1]//1024,'paint',[(a[0][1]//1024,a[1][1]//1024) if a else 0 for a in h['skins']],'side',sum(q['n'][1]+q.get('m',[0,0])[1] for q in h['side'].values())//1024,'triangles',ni//3,'corners',nv)
def sides(out,ids):
    B=Box();h=dict(v=1,p={})
    # planes that weren't drawn this time stay as they are in the app
    b=open(HERE+'../sides.bin','rb').read();n=struct.unpack('<I',b[:4])[0];was=json.loads(b[4:4+n]);old=lambda q:b[4+n+q[0]:4+n+q[0]+q[1]]
    for ID in ids:
        if not os.path.exists(f'{WORK}pics/{ID}.npz'):
            q=was['p'][ID];h['p'][ID]={**q,'n':B.add(old(q['n'])),'m':B.add(old(q['m']))};continue
        d=np.load(f'{WORK}pics/{ID}.npz');M=json.loads(str(d['meta']));n,m=d['n__'],d['m__'];ox=M['ox'];n,m=n[:,ox:ox+640],m[:,ox:ox+640];top=int(np.where(n[...,3].max(1)>4)[0].min());up=M['oy']-top;n,m=n[top:M['oy']+2],m[top:M['oy']+2]
        f=f'{out}/planes/{ID}.bin';b=open(f,'rb').read();h['p'][ID]=dict(w=n.shape[1],h=n.shape[0],up=up,n=B.add(webp(n,82,alpha_quality=85)),m=B.add(webp(m,84)),props=[[round(x-ox,1),round(z-M['oy'],1),r] for x,z,r in M['props']],bl=M['blades'],grow=M['grow'],pitch=round(M['pitch'],2),own=M['own'],shine=SHINE.get(ID,0),pack=[hashlib.sha256(b).hexdigest()[:10],len(b)])
    B.save(out+'/sides.bin',h);print('sides.bin',round(os.path.getsize(out+'/sides.bin')/1024),'KB for',len(ids))
if __name__=='__main__':
    sys.path.insert(0,HERE)
    if sys.argv[2:]:[plane(sys.argv[1],i) for i in sys.argv[2:]]
    else:sides(sys.argv[1],open(HERE+'ids.txt').read().split())
