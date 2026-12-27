import numpy as np
from PIL import Image,ImageDraw,ImageFont
import os,sys;S=sys.argv[1].rstrip('/')+'/';D=S+'fg/dl/c172p/Models/';os.makedirs(S+'tx',exist_ok=True)
"""Paint for the planes: python tex.py WORK_FOLDER. The Cessna's is FlightGear's with the registration wiped, the 737's is our own."""
def wipe(a,x0,y0,x1,y1):
    l=a[y0:y1,x0-6:x0].mean(1,keepdims=True);r=a[y0:y1,x1:x1+6].mean(1,keepdims=True);t=np.linspace(0,1,x1-x0)[None,:,None];a[y0:y1,x0:x1]=l*(1-t)+r*t
F=np.array(Image.open(D+'fuselage.png').convert('RGBA')).astype(float);T=np.array(Image.open(D+'tail.png').convert('RGBA')).astype(float);W=np.array(Image.open(D+'wing.png').convert('RGBA')).astype(float)
wipe(F,1322,290,1578,376);wipe(F,300,1400,556,1480);wipe(T,1118,72,1192,146);wipe(T,206,910,272,982);wipe(W,164,140,270,504);wipe(W,164,1538,276,1902)
def hexc(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def paint(t,a,b):
    t=t.copy();c=t[...,:3];mx=c.max(-1);mn=c.min(-1);blue=np.clip((c[...,2]-c[...,0]-25)/70,0,1)*(c[...,2]>c[...,1]+15);v=np.clip(c.mean(-1)/255,0,1)
    if a is None and b is None:return t
    B=hexc(b);k=np.clip(c[...,2]/100,.5,1.15);t[...,:3]=c*(1-blue[...,None])+(B*k[...,None])*blue[...,None]
    if a:
        white=(np.clip((mn-140)/60,0,1)*(1-blue)*((mx-mn)<14))[...,None];t[...,:3]=t[...,:3]*(1-white)+t[...,:3]/255*hexc(a)*white
    return np.clip(t,0,255)
for n,(a,b) in {'':(None,None),'_classic':('#fdf1e0','#d9482b'),'_reef':('#c9eef0','#174f8a')}.items():
    for k,t in(('fuselage',F),('tail',T),('wing',W)):Image.fromarray(paint(t,a,b).astype('uint8')).save(f'{S}tx/c172_{k}{n}.png')
# 737: a side view, left side in the bottom half and right in the top, 100 pixels a metre
w,h=4096,1200;X=lambda x:(x+20.3)*w/41;Z=lambda z:h-(z+1.8)*w/41
def side(flip):
    im=Image.new('RGB',(w,h),'#f7f3ea');d=ImageDraw.Draw(im);k=w/41
    def curve(pts,n=60):
        o=[]
        for i in range(len(pts)-1):
            p=[pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]]
            for j in range(n):
                t=j/n;o.append(tuple(.5*(2*p[1][a]+(p[2][a]-p[0][a])*t+(2*p[0][a]-5*p[1][a]+4*p[2][a]-p[3][a])*t*t+(3*p[1][a]-p[0][a]-3*p[2][a]+p[3][a])*t**3) for a in(0,1)))
        return o+[pts[-1]]
    def fill(top,bot,c):d.polygon([(X(x),Z(z)) for x,z in curve(top)+curve(bot)[::-1]],fill=c)
    fill([(-21,-.55),(-12,-.5),(0,-.35),(9,.35),(14,1.6),(17,3.9),(21,8.8)],[(-21,-2),(-10,-2),(0,-2),(12,-2),(21,-2),(21.5,2),(22,4)],'#1c2b52')
    fill([(-21,-.40),(-12,-.35),(0,-.18),(8.4,.55),(13,1.9),(15.6,4.1),(18.6,8.6),(20,11)],[(-21,-.55),(-12,-.5),(0,-.35),(9,.35),(14,1.6),(17,3.9),(20.4,8.6),(22,11)],'#e0562f')
    fill([(8.4,.68),(12.2,2.0),(14.4,4.2),(17,8.4),(18.5,11)],[(8.4,.60),(12.7,1.95),(15.1,4.1),(18.1,8.5),(19.5,11)],'#ffb648')
    line=lambda p,c='#9aa0ab',q=2:d.line([(X(a),Z(b)) for a,b in p],fill=c,width=q)
    for x in(-16.6,-12.2,-8.1,-4,0,4.1,8.2,12.3,15.2):line([(x,-1.8),(x,2.7)],'#cfd0d2',2)
    line([(-16,1.9),(13,1.9)],'#d6d7d8',2);line([(-16,.1),(12,.1)],'#c3c6cc',2)
    def rr(x0,z0,x1,z1,r,fill=None,ol='#6b7280',q=3):d.rounded_rectangle([X(x0),Z(z1),X(x1),Z(z0)],r*k,fill=fill,outline=ol,width=q)
    for x0,x1 in((-15.07,-14.2),(11.6,12.45)):rr(x0,.12,x1,1.9,.12);rr(x0+.33,1.02,x1-.33,1.3,.05,'#1a2233','#6b7280',2)
    skip=[(-15.3,-14.0),(11.4,12.6)];x=-13.6;n=0
    while x<10.9:
        if not any(a<x<b for a,b in skip):rr(x-.125,.93,x+.125,1.29,.09,'#18202f','#aab0ba',3)
        x+=.508
    for x in(-2.9,-1.9):rr(x-.28,.72,x+.28,1.62,.1)
    f=ImageFont.truetype(S+'tx/f.ttf',104);t=Image.new('L',(1400,300),0);ImageDraw.Draw(t).text((700,150),'BRUMBY',font=f,fill=255,anchor='mm');
    if flip:t=t.transpose(Image.FLIP_LEFT_RIGHT)
    im.paste(Image.new('RGB',t.size,'#1c2b52'),(int(X(-6.4))-700,int(Z(1.72))-150),t);return im
from fontTools.ttLib import TTFont
f=TTFont(os.path.dirname(os.path.abspath(__file__))+'/../barlow-condensed-700.woff');f.flavor=None;f.save(S+'tx/f.ttf')
o=Image.new('RGB',(w,h*2));o.paste(side(True),(0,0));o.paste(side(False),(0,h));o.save(S+'tx/b737_side.png')
