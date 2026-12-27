"""psheet.py OUT ID...: each plane bare, then with her five parts laid over, then the same drawn in one go to compare"""
import sys,json,numpy as np
from PIL import Image,ImageDraw
W=640;ims=[]
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def dye(n,m,own):
    n=n.astype(np.float32);v=m.astype(np.float32)[...,None]/255;mb=np.clip(v*2-1,0,1);ma=np.clip(v*2,0,1)-mb;l=n[...,:3].mean(-1,keepdims=True);rgb=n[...,:3]*(1-ma-mb)+l/255*(ma*hx(own[0])+mb*hx(own[1]));return np.dstack([rgb,n[...,3]])
def blades(D,q,n,g=1):
    import math
    x,z,R=q;R*=g
    for i in range(n):c=math.cos(.35+i*2*math.pi/n);D.polygon([(x-R*.05,z),(x-R*.035,z-R*c*.96),(x,z-R*c),(x+R*.035,z-R*c*.96),(x+R*.05,z)],fill=(35,26,46,255))
for ID in sys.argv[2:]:
    d=np.load(f'work/pics/{ID}.npz');M=json.loads(str(d['meta']));row=[]
    def lay(f):
        n,m=d['n__'].astype(np.float32),d['m__'].astype(np.float32)
        for k in 'cethp':
            if k not in f or 'n_'+k not in d:continue
            if 'r_'+k in d:r=d['r_'+k].astype(np.float32)[...,None]/255;A=n[...,3:]*(1-r)+d['n_'+k][...,3:]*r;n=np.dstack([(n[...,:3]*n[...,3:]*(1-r)+d['n_'+k][...,:3].astype(np.float32)*d['n_'+k][...,3:]*r)/np.maximum(A,1),A]);m=m*(1-r[...,0])+d['m_'+k]*r[...,0]
            else:a=d['n_'+k][...,3:].astype(np.float32)/255;n=np.dstack([n[...,:3]*(1-a)+d['n_'+k][...,:3]*a,np.maximum(n[...,3:],a*255)]);m=m*(1-a[...,0])
        return dye(n,m,M['own'])
    for f in('','eptch',None):
        a=lay(f) if f is not None else dye(d['truth'],d['tm'],M['own']);im=Image.fromarray(np.clip(a,0,255).astype('uint8'),'RGBA');D=ImageDraw.Draw(im)
        for q in M['props']:blades(D,q,M['blades'][1 if f and M['blades'][1] else 0],M['grow'] if f else 1)
        bg=Image.new('RGBA',(W+260,300),(62,42,82,255));bg.alpha_composite(im.crop((0,max(0,im.height-300),min(im.width,W+260),im.height)),(max(0,130-M['ox']),max(0,300-im.height)));row.append(bg.convert('RGB'))
    o=Image.new('RGB',(3*(W+260),300));[o.paste(q,(i*(W+260),0)) for i,q in enumerate(row)];ImageDraw.Draw(o).text((5,5),f"{ID} {M['bad']}",fill='white');ims.append(o)
o=Image.new('RGB',(ims[0].width,300*len(ims)));[o.paste(q,(0,300*i)) for i,q in enumerate(ims)];o=o.resize((o.width*2//3,o.height*2//3),Image.LANCZOS);o.save(sys.argv[1],quality=88)
