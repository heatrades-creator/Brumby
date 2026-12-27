"""What makes each plane herself: where her model comes from, what's what on it, her paint and her five parts."""
import numpy as np,math,re
R={}
def side(c,pts):return np.interp(c.S,[p[0] for p in pts],[p[1] for p in pts])
def line(c,pts,w,where=None):
    """a stripe along the body. pts say how far up it runs, from the nose (0) to the tail (1)"""
    h=side(c,pts);w=side(c,w) if isinstance(w,(list,tuple)) else w;m=c.edge((w/2-abs(c.H-h))*np.maximum(c.ptop-c.pbot,.05),c.geo['dot']*1.5);return m*(c.fus|c.fin if where is None else where)
def tips(c,k=.93):c.b(c.wing&(c.span>k))
def cut(m,*a):
    for x in a:m=m*x
    return m
def cess(c):
    """the usual high-wing scheme: a long sweep down the side, and the same colour on the fin"""
    c.b(line(c,[(0,.62),(.2,.5),(.55,.46),(1,.62)],[(0,.34),(.16,.26),(.5,.14),(1,.05)]));c.b(line(c,[(0,.3),(.2,.3),(.6,.33),(1,.55)],[(0,.05),(.5,.045),(1,.03)]))

# ---------- paint schemes
def sweep(c,h=(.62,.5,.46,.62),w=(.34,.26,.14,.05),pin=(.3,.3,.33,.55),pw=.045,g=0):
    """a long stripe down the side with a thin one under it"""
    X=(0,.2,.55,1);c.b(line(c,list(zip(X,h)),list(zip(X,w))))
    if pin:c.b(line(c,list(zip(X,pin)),[(0,pw),(1,pw*.7)]))
def fintop(c,k=.6,lean=.5,pin=.05):
    """the top of the fin in the second colour, with a line under it"""
    H=c.geo['H'];zb=c.finb;h=(c.z-zb)/(H-zb);q=h-k+(c.x-c.finx)*lean*.12;d=c.geo['dot']/(H-zb);c.b((c.fin|(c.fus&(c.x>c.finx-1.2*(H-zb))))*np.clip(q/d+.5,0,1)*(c.ay<.25*c.fw))
    if pin:c.b((c.fin|c.fus)*np.clip((pin/2-abs(q+pin*1.7))/d+.5,0,1)*(c.ay<.25*c.fw)*(c.x>c.finx-.8*(H-zb)))
def finrake(c,bands,lean=.6):
    """slanting bands on the fin: (how far along at the foot, how wide), both in metres"""
    for x,w in bands:c.b((c.fin|(c.fus&(c.H>.8)&(c.x>c.finx-.5)))*c.edge(w/2-abs(c.x-c.finx-x-(c.z-c.finb)*lean),c.geo['dot'])*(c.z>c.finb-.1*(c.geo['H']-c.finb)))
def upper(c,pts):c.b(c.fus*c.edge((c.H-side(c,pts))*np.maximum(c.ptop-c.pbot,.05),c.geo['dot']*1.5))
def under(c,pts):c.b(c.fus*c.edge((side(c,pts)-c.H)*np.maximum(c.ptop-c.pbot,.05),c.geo['dot']*1.5))
def pin(c,pts,w=.04):c.b(line(c,pts,w))
def spats(c,k=.5):
    m=c.spat
    if m.any():z0,z1=np.percentile(c.z[m],[2,98]);c.b(m*c.edge(c.z-(z0+(z1-z0)*k),c.geo['dot']))
# ---------- short cuts for the parts. X and Z turn a place in the model's own numbers into one on the finished plane
def hubs(c):
    """finds each propeller: where its middle is, how long its blades are and how fat its spinner is"""
    g={}
    for o in c.by('prop'):v=np.array([tuple(q.co) for q in o.data.vertices]);y=(v[:,1].min()+v[:,1].max())/2;k=next((k for k in g if abs(k-y)<c.r.get('hubgap',1.2)),y);g.setdefault(k,[]).append((o,v))
    out=[]
    for k,l in g.items():
        sp=[v for o,v in l if re.search('^bol|[Ss]pin|cone',o.name)];al=np.concatenate([v for _,v in l]);q=np.concatenate(sp) if sp else al;y,z=[(q[:,i].min()+q[:,i].max())/2 for i in(1,2)];d=np.hypot(al[:,1]-y,al[:,2]-z);R=d.max();x=np.median(al[d>.45*R,0]);r=np.hypot(q[:,1]-y,q[:,2]-z).max() if sp else R*.13;out.append((x,y,z,R,r))
    return out
def cowl(c,x0,x1,k=1,**q):c.Q.cowl(c.fus,c.by('fus','eng'),c.X(x0),c.X(x1),k,**q)
def prop(c,n,sp=1,m='chrome',grow=1.03,keep=0,r=None,**q):
    """new blades on each hub, and a polished spinner"""
    if not keep:
        for o in c.by('prop'):o['until']='p'
    for x,y,z,R,rr in c.r.get('hubs') and [(c.X(h[0]),h[1],c.Z(h[2]),h[3],h[4]) for h in c.r['hubs']] or hubs(c):
        rr=r or rr;R*=grow;c.K.prop((x,y,z),R,n,part='p',**{**dict(turn=.35,bend=.28,wide=1.05,pitch=.9),**q})
        if sp:c.K.lathe([(-2.7*rr,0),(-2.6*rr,.26*rr),(-2.0*rr,.58*rr),(-1.1*rr,.86*rr),(-.2*rr,1.0*rr),(.35*rr,1.03*rr)],(x,y,z),m,part='p',sm=3);c.K.lathe([(.35*rr,1.03*rr),(.36*rr,1.05*rr),(.9*rr,1.05*rr)],(x,y,z),'dark',part='p')
def legs(c,k=1.3,wide=1.4,only=None):
    c.Q.legs([o for o in c.by('wheel') if not only or re.search(only,o.name)],k,wide)
    for o in c.by('spat'):o['until']='h'
def pod(c,x0,x1,w,d,**q):c.Q.pod(c.fus,c.X(x0),c.X(x1),w,d,**q)
def scoop(c,x,y=0,k=1,**q):c.Q.scoop(c.fus,c.X(x),y,k,**q)
HX=dict(tris=15000)
# ---------- learning to fly
def p152(c):sweep(c);finrake(c,[(.42,.22),(.68,.06)]);tips(c);spats(c)
def parts152(c):cowl(c,.33,1.08,.8);prop(c,3);c.Q.tips(c.tip,.95);scoop(c,.47,0,.8);pod(c,1.75,3.7,.30,.20)
R['c152']=dict(src=['c152/Models/c152.ac'],only={'c152/Models/c152.ac':r'^(antennaV|BeaconLight$|Elevator|Fairing|Fuselage|HTail|.*fuel_cap|LDoor-ext$|RDoor-ext$|LDoor-window|RDoor-window|.*_Strut|Left_Wheel|Right_Wheel|Nose_Wheel|.*Aileron|LFlap|RFlap|LWing|RWing|.*wingfix_cover|.*strut_cover|Rudder|VTail|Lwindow$|Rwindow$|[Ww]ind|.*[Ww]indow|propeller_slow|cone_slow|[Ss]pinner|Lower_damper|Upper|Nose_|.*[Ss]trut|Exhaust|[Bb]lade|Cylinder.00|Wing|.*[Ww]ing)'},drop=r'int$|latch|_int|handle|isc|Fast|Blur|Shadow|instr',
 roles={'glass':r'^WindShield$|window$|Windows$','spat':r'^Fairing','tail':r'^HTail|^Elevator','strut':r'wingfix|strut_cover|^[LR]_?[Ss]trut|Wing_?[Ss]trut','eng':r'^$','prop':r'^propeller_slow|^cone_slow'},own=('#f8f4ea','#d9482b'),paint=p152,parts=parts152,thin=.25)
def pwar(c):sweep(c,(.60,.56,.50,.62),(.20,.17,.12,.08),(.40,.38,.38,.52),.05);finrake(c,[(1.75,.20),(2.05,.07)],.55);tips(c,.95)
R['warrior']=dict(src=['PA28/Models/PA28-161.ac'],only={'PA28/Models/PA28-161.ac':r'^(AntiServo|beacon|doorF$|doorB$|Fuselage$|gear|LandingLight$|Left(Aileron|Flap)|Right(Aileron|Flap)|Propeller$|Rudder$|Spinner|Stabil|tailnav|VTail|Wheel[LNR]$|windows$|window.front$|windows?\.?(ext|front|door)?$|wing\.[LR]$|.*[Aa]ntenna|.*nav.*)'},drop=r'int$|Fint|light\.sw|switch|avionics|\.sw|knob|gauge|gear\.lever',
 roles={'tail':r'^Stab|^Anti','eng':r'^gear.fairing','wheel':r'^Wheel'},own=('#f8f4ea','#1f5f9f'),paint=pwar,parts=lambda c:(cowl(c,-3.1,-2.15,.85),prop(c,3),c.Q.tips(c.tip,1),scoop(c,-2.85,0,.85),legs(c,1.3)),wipe=[(.5,3.2,-.5,.28),(2.9,3.4,.6,1.2)])
def pcub(c):
    # the lightning flash: thin along the nose, a zig behind the door, then long and thin to the tail
    c.b(c.poly([(c.X(-3.2),c.Z(-.13)),(c.X(-1.0),c.Z(-.17)),(c.X(-.55),c.Z(-.02)),(c.X(2.4),c.Z(.17)),(c.X(-.72),c.Z(-.15)),(c.X(-.35),c.Z(-.22)),(c.X(-1.2),c.Z(-.27)),(c.X(-3.2),c.Z(-.24))])*c.fus)
R['cub']=dict(src=['Piper-PA-18/Models/pa18.ac'],roles={'strut':r'^montants|^structure'},drop=r'^structure',own=('#f2b51d','#20242a'),paint=pcub,pitch='tail',parts=lambda c:(cowl(c,-3.3,-2.54,.8,ex=.6),prop(c,3),c.Q.tips(c.tip,.85),scoop(c,-3.12,0,.75),pod(c,-1.75,.35,.26,.20)),**HX)
def p185(c):
    upper(c,[(0,.62),(.25,.56),(.6,.52),(1,.55)]);c.b(c.fin);pin(c,[(0,.50),(.25,.44),(.6,.38),(1,.36)],.05);tips(c,.92)
R['c185']=dict(src=['Cessna-180/Models/cessna180.ac'],drop=r'^axes$',roles={'strut':r'^contrevents'},wipe=[(2.3,3.8,.12,1.75),(-3.6,2.8,-.32,.02)],own=('#f6f0dd','#2c6e49'),paint=p185,pitch='tail',parts=lambda c:(cowl(c,-3.55,-2.6,.95,ex=.62),prop(c,3),c.Q.tips(c.tip,1),scoop(c,-3.35,0,.95),pod(c,-1.9,.75,.36,.25)),**HX)
def pbeav(c):
    c.b(line(c,[(0,.52),(.2,.52),(.6,.50),(1,.62)],[(0,.26),(.2,.22),(.7,.13),(1,.06)]));pin(c,[(0,.30),(.2,.30),(.6,.33),(1,.52)],.05);fintop(c,.52,0);tips(c,.92)
R['beaver']=dict(src=['dhc2/Models/dhc2w.ac'],drop=r'^LndLight|^Fastprop|^Slowprop|Fuselage\.007|^Fairing|^RHFdoor.glass.*x',roles={'gear':r'^[LR]strut|^Rearwheel\.','glass':r'glass$|^Glass','wheel':r'^[LR]wheel|^Rearwheel$','prop':r'^Blade|^Spinner','eng':r'^R985','lamp':r'light$'},wipe=[(-1.1,6.6,-.35,.36),(4.6,6.6,.1,2.1)],sort=lambda o,p,n,name:None if not name.startswith('Fuselage') else 'wing' if abs(p.y)>.78 and p.x<1.3 and p.z>.62 else 'tail' if abs(p.y)>.33 and p.x>4.6 else 'fin' if p.z>.62 and p.x>4.4 else 'fus',own=('#b8322a','#f6efdd'),paint=pbeav,pitch='tail',parts=lambda c:(cowl(c,-2.56,-1.55,1.05,ex=.75),prop(c,3),c.Q.tips(c.tip,1.05),scoop(c,-2.3,0,1.1),pod(c,-.55,2.3,.42,.28)),**HX)
def p210(c):sweep(c,(.60,.55,.50,.56),(.10,.10,.09,.07),(.44,.41,.38,.46),.05);pin(c,[(0,.72),(.2,.68),(.55,.62),(1,.66)],.05);fintop(c,.18,.55,0);tips(c,.95)
R['c210']=dict(src=['c210-family/Models/p210n.ac'],keep=r'Door(Exterior)$',drop=r'^BaggageComp|Fast|Damaged|Towbar|Cover$|^Emerg.*Int|Interior|CowlPlug|Placard|Circle|Knob|Lever|Switch|Handle|Arm|Belt|Seat|Hook|Logo|Lock|Chain|Chock|Tie',roles={'fus':r'Door','glass':r'^Windscreen|Window|Glass','tail':r'Elevator','eng':r'WheelWell|GearWell','ex':r'ExhaustPipe','wing':r'^WingMount|^(Left|Right)(Wing|Flap|Aileron)','wheel':r'^(Left|Right|Nose)Wheel$','gear':r'WheelStrut|NoseGear|NoseWheelHinge|Hub','prop':r'^PropellerBlade.$|^PropellerSpinner'},wipe=[(-1.1,6.6,-.2,.42),(4.0,6.6,.2,2.6)],own=('#f7f0e0','#b4511f'),paint=p210,parts=lambda c:(cowl(c,-1.02,-.05,.95,ex=.6),prop(c,4),c.Q.tips(c.tip,1),scoop(c,-.78,0,.95),pod(c,.85,3.5,.36,.24)),**HX)
def pmoon(c):upper(c,[(0,.66),(.2,.60),(.6,.52),(1,.42)]);c.b(c.fin);pin(c,[(0,.54),(.2,.47),(.6,.36),(1,.2)],.045);c.a(c.fin*c.edge(.05-abs(c.x-c.finx-1.15-(c.z-c.finb)*.0),.004)*0);tips(c,.94)
R['mooney']=dict(src=['Mooney-M-20/Models/m20.ac'],roles={'fus':r'^porteD1|^porteG1|^porteA','glass':r'^vitrelamp'},drop=r'^porteA|^helice|^bol',hubs=[(-4.07,0,.02,.95,.185)],blades=2,spin='metal',own=('#f7f4ec','#1d3557'),paint=pmoon,parts=lambda c:(cowl(c,-3.98,-2.75,.95,ex=.62),prop(c,3),c.Q.tips(c.tip,1),scoop(c,-3.7,0,.9),legs(c)),**HX)
def psr(c):
    c.b(line(c,[(0,.40),(.25,.42),(.55,.52),(.8,.75),(1,1.1)],[(0,.02),(.2,.12),(.55,.22),(.85,.34),(1,.4)]));pin(c,[(0,.30),(.25,.29),(.55,.35),(.8,.50),(1,.7)],.04);fintop(c,.55,.3);tips(c,.93);spats(c)
R['sr22']=dict(src=['Cirrus-SR22/Models/sr22.ac'],roles={'spat':r'^cache','fus':r'^cargo|^porte[DG]$'},own=('#f8f7f2','#1779b0'),paint=psr,parts=lambda c:(cowl(c,-3.5,-2.55,.95),prop(c,4),c.Q.tips(c.tip,1),scoop(c,-3.25,0,.9),legs(c)),**HX)

def nacs(c,x0,x1,k=1,w=.8,**q):
    """the same bigger engine on every nacelle"""
    for x,y,z,R,rr in hubs(c) if not c.r.get('hubs') else [(c.X(h[0]),h[1],c.Z(h[2]),h[3],h[4]) for h in c.r['hubs']]:c.Q.cowl(c.nac or c.fus,c.by('eng') or c.by('fus'),c.X(x0),c.X(x1),k,yc=y,keep=lambda p:abs(p.y-y)<w,**q)
def scoops(c,x,k=1,**q):
    for h in(hubs(c) if not c.r.get('hubs') else c.r['hubs']):c.Q.scoop(c.nac or c.fus,c.X(x),h[1],k,**q)
def nacpaint(c,k=.5,x=None):
    m=c.eng
    if m.any():z0,z1=np.percentile(c.z[m],[2,98]);c.b(m*c.edge(c.z-(z0+(z1-z0)*k),c.geo['dot'])*(1 if x is None else c.x<c.X(x)))
# ---------- two engines
def pisl(c):sweep(c,(.42,.42,.44,.60),(.24,.24,.16,.08),(.22,.22,.26,.50),.05);fintop(c,.40,.4);tips(c,.95);nacpaint(c,.55)
R['islander']=dict(src=['BN-2/Models/BN-2.ac'],project=1,drop=r'^cb|^sw\.|^mix|^rpm|^thr|^ecg|^fuel|^str|\.int$|cover$|^switch|^trim|^cylinder|^Circle|^gear\.F\.up',roles={'glass':r'^windows','gear':r'^gear','wheel':r'^wheel','prop':r'^prop|^spinner','tail':r'^elevator','fin':r'^rudder','wing':r'^flaps|^aileron'},
 sort=lambda o,p,n,name:None if name!='fuselage' else 'eng' if 1.2<abs(p.y)<2.25 and(p.z<.05 or p.x<.35 or(abs(abs(p.y)-1.8)<.4 and p.z<.4 and p.x<.8)) else 'wing' if abs(p.y)>.68 and p.x<3 else 'tail' if abs(p.y)>.2 and p.x>6 and p.z>0 else 'fin' if p.z>.36 and p.x>4.6 else 'fus',
 own=('#fbfaf5','#e39a12'),paint=pisl,parts=lambda c:(nacs(c,-.5,.55,.85),prop(c,3),c.Q.tips(c.tip,1),scoops(c,-.35,.75),pod(c,-1.0,3.3,.44,.30)),tris=16000)
def psen(c):sweep(c,(.60,.55,.50,.58),(.22,.20,.16,.06),(.40,.37,.36,.50),.05);fintop(c,.55,.5);tips(c,.94);nacpaint(c,.62)
R['seneca']=dict(src=['SenecaII/Models/SenecaII.ac'],project=1,drop=r'^Dash|^Over|^Cabin|cylinder|^Radio|^Center|Control|Chassis|^box|Lever|Emergency|^Compass|Knob|Switch|^Cowl|Friction|DoorFrame.*Int|Yoke',roles={'glass':r'Window$|^WindScreen','gear':r'^NLG_(?!Wheel)|^GearLeft\.(?!Wheel)|^GearRight\.(?!Wheel)','wheel':r'Wheel$','eng':r'Nacelle$','tail':r'^Stabilizer','ex':r'Exh?aust$','lamp':r'Light$'},
 own=('#faf8f1','#2b6b4f'),paint=psen,parts=lambda c:(nacs(c,-2.68,-1.75,.8,.6),prop(c,3),c.Q.tips(c.tip,1),scoops(c,-2.5,.75),legs(c)),tris=16000)
def pdc3(c):
    c.b(line(c,[(0,.56),(.2,.56),(.8,.56),(1,.66)],[(0,.14),(.2,.13),(.8,.10),(1,.02)]));pin(c,[(0,.44),(.2,.45),(.8,.47),(1,.62)],.03);c.b(c.fin&(c.x>c.finx+1.35))if 0 else fintop(c,.45,.2)
R['dc3']=dict(src=['Douglas-Dc3/Models/dc-3.ac'],drop=r'^axeF|^[LR](strut|damper)|^roueA[DG]|^roueF|^structure|^gouv',roles={'eng':r'^moteurs|^air$','gear':r'^axe'},hubs=[(-7.0,y,-1.16,1.77,.16) for y in(-2.82,2.82)],blades=3,spin='metal',wide=1.05,own=('#cfd4d8','#1f4f86'),shine=.6,paint=pdc3,pitch='tail',parts=lambda c:(nacs(c,-6.9,-5.5,1.5,1.0),prop(c,4),c.Q.xray(c.fus,c.X(-4.2),c.X(1.6),n=3,k=.62,zk=.46),scoops(c,-6.55,1.6),c.Q.door(c.fus,c.X(1.95),c.X(4.0),c.Z(-.62),c.Z(.42))),tris=20000)
def pcar(c):sweep(c,(.46,.46,.47,.62),(.26,.24,.18,.08),(.24,.25,.29,.52),.05);fintop(c,.45,.45);tips(c,.94)
R['caravan']=dict(src=['Cessna-208B/Models/Exterior.ac','Cessna-208B/Models/gear.ac'],drop=r'^fuselage-cargo|disc|blur|handle',roles={'fus':r'^crew_door|^pax_door|^cargo_door|gear.F.fairing','glass':r'^windshield|window','gear':r'^gear','wheel':r'^wheel','ex':r'^exhaust','prop':r'^prop\.|^spinner','lamp':r'light_glass','fin':r'^rudder|^vstab','tail':r'^elevator|^hstab'},
 own=('#fbfaf6','#0f6e8c'),paint=pcar,parts=lambda c:(cowl(c,.85,2.45,1.2,style='turbine',ex=.42),prop(c,5),c.Q.tips(c.tip,1),pod(c,2.6,8.6,.72,.36)),kind='t',tris=17000)
def pott(c):sweep(c,(.50,.48,.46,.62),(.24,.24,.18,.09),(.28,.28,.29,.52),.045);fintop(c,.42,.35);tips(c,.95);nacpaint(c,.5)
R['otter']=dict(src=['dhc6/Models/dhc-6.ac','dhc6/Models/wheels.ac'],drop=r'[Ss]ki|^aerial|^fuel.caps|tiedown|^sphere|^cylinder|^bluntnose|^float|prop|^Spinner|Cable|^fuselage\.0(0|1[0-6])|^RRdoor\.00[01]|^[LR]Fdoor\.|^Lrdoor-rear\.0',roles={'eng':r'Engine','ex':r'^Exhaust','tail':r'^Elevator|^Hstab','wing':r'slat|flap|aileron|^wings','strut':r'^wingbrace','spat':r'^wheel.fairing','glass':r'^glass|landing_light','gear':r'[Ss]trut|Fork|Leg','wheel':r'[Ww]heel$'},
 sort=lambda o,p,n,name:'fin' if name=='fuselage.017' and p.z>.95 and p.x>5 else None,hubs=[(-2.66,y,1.01,1.30,.25) for y in(-2.86,2.86)],blades=3,own=('#fbfaf5','#c23a22'),paint=pott,parts=lambda c:(nacs(c,-2.5,-.6,1.1,.7,style='turbine',ex=.2),prop(c,5),c.Q.tips(c.tip,1),pod(c,-3.1,3.2,.62,.36)),kind='t',tris=18000)
def ppc(c):c.b(line(c,[(0,.40),(.25,.36),(.6,.34),(1,.56)],[(0,.20),(.25,.18),(.6,.12),(1,.04)]));under(c,[(0,.16),(.25,.14),(.6,.12),(1,.0)]);fintop(c,.38,.45);tips(c,.95)
R['pc12']=dict(src=['pc-12/Models/pc-12.ac'],drop=r'fast|isc|\.int|handle|button|^prop\.',roles={'tail':r'^elevator|^hstab|^Circle.02','gear':r'^ga[er][re]?r?\.','eng':r'^geardoor','wheel':r'^wheel','glass':r'^windows|glass|windshield','prop':r'^spinner','ex':r'^chrome','fus':r'^cargo_door|^pax_door'},
 hubs=[(-4.98,0,.45,1.33,.24)],blades=5,bend=.2,sort=lambda o,p,n,name:None if name!='fuselage' else 'wing' if abs(p.y)>.95 and -1.6<p.x<1.7 and p.z<1.6 else 'tail' if abs(p.y)>.3 and p.x>6.5 and p.z>2.4 else None,wipe=[(-2.6,5.5,1.28,1.9),(5.2,8.6,.9,2.9)],own=('#fbfaf7','#a81f2d'),paint=ppc,parts=lambda c:(cowl(c,-4.75,-3.0,1.15,style='turbine',ex=.35),prop(c,7),c.Q.tips(c.tip,1),c.Q.door(c.fus,c.X(1.62),c.X(3.0),c.Z(-.22),c.Z(1.15))),kind='t',tris=17000)
def pking(c):sweep(c,(.50,.46,.44,.60),(.20,.17,.13,.05),(.32,.31,.32,.50),.04);fintop(c,.45,.5);tips(c,.97);nacpaint(c,.55)
R['kingair']=dict(src=['Beechcraft-King-Air/Models/kingair.ac'],drop=r'^antennes$x',roles={'eng':r'^moteurs|^air$|^porte[DG][EI]','fus':r'^porteA','wing':r'^flap|^ailes$|^aileron|^winglets'},own=('#fbfaf7','#27496d'),paint=pking,parts=lambda c:(nacs(c,-5.3,-3.6,1.1,.8,style='turbine',ex=.25),prop(c,5),drops(c,-2.9,3.9,1.75,.17),c.Q.door(c.fus,c.X(1.9),c.X(3.05),c.Z(-.95),c.Z(.18))),kind='t',tris=17000)
def drops(c,x,y,L,r,**q):c.Q.drop(c.wing,c.X(x),y,L,r,**q)
def blister(c):
    c.Q.door(c.fus,c.X(1.75),c.X(3.3),c.Z(-.62),c.Z(.42))
def pcat(c):
    c.b(c.fus*c.edge(c.Z(-.55)-c.z+0*c.x,.35));c.b(c.wing&(c.nz<-.3));c.b(c.tail&(c.nz<-.3));c.b(c.fin*c.edge(.35-abs(c.z-c.geo['H']+1.6),.01)*0);c.b(c.eng*c.edge(c.X(-1.85)-c.x,.02))
R['catalina']=dict(src=['PBY-Catalina/Models/pby6Ssnmp.ac'],project=1,drop=r'^amarre|^object\.01[45]|^Cde|Siege|Instr|Couronne|^sphere\.00[5-9]|^sphere\.01|Verin|Porte$x|^cylinder\.0',
 sort=lambda o,p,n,name:None if o.get('x') else 'wheel' if 'Roue' in name else 'gear' if 'Train' in name else 'glass' if re.search('lister-[Vv]erriere(?!-Fix)|^Vitr|Verriere$',name) else 'fin' if p.x>7.5 and abs(p.y)<.28 and p.z>.55 else 'tail' if p.x>9.5 and abs(p.y)>=.2 and p.z>1.5 else 'eng' if 1.9<abs(p.y)<3.4 and p.x<.6 and p.z>.7 else 'wing' if(p.z>1.35 or(p.z>.6 and abs(p.y)>1.7)) and p.x<4 else 'fus',
 extra=[('PBY-Catalina/Models/catalina-capot-moteurV2.ac',(-1.39752,y,1.9975),3) for y in(-2.07943,2.07943)]+[('PBY-Catalina/Models/Engines/catalina-moteur.ac',(-2.58343,y,2.04891),3) for y in(-2.0818,2.0818)],own=('#39566e','#dfe4e6'),paint=pcat,hubs=[(-3.21,y,2.09,1.83,.15) for y in(-2.08,2.08)],blades=3,spin='metal',parts=lambda c:(nacs(c,-2.95,-1.9,1.5,1.0),prop(c,4),scoops(c,-2.75,1.6),drops(c,-.6,6.2,3.0,.30),blister(c)),tris=22000)

# ---------- warbirds
def pmus(c):
    c.b((c.fus|c.eng)*c.edge(c.X(.42)-c.x,.01));c.b(c.fin*c.edge(c.z-(c.geo['H']-.42),.01));tips(c,.95)
    c.fix(c.fus*c.edge(c.H-.86,.02)*(c.x<c.X(2.35))*(c.x>c.X(.42)),'#2c3a2c')
R['mustang']=dict(src=['p51d/Models/P-51D-25NA.ac'],project=1,drop=r'[Hh]ydra|Retract|Inside|Interior|Seal|radar|Radar|AN-|^gun|Gun[Ss]ight|[Ii]nstr|[Pp]anel|[Ss]eat|[Ss]tick|[Pp]edal|Linkage|TabRod|Bomb|bomb|Rocket|Rack|[Pp]rop|[Ss]pinner|shadow|Damage|signalLight',
 sort=lambda o,p,n,name:'glass' if re.search('[Gg]lass$|[Cc]anopyGlass|^canopy$|[Ww]indshield',name) else 'wheel' if re.search('[Ww]heel(Left|Right)?$|[Tt]ire',name) else 'gear' if re.search('[Gg]ear|[Ss]trut|Oleo|Scissor|tailWheel(?!Door)',name) else 'ex' if 'exhaustStack' in name else 'lamp' if 'Light' in name else 'wing' if re.search('[Ww]ing(?!Fillet)|[Aa]ileron|[Ff]lap',name) else 'tail' if re.search('[Ee]levator|[Hh]oriz|[Ss]tabilizer',name) else 'fin' if re.search('[Rr]udder|[Vv]ert|^fin',name) or(p.x>6.4 and p.z>.62) else 'fus',
 hubs=[(-.42,0,-.07,1.70,.36)],blades=4,own=('#c9cfd4','#c12a24'),shine=.65,paint=pmus,pitch='tail',fix=lambda obs,K,Q:K.body([(2.40,.46,.30,.04,2,2),(2.62,.62,.28,.20,2,2),(2.95,.80,.25,.33,2.2,2),(3.45,.96,.25,.39,2.2,2),(4.1,.93,.25,.37,2.2,2),(4.8,.76,.3,.25,2,2),(5.45,.58,.42,.02,2,2)],'glass',role='glass'),parts=lambda c:(cowl(c,-.2,1.9,1.1,ex=.5),prop(c,5),drops(c,1.3,2.35,2.9,.26),c.Q.chin(c.fus,c.X(2.0),0,1.2),legs(c,1.22,1.3,only='^m')),tris=17000)
# ---------- big props
def pherc(c):c.b(c.fus*c.edge(c.Z(-3.7)-c.z,.5));c.b(c.wing&(c.nz<-.2));c.b(c.tail&(c.nz<-.2));c.b(c.eng*c.edge(c.X(-4.75)-c.x,.02))
R['c130']=dict(src=['C130/Models/c130.ac'],roles={'eng':r'^moteurs','fus':r'^caches|^porteB','gear':r'^articule|^temp|^rotation','ex':r'^echapp'},asparts={'t':r'^reservoirs'},hubs=[(-5.35,y,-1.72,2.06,.36) for y in(-10.0,-4.98,4.98,10.0)],hubgap=1,blades=6,wide=1.15,bend=.3,spin='dark',own=('#8f989d','#6f797f'),kind='t',paint=pherc,
 parts=lambda c:(nacs(c,-5.1,-3.2,1.9,1.0,style='turbine',ex=.2),prop(c,8,m='metal'),c.Q.ramp(c,c.X(5.4),c.X(10.6),lambda x:c.Z(-2.3),1.45,14)),tris=19000)
def pgup(c):
    c.b(line(c,[(0,.20),(.3,.15),(.7,.16),(1,.60)],[(0,.045),(.3,.04),(1,.05)]));c.b((c.fin)*c.edge(c.z-(c.geo['H']-1.9),.05));c.b((c.fin)*c.edge(.35-abs(c.z-(c.geo['H']-2.9)),.05));tips(c,.95);c.b(c.eng*c.edge(.16-abs(c.z-np.median(c.z[c.eng]) if c.eng.any() else 9),.03))
R['guppy']=dict(src=['superguppySGT/Models/superguppySGT.ac'],drop=r'^obj1|^wheelRE|^sp[12]|^supports|^tubulure|^cargotrous|^pl1',roles={'eng':r'^moteurs','prop':r'^bol|^pales','fus':r'^cadres|^cargo|^charni|^nez','fin':r'^derive|^direction','gear':r'^temp'},hubgap=2.2,gap=.03,wipe=[(18,31,3,14.2),(9,18,-.5,4.6)],own=('#f8f8f5','#245aa0'),kind='t',paint=pgup,
 parts=lambda c:(nacs(c,-3.2,-.6,2.0,1.6,style='turbine',ex=.3),prop(c,5),drops(c,1.2,11.5,5.2,.55),c.Q.swing(c,[((c.X(-6.02),0,0),(-1,0,0))],(c.X(-6.02),-3.5,c.Z(6)),'Z',104,skip=('prop',)),hold(c,-6.0)),tris=19000)
def hold(c,x):
    """what you see when a nose is out of the way: a dark hold with a bright rim, and freight"""
    X=c.X(x);r=np.array(c.Q.ring(c.fus,X+.12));m=r.mean(0);k=lambda s,dx:[tuple(m+(q-m)*np.array((1,s,s))+np.array((dx,0,0))) for q in r];h=np.ptp(r[:,2]);w=np.ptp(r[:,1]);K=c.K
    K.grid([k(1.004,-.12),k(1.02,-.16),k(.95,-.18),k(.95,.3)],'chrome',part='h');K.grid([k(.96,.02),k(.90,.04)],'inner',part='h',caps=(0,0));K.grid([k(.95,.02),k(.94,.03)],'hold',part='h',caps=(0,1))
    zf=r[:,2].min()+h*.17
    for y,s,q,mm in((-.17,.30,.30,'crate'),(.17,.26,.24,'wood'),(-.10,.2,.2,'b')):
        if mm=='b':y0,z0,a,b=y*w-s*w/2,zf+.31*h,s*w,q*h
        else:y0,z0,a,b=y*w-s*w/2,zf,s*w,q*h
        K.grid([[(X-.1,y0,z0),(X-.1,y0+a,z0),(X-.1,y0+a,z0+b),(X-.1,y0,z0+b)],[(X+.05,y0,z0),(X+.05,y0+a,z0),(X+.05,y0+a,z0+b),(X+.05,y0,z0+b)]],mm,caps=(1,1),part='h',smooth=20)
# ---------- NASA's hangar
def pt38(c):c.b(line(c,[(0,.52),(.3,.50),(.7,.50),(1,.55)],[(0,.02),(.3,.11),(.7,.11),(1,.10)],c.fus));c.b(c.fin*c.edge(.22-abs(c.z-(c.geo['H']-.55)),.015));tips(c,.9)
R['t38']=dict(fix=lambda obs,K,Q:[K.wheel((x,y,z),r,.12 if y else .1,role='wheel') for x,y,z,r in((.395,-1.6,-.915,.265),(.395,1.6,-.915,.265),(-6.255,0,-.98,.21))],src=['T38/Models/T38.ac'],project=1,drop=r'flame|dashboard|gear$|_wheel$|^rect|_light|^box$x|^Object\.00[67]',roles={'fus':r'geardoor|^Object$|^Object\.00[13458]|air_int','gear':r'strut','wheel':r'gear$|wheel$','wing':r'^Object\.002','glass':r'^Object\.009|^cockpit'},
 sort=lambda o,p,n,name:'fin' if name=='fuselage' and p.z>.75 and p.x>.5 else 'tail' if name=='fuselage' and abs(p.y)>.95 else None,own=('#f7f8f8','#1d4b8f'),kind='s',paint=pt38,
 parts=lambda c:([c.Q.fire((c.X(5.2),s*.335,c.Z(.335)),.30,1.9) for s in(-1,1)],c.Q.xray(c.fus,c.X(-2.0),c.X(2.6),n=3,k=.55,zk=.42),c.Q.tank((c.X(-1.6),0,c.Q.Probe(c.by('fus')).bot(c.X(-.4))-.32),3.1,.25,part='h',fins=0)),tris=12000)
def pconc(c):
    c.b(line(c,[(0,.42),(.3,.60),(.7,.56),(1,.60)],[(0,.0),(.1,.05),(.3,.055),(1,.05)],c.fus&(c.x>c.X(-22.4))&(abs(c.ny)>.4)));m=c.fin|(c.fus&(c.z>c.Z(2.75))&(c.x>c.X(11)))
    for a,w in((0,1.5),(2.6,.6),(4.1,.35)):c.b(m*c.edge(w/2-abs(c.x-c.X(20.4)-a-(c.z-c.Z(2.7))*.95),.05))
R['concorde']=dict(project=1,src=['Concorde/Models/concorde.ac'],drop=r'^Cabin|^Cockpit|Inside|closed$|Actuat|Cylinder|Piston|Suc|^Inner.*[Dd]oor|Shock|Heat|Reheat|[Ff]lame',roles={'glass':r'[Ww]indow|[Gg]lass|[Vv]isor|^Screen|^Side$|^Front_','wheel':r'wheels2?$|^Fwheel','gear':r'hub$|^F(ram|strut)|strut$|ram$|piston$','eng':r'^Engine|^Intake|^Back','ex':r'^Nozzle','wing':r'ailaron|[Ww]ing','fin':r'rudder','fus':r'^Hull|^Nose|door'},
 sort=lambda o,p,n,name:None if name!='Hull' else 'wing' if abs(p.y)>1.55 else 'fin' if p.z>2.6 and p.x>10 else 'fus',own=('#fbfbf8','#20325c'),kind='s',paint=pconc,
 parts=lambda c:([c.Q.fire((c.X(16.2),y,c.Z(-.93)),.56,4.6) for y in(-6.1,-4.79,4.77,6.09)],c.Q.xray(c.fus,c.X(-14),c.X(12),n=5,k=.7),c.Q.door(c.fus,c.X(-21.2+2.4),c.X(-15.9),c.Z(-.35),c.Z(1.55))),tris=20000)
def per2(c):c.b(line(c,[(0,.50),(.3,.50),(.7,.50),(1,.50)],[(0,.10),(.7,.10),(1,.08)],c.fus));c.b(c.fin*c.edge(.30-abs(c.z-(c.geo['H']-1.0)),.015));tips(c,.97)
R['er2']=dict(src=['Lockheed-U-2S/Models/u-2s.ac'],drop=r'^Fuso|^Drift|^Line|^GPS|^Sensors$',roles={'glass':r'^Canopy_G|^Cockpit_Front','fus':r'^canopy|^ajouts|^air$|^porte|^Antenn|^Airbrake','wing':r'^ailes$|^volet|^Spoiler','fin':r'^direction'},sort=lambda o,p,n,name:'fin' if name=='fuselage' and p.z>2.75 and p.x>5 else 'wing' if name=='ajouts' and abs(p.y)>1.3 else None,asparts={'h':r'^Wing-Pods'},
 own=('#f8f9f8','#2a5caa'),kind='s',paint=per2,smooth=1,parts=lambda c:(c.Q.fire((c.X(8.72),0,c.Z(1.72)),.34,1.3),c.Q.xray(c.fus,c.X(-4.2),c.X(5.0),n=3,k=.62)),tris=15000)
def fixsr(obs,K,Q):
    K.body([(-14.42,1.40,.80,.46,2.4,3),(-13.7,1.66,.80,.64,2.4,3),(-12.95,1.67,.86,.66,2.4,3),(-12.45,1.62,.95,.60,2.4,3)],'glass',role='glass');K.body([(-5.2,1.30,.0,1.62,1,1),(-3.6,1.38,.0,1.80,1,1),(0,1.38,.0,1.86,1,1),(5,1.34,.0,1.86,1,1)],'white',role='fus',seg=40);K.OUT[-1].data.materials.clear()
def psr71(c):
    c.b(c.fus*c.edge(.035-abs(c.ay-1.05),.01)*(c.nz>.3)*(c.x>c.X(-9))*(c.x<c.X(8)));c.b(c.wing*c.edge(.03-abs(c.span-.93)*c.geo['semi'],.01));c.b(c.fin*c.edge(.03-abs(c.z-(c.geo['H']-.55)),.01))
R['sr71']=dict(src=['SR71-BlackBird/Models/SR-71-Blackbird-Base.ac','SR71-BlackBird/Models/SR-71A-Blackbird.ac'],project=1,fix=fixsr,drop=r'^RF-|Verin|Instr|Siege|[Ff]lame|Post[Cc]omb|PC|^sphere|Pilote|Parach|^cylinder\.0(12|1[4-9])$x',
 sort=lambda o,p,n,name:'glass' if o.get('role')=='glass' or(-15.5<p.x<-14.3 and p.z>1.02 and abs(p.y)<.6) else 'wheel' if 'Roue' in name else 'gear' if re.search('Train|JambePr',name) else 'glass' if re.search('[Vv]errier|[Vv]itr|[Gg]lass|[Cc]anopy|PareBrise',name) else 'fin' if p.z>1.25 and 2.8<abs(p.y)<4.3 and p.x>4.4 else 'ex' if p.x>7.4 and abs(p.y)>3 and abs(p.y)<5.1 and abs(p.z-.6)<.9 and 'Elevon' not in name and abs(n.x)<.9 and name in('cylinder.004',) else 'eng' if 3.05<abs(p.y)<5.05 and -4.3<p.x<7.6 and(abs(n.y)>.25 or p.x<-1) else 'wing' if abs(p.y)>1.9 and p.x>-2 else 'fus',
 own=('#23272d','#a03030'),kind='s',paint=psr71,smooth=2,parts=lambda c:([c.Q.fire((c.X(8.2),s*3.87,c.Z(.6)),.72,4.2) for s in(-1,1)],c.Q.xray(c.fus,c.X(-7.5),c.X(6.5),n=4,k=.55,wm=.85,zk=.46),lasre(c)),tris=17000)
def lasre(c):
    """a pod on her back, like the one NASA flew in 1997 to try out a rocket engine"""
    f=lambda x:(c.fus.top(c.X(x)) or c.Z(1));x0,x1=.5,8.4;z=f(3)+.1;c.K.body([(c.X(x0),z+.25,z+.25,0),(c.X(x0+1.2),z+.62,z-.02,.42,3,3),(c.X(x0+4.4),z+.75,z-.06,.55,3,3),(c.X(x1-1.2),z+.72,z+.0,.52,3,3),(c.X(x1),z+.60,z+.1,.42,3,3)],'a',part='h');c.K.fin([(z+.55,c.X(3.6),c.X(8.1),.16),(z+2.0,c.X(5.6),c.X(8.0),.16)],'b',part='h')
    for q in(3.2,6.6):c.K.blade([((c.X(q),0,f(q)-.05),(.7,0,0),(0,.1,0)),((c.X(q),0,z+.1),(.7,0,0),(0,.1,0))],'grey',part='h')
def pbae(c):sweep(c,(.50,.46,.46,.62),(.12,.11,.10,.06),(.38,.35,.35,.55),.03);fintop(c,.34,.45);tips(c,.96)
R['bae146']=dict(src=['BAe-146/Models/bae146.ac'],drop=r'^stairs|^antennes$x',roles={'eng':r'^moteurs2?$|^pylones','fan':r'^bol|^helice','wing':r'^flaps|^slat|^ailes$|^aileron','fus':r'^spoiler|^porte'},engines=[(-5.13,-4.09,-2.0,.70,3),(-4.40,-6.69,-2.18,.70,3),(-5.13,4.09,-2.0,.70,3),(-4.40,6.69,-2.18,.70,3)],own=('#fbfbf8','#2c7a4b'),kind='j',paint=pbae,
 parts=lambda c:(c.Q.fans(c,1.2,yg=1.25),c.Q.winglet(c.tip,1.5),c.Q.xray(c.fus,c.X(-6),c.X(4.5),n=4,k=.62),c.Q.door(c.fus,c.X(4.2),c.X(7.3),c.Z(-2.35),c.Z(-.55))),tris=19000)

# ---------- airliners
from mathutils import Matrix
Z90=lambda x=0,y=0,z=0:Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(90),4,'Z')
T=lambda x=0,y=0,z=0:Matrix.Translation((x,y,z))
def jet(w,eng,wz,tx,tz,fx,fz,wx=(-99,99),names={}):
    """sorts the faces of an airliner: w is half the width of her body, wz the top of the wing at the root, tx and tz where the tail starts, fx and fz where the fin does"""
    def f(o,p,n,name):
        for k,v in names.items():
            if re.search(k,name):return v
        if o.get('role')in('wheel','gear','glass','fan'):return None
        for x,y,z,R,L in eng:
            if abs(p.y-y)<R*1.18 and x-.6<p.x<x+L*1.25 and z-R*1.3<p.z<z+R*1.15:return 'eng' if not(math.hypot(p.y-y,p.z-z)<R*.86 and p.x<x+L*.4 and abs(n.x)>.35) else 'fan'
        if p.x>fx and p.z>fz and abs(p.y)<w*.33:return 'fin'
        if p.x>tx and abs(p.y)>w*.3 and p.z>tz and(abs(n.z)>.8 or abs(p.y)>w*.75):return 'tail'
        if abs(p.y)>w*1.04 and p.x>wx[0]:return 'wing'
        return 'fus'
    return f
def pfin(c,k,lean,pinw=.05,belly=None,cheat=None):
    fintop(c,k,lean,pinw)
    if belly:under(c,belly)
    if cheat:pin(c,*cheat)
def cock(c,x0,x1,z0,z1,l=.4):c.fix(c.fus*(c.x>c.X(x0))*(c.x<c.X(x1))*(c.z>c.Z(z0))*(c.z<c.Z(z1))*(c.l<l),'#1b2730')
def jparts(c,k,wl,x0,x1,n,dx,dz,down=1,out=0,xk=.62,yg=1.6,**q):
    """what every jet gets: bigger fans, winglets, tanks inside, and a freight door"""
    c.Q.fans(c,k,down=down,out=out,yg=yg)
    if wl:c.Q.winglet(c.tip,wl,**q)
    c.Q.xray(c.fus,c.X(x0),c.X(x1),n=n,k=xk);c.Q.door(c.fus,c.X(dx[0]),c.X(dx[1]),c.Z(dz[0]),c.Z(dz[1]))
def doors(c,xs,z0,z1,w):
    for x in xs:c.shade(c.fus*(abs(c.ny)>.3)*c.box(c.X(x-w/2),c.X(x+w/2),c.Z(z0),c.Z(z1),.12,.03),.62)
def p320(c):
    m=c.fus|c.fin
    c.b((c.fin|(c.fus&(c.x>c.X(9))))*c.edge((c.x-c.X(12.6))-(c.Z(3.2)-c.z)*.55+0*c.y,.03)*(c.z>c.Z(-1.9)));c.a((c.fin|(c.fus&(c.x>c.X(9))))*c.edge(.16-abs((c.x-c.X(13.4))-(c.Z(3.2)-c.z)*.55),.03));c.win(c.X(-13.2),.533,46,c.Z(.32),.24,.36,skip=(14,15));pan(c,[(-17.42,.31),(-16.98,.31),(-16.42,.98),(-16.38,1.26),(-16.6,1.24)],[(-16.86,.30),(-16.34,.92),(-16.12,1.26),(-15.98,1.26),(-16.10,.26)],[(-16.02,.26),(-15.90,1.24),(-15.70,1.20),(-15.48,.70),(-15.56,.28)]);c.a(c.fus*c.edge(.03-c.ay,.01)*(c.x<c.X(-15.6))*(c.z>c.Z(.2))*(c.z<c.Z(1.5)));doors(c,(-13.85,11.9),-.62,1.02,.82);c.b(c.eng*c.edge(c.Z(-2.35)-c.z,.03))
E320=[(-7.45,y,-2.28,1.02,3.7) for y in(-5.7,5.7)]
R['a320']=dict(project=1,src=['A320-family/Models/Fuselage/res/A320-216.ac','A320-family/Models/Fuselage/res/CFM56.ac'],drop=r'Sharklet|sharklet|Cable|\.Inner$|Cockpit|Light|Logo|^Rat|Door.*Inner|Slide',roles={'wheel':r'Wheels','gear':r'^[MN]LG(?!Gear)','fus':r'GearDoor'},sort=jet(2.0,E320,.2,12.9,.1,11,2.0,names={'^Fan|^Intake|Spinner|Blade':'fan','^[NM]LG.*Door':'fus'}),engines=E320,own=('#fbfbf9','#0e7c86'),kind='j',paint=p320,parts=lambda c:jparts(c,1.17,2.3,-9,8.5,4,(-13.0+1.5,-8.4),(-.75,1.25)),tris=22000)
def p787(c):
    c.b((c.fin|(c.fus&(c.x>c.X(19))))*c.edge((c.x-c.X(24.6))+(c.z-c.Z(5.5))*-.45+1.6*np.sin((c.z-c.Z(3))*.35),.05));under(c,[(0,.0),(.3,.13),(.7,.20),(.9,.42),(1,.9)]);c.win(c.X(-23.6),.61,77,c.Z(2.1),.28,.46,skip=(12,13,36,37,60,61));pan(c,[(-28.0,1.80),(-27.42,1.84),(-26.86,2.42),(-27.05,2.52)],[(-27.32,1.84),(-26.78,2.38),(-26.1,2.34),(-25.88,1.92),(-26.5,1.74)]);c.a(c.fus*c.edge(.035-c.ay,.01)*(c.x<c.X(-26))*(c.z>c.Z(1.7))*(c.z<c.Z(2.7)));doors(c,(-24.6,-15.6,-1.0,13.6),1.02,2.92,1.07);c.b(c.eng*c.edge(c.Z(-1.55)-c.z,.05))
E787=[(-7.95,y,-.8,1.75,4.9) for y in(-9.72,9.72)]
R['b787']=dict(project=1,src=[('b789',Z90(0,.5)),('787-8/Models/787-8.ac',T(.2)),('787-8/Models/787-8.ac',T(-2.95))],only={},pick=[None,r'^(Left|Right)(Wheel|Gear)|^RGear',r'^N(ose|Gear)'],drop=r'[Ll]ight|beacon|strobe|WheelWell',roles={'wheel':r'Wheel(Front|Back)?$','gear':r'Gear'},sort=jet(2.85,E787,1.0,26.5,2.2,20,4.0),engines=E787,own=('#fafafa','#43368c'),kind='j',paint=p787,parts=lambda c:jparts(c,1.15,3.4,-17,15,5,(-23.6+4,-15.2),(.85,3.35)),tris=20000)
def p350(c):
    fintop(c,.02,.6,0);c.a(c.fin*c.edge(.35-abs((c.z-c.finb)-(c.x-c.finx)*.62+1.2),.05));c.a(c.fin*c.edge(.12-abs((c.z-c.finb)-(c.x-c.finx)*.62+2.2),.05));c.b(c.wing&(c.z>c.Z(5.6))&(c.span>.93));c.a(c.fin*(c.z<c.Z(6.0)));c.a(c.tail);doors(c,(-22.5,-12.9,1.9,14.4+3.6),2.75,4.7,1.07);c.b(c.eng*c.edge(c.X(-4.5)-c.x,.03));c.win(c.X(-21.4),.635,71,c.Z(3.93),.27,.42,skip=(9,10,30,31,53,54))
E350=[(-5.35,y,1.0,1.72,5.2) for y in(-10.4,10.4)]
R['a350']=dict(project=1,src=[('a359',Z90(0,.25)),('787-8/Models/787-8.ac',T(3.3,0,2.62)),('787-8/Models/787-8.ac',T(-2.3,0,2.62))],pick=[None,r'^(Left|Right)(Wheel|Gear)|^RGear',r'^N(ose|Gear)'],drop=r'[Ll]ight|beacon|strobe|WheelWell',roles={'wheel':r'Wheel(Front|Back)?$','gear':r'Gear|^Cube_030','fan':r'^fan_eng','glass':r'^Windshield$','fus':r'^cabin_win|^Fuselage'},sort=jet(3.0,E350,3.0,26,4.2,20,7.0),engines=E350,own=('#fbfbfa','#8a1c3c'),kind='j',paint=p350,parts=lambda c:jparts(c,1.15,2.2,-15,16,5,(-20.6+3,-13.2),(2.55,5.2)),tris=22000)
def p747(c):
    c.b((c.fin|(c.fus&(c.x>c.X(18))))*c.edge((c.x-c.X(23.0))-(c.z-c.Z(4.0))*.62,.05));under(c,[(0,.12),(.2,.16),(.7,.16),(.9,.10),(1,0)]) if 0 else pin(c,[(0,.32),(.25,.30),(.7,.30),(1,.62)],.035);c.win(c.X(-25.2),.508,104,c.Z(1.55),.24,.36,skip=(8,9,28,29,52,53,72,73,96,97));c.win(c.X(-19.7),.508,29,c.Z(4.0),.24,.36,skip=(9,10));doors(c,(-20.9,-10.7,1.5,11.6,23.8),.45,2.40,1.07);doors(c,(-14.9,),3.0,4.7,.8)
E747=[(-4.35,-13.45,-2.6,1.32,4.6),(3.45,-21.25,-2.05,1.32,4.6),(-4.35,13.45,-2.6,1.32,4.6),(3.45,21.25,-2.05,1.32,4.6)]
R['b747']=dict(project=1,keep=r'^nosecone',src=[('b744',Z90(0,-.1)),'747-400/Models/747-400_gear.ac'],drop=r'cockpit|[Ll]ight|beacon|strobe|door_00|_door|[Ww]ell',roles={'wheel':r'^[bw]lg\.|Wheels','gear':r'[bw]lg|Gear|^Mesh','fan':r'^Blades'},sort=jet(3.3,E747,.3,29,1.6,21,5.0),engines=E747,own=('#fbfbfa','#c5202c'),kind='j',paint=p747,parts=lambda c:jparts(c,1.17,3.2,-16,17,5,(-21.8+3,-14.4),(.15,2.9)),tris=22000)
def p380(c):
    fintop(c,.0,.55,0);c.b((c.fin|(c.fus&(c.x>c.X(22))))*c.edge((c.x-c.X(26.5))-(c.z-c.Z(8))*.55,.06));under(c,[(0,0),(.25,.10),(.7,.13),(.88,.35),(1,.8)]);c.win(c.X(-21.5),.533,92,c.Z(3.75),.24,.36,skip=(6,7,27,28,50,51,76,77));c.win(c.X(-19.5),.533,84,c.Z(6.3),.24,.36,skip=(8,9,40,41,70,71));cock(c,-27.5,-23.2,2.9,5.5)
E380=[(-5.04,-14.97,1.67,1.92,5.9),(3.24,-25.53,2.66,1.92,5.9),(-5.04,14.77,1.67,1.92,5.9),(3.24,25.34,2.66,1.92,5.9)]
R['a380']=dict(clean=1,src=[('a380',Z90()),('A380/Models/a380.ac',T(-34.6,0,-1.2))],pick=[None,r'tyre|strut|axle|hub'],drop=r'[Ll]ight|beacon|strobe|[Gg]lass',roles={'wheel':r'tyre','gear':r'strut|axle'},sort=jet(3.55,E380,3.0,30,5.2,23,9.0),engines=E380,own=('#fbfbf9','#17386b'),kind='j',paint=p380,parts=lambda c:jparts(c,1.15,3.2,-15,16,5,(-20.5+4,-12.2),(2.55,5.0)),tris=24000)
def squash(o,p):
    """an An-124 out of an An-225. Antonov made the big one by stretching the small one: longer body, more wing in the middle, two more engines"""
    x,y,z=p;q=abs(y);sg=1 if y>0 else -1
    if q>3.4 and x<33:
        k=min(1,max(0,(q-3.4)/7.8));q-=7.5*k;x-=3.45*k;z+=.55*k
    elif q>3.4:pass
    x+=max(0,min(7,(-6-x)/12*7)) if x<-6 else 0;x-=max(0,min(6,(x-22)/10*6)) if x>22 else 0;return Vector((x,sg*q,z))
from mathutils import Vector
def fix124(obs,K,Q):
    for o in list(obs):
        if o.name.startswith(('Engine-RI','Engine-LI')) or re.search(r'TailPlane|TailFin|Rudder|Elevator|Logo|Stripes|MG-[67]-|Pylon-.I',o.name) or(o.name.startswith('Engine') and any(abs(abs(v.co.y)-9.5)<1.7 for v in o.data.vertices)):obs.remove(o);bpy.data.objects.remove(o);continue
        for v in o.data.vertices:
            v.co=squash(o,v.co)
            if o.get('was')=='Fuselage' and -7<v.co.x<13:v.co.z=min(v.co.z,5.62)
    K.fin([(5.3,25.5,39.6,.105),(8.0,29.0,40.6,.105),(15.9,35.2,42.2,.10),(16.1,35.6,42.2,.09)],'white',role='fin')
    K.wing([(0,31.2,39.6,5.1,.11),(3.2,32.4,40.2,5.05,.11),(14.2,38.4,42.4,4.9,.10)],'white',role='tail')
    for o in K.OUT:o.data.materials.clear()
import bpy
def p124(c):
    under(c,[(0,.36),(.2,.30),(.8,.30),(1,.42)]);c.fix(c.fus*0,'#ffffff');c.fintop=0;c.b(c.fin*c.edge(.9-abs((c.z-c.finb)-6.0),.05));cock(c,-17.5,-13.8,3.9,5.1);c.win(c.X(-16.35),.75,3,c.Z(4.55),.5,.55);c.b(c.eng*c.edge(c.Z(.2)-c.z,.05)*0)
E124=[(-4.6,-9.8,1.3,1.55,5.0),(-.5,-17.4,1.0,1.55,5.0),(-4.6,9.8,1.3,1.55,5.0),(-.5,17.4,1.0,1.55,5.0)]
R['an124']=dict(gap=.03,src=['AN-225/Models/AN225-003-002d14.ac'],fix=fix124,project=1,drop=r'Logo|Stripes|Interior|^CP-|[Ll]ight|Placard',roles={'wheel':r'Tyre|Wheel(?!Well)','gear':r'(MG|NG)-(?!Wheel)','fan':r'Fan'},sort=jet(3.7,E124,3.0,30,4.0,26,6.6,names={'^Fuselage-Windows':'glass','Engine-..-Fan':'fan'}),cull=1,engines=E124,own=('#f6f7f7','#2d5ca6'),kind='j',paint=p124,parts=lambda c:(c.Q.fans(c,1.17,yg=2.5),c.Q.winglet(c.tip,3.0),c.Q.xray(c.fus,c.X(-4),c.X(16),n=4,k=.6),c.Q.swing(c,[((c.X(-13.2),0,0),(-1,0,0)),((0,0,c.Z(3.35)),(0,0,-1))],(c.X(-13.6),0,c.Z(3.35)),'Y',64),hold(c,-13.2)),tris=20000)
def p737(c):
    c.b((c.fin|(c.fus&(c.x>c.X(11))))*c.edge((c.x-c.X(13.4))-(c.z-c.Z(2.4))*.62,.04));under(c,[(0,.05),(.3,.17),(.7,.20),(.9,.40),(1,.8)]);cock(c,-19.4,-16.9,.9,2.3);c.b(c.eng*c.edge(c.Z(-1.35)-c.z,.03))
E737=[(-6.0,y,-1.1,1.0,3.9) for y in(-4.83,4.83)]
R['b737']=dict(src=[f'737NG/Models/{f}.ac' for f in('737-800','LWing','RWing','HorzStab','VertStab','winglet','nosegear')],drop=r'^windows.|[Ll]ight',roles={'glass':r'^windows$','wheel':r'tyre|rim','gear':r'strut|link|axle|steer|Circle','eng':r'^engnose|^No2|^lreverserib|^rhnacascoop|ductinner','fan':r'^fan(?!fair)','ex':r'^engcore|^tailpipe','wing':r'^obwing|^winginbd|^panel|^rhpanel|^spoiler|^lowerpanel|^rhlower|^slat|winglet|flap|fairing|aileron','fin':r'^vstab|^rudder','tail':r'stab|elev'},project=1,sort=lambda o,p,n,name:'wing' if 'winglet' in name else None,engines=E737,own=('#fbfbf9','#e2711d'),kind='j',paint=p737,pitch=0,parts=lambda c:jparts(c,1.16,2.6,-9.5,9.5,4,(-13.4+1.8,-8.3),(-.5,1.55)),tris=21000)
# ---------- the first three, done again the same way
def p172(c):sweep(c,(.58,.50,.46,.60),(.30,.24,.15,.06),(.28,.29,.33,.53),.045);finrake(c,[(.75,.34),(1.12,.09)],.62);tips(c);spats(c)
R['c172']=dict(src=['c172p/Models/c172-common.ac'],drop=r'Fast|[Bb]lur|[Dd]isc|HotSpot|Hotspot|GROUP_|interiour|glovebox|[Pp]anel|handle|light|courtesy|blocker|Plane|Off|radiator|cable|DomeS|TieDown',roles={'glass':r'^glas|^leftwindow|^rightwindow'},own=('#faf8f2','#1f5fae'),paint=p172,parts=lambda c:(cowl(c,c.x0,c.x0+.85,.9),prop(c,3),c.Q.tips(c.tip,1),scoop(c,c.x0+.15,0,.9),pod(c,c.x0+1.65,c.x0+4.2,.34,.24)),tris=17000)
def pspit(c):
    W=lambda s,a:np.sin(c.x*1.7*s+a+1.3*np.sin(c.y*1.1*s+a)+c.z*1.4)+np.sin(c.y*1.5*s-c.x*.8+2.1*a+.9*np.sin(c.x*1.2*s));up=(c.nz>-.25)|((c.fus|c.fin)&(c.H>.36));c.b(c.edge(W(1,.6)-.15,.05)*up);sky=(c.wing|c.tail)&(c.nz<-.05);c.fix((c.fus|c.eng)*c.edge(.34-c.H,.03),'#9fb0b3');c.fix(sky,'#9fb0b3');c.fix(c.fus*c.edge(.23-abs(c.x-c.X(c.x1-2.25)),.01)*(c.H>-.3),'#d7dcc4')
def mkspit(K,Q):
    import ac3d;M=D+'spitfireIX/Models/';kind=lambda l,k:[(o.data.materials.clear(),o.data.materials.append(K.mat(k)),o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))) for o in l];mv=lambda l,m:[o.data.transform(m) for o in l];tag=lambda l,part='',until='',role='part':[o.__setitem__(k,v) for o in l for k,v in(('part',part),('until',until),('role',role))]
    o=ac3d.load(M+'spitfire9.ac',skip=lambda n:n.startswith(('lftip','exttip','wheel14')) or re.search('nterior|instr|panel|seat|stick|pedal',n));tag(o)
    for s,l in((-1,'L'),(1,'R')): # the wheels, folded down the way the simulator does it
        c=Vector((3.085,s*.713,-.63));a=Vector((3.133-3.042,s*(.580-.606),-.647+.6228)).normalized();mv([x for x in o if x.name in(f'gear.{l}',f'wheel.{l}',f'wheel1.{l}')],Matrix.Translation(c)@Matrix.Rotation(math.radians((95 if s<0 else -95)),4,a)@Matrix.Translation(-c))
    old=ac3d.load(M+'Propeller/propeller.ac',texdir=M);mv(old,T(.80,0,.125));new=ac3d.load(M+'Propeller/5propeller.ac',texdir=M);mv(new,T(.86,0,.125));kind(old+new,'blade');tag(old,'','p','prop');tag(new,'p')
    t=ac3d.load(M+'stores/90gal.ac');mv(t,T(3.1373,0,-.779));kind(t,'grey');tag(t,'t')
    for s in(-1,1):
        p=ac3d.load(M+'stores/wingpylon.ac');mv(p,T(3.197,s*2.0216,-.5928));kind(p,'grey');k=ac3d.load(M+'stores/modXXX.ac');mv(k,T(3.21,s*2,-.957));kind(k,'wood');tag(p+k,'h')
    for x in o:
        if x.name.startswith('cool'):x['until']='c'
    K.OUT+=o+old+new+t+[x for x in bpy.data.objects if x['part']=='h']
def cools(c):
    for o in list(c.obs):
        if o['until']=='c':c.Q.copy(o,'c',f=lambda v,w=[q.co.copy() for q in o.data.vertices]:Vector((v.x+(v.x-min(p.x for p in w))*.18-.05,(min(p.y for p in w)+max(p.y for p in w))/2+(v.y-(min(p.y for p in w)+max(p.y for p in w))/2)*1.15,max(p.z for p in w)+(v.z-max(p.z for p in w))*1.45)))
R['spitfire']=dict(make=mkspit,project=1,cull=1,drop=r'[Ll]ight|gunsight|mirror$x',roles={'glass':r'glass','wheel':r'^wheel','gear':r'^gear','ex':r'^exh','wing':r'[Ww]ing|^cool|flap|ailer|radiat','tail':r'elev|stab|tailplane','fin':r'rudder|^fin'},sort=lambda o,p,n,name:None if o.get('role')in('part','prop') or re.search('glass|^wheel|^gear|^exh|^cool',name) else 'fin' if p.x>7.9 and p.z>.72 and abs(p.y)<.25 else 'tail' if p.x>7.2 and abs(p.y)>.3 and p.z>-.2 else 'wing' if abs(p.y)>.62 or name.startswith('wing') else 'fus',own=('#6b777c','#4e5b3f'),paint=pspit,pitch='tail',parts=lambda c:(cowl(c,c.x0+.75,c.x0+2.55,1.05,ex=.5),cools(c)),tris=18000)

# ---------- built from the makers' published sizes, because nobody had shared a model
def gear(K,x,y,r,z0,w=None,legx=0,twin=0,fork=1,rake=0,m='leg',lr=.045):
    """a wheel on a leg"""
    for s in((-1,1) if y else(1,)):
        for d in((-twin,twin) if twin else(0,)):K.wheel((x,s*y+d,r),r,w or r*.7,role='wheel')
        K.tube([(x+legx,s*(y-rake),z0),(x+legx*.4,s*y,r*2.15 if not twin else r*1.6),(x,s*y,r)],lr,m,end=None,role='gear')
def shape(K,cuts,wing,tail,fin,wt=.13,wtip=.25,fx=None,ftip=.12):
    K.body(cuts,'white',role='fus',seg=44,step=(cuts[-1][0]-cuts[0][0])/70);K.wing(wing,'white',tip=wtip,role='wing');K.wing(tail,'white',tip=ftip,role='tail');K.fin(fin,'white',tip=ftip,role='fin')
    for o in K.OUT:
        if o['role'] in('fus','wing','tail','fin'):o.data.materials.clear()
def nac(K,cuts,y):
    for s in(-1,1):K.body(cuts,'white',y=s*y,role='eng',seg=30);K.OUT[-1].data.materials.clear()
def pan(c,*polys):
    """window glass"""
    for p in polys:c.fix(c.fus*c.poly([(c.X(x),c.Z(z)) for x,z in p]),'#1b2730')
def jetpod(K,x,y,z,R,L,pyl=None):
    """a turbofan on the back of a business jet"""
    for s in(-1,1):
        K.lathe([(0,R*.80),(-.02*L,R*.86),(.0,R*.94),(.06*L,R*1.0),(.22*L,R*1.05),(.48*L,R*1.0),(.78*L,R*.78),(.80*L,R*.70)],(x,s*y,z),'white',role='eng',seg=28,sm=3);K.OUT[-1].data.materials.clear();K.lathe([(-.015*L,R*.80),(-.02*L,R*.86),(.0,R*.94),(.03*L,R*.985)],(x-.004,s*y,z),'chrome',role='trim',seg=28);K.lathe([(.0,R*.82),(.12*L,R*.80)],(x,s*y,z),'dark',role='trim',seg=28);K.lathe([(.12*L,R*.80),(.12*L,R*.25),(.02*L,.01)],(x,s*y,z),'fan',role='trim',seg=28);K.lathe([(.74*L,R*.60),(.90*L,R*.50),(.90*L,R*.40),(.80*L,R*.3)],(x,s*y,z),'burnt',role='trim',seg=24);K.lathe([(.80*L,R*.26),(1.0*L,.01)],(x,s*y,z),'burnt',role='trim',seg=20)
        if pyl:x0,x1,yi,zi=pyl;K.blade([((x0,s*yi,zi),(x1-x0,0,0),(0,0,R*.13)),((x0+.05,s*(y-R*.8),z),(x1-x0-.1,0,0),(0,0,R*.10))],'white',role='eng');K.OUT[-1].data.materials.clear()
def ptour(c):
    c.b(line(c,[(0,.42),(.3,.42),(.7,.50),(1,.62)],[(0,.26),(.25,.24),(.7,.14),(1,.05)]));c.b(c.fin*c.edge(c.z-(c.geo['H']-.34),.01));tips(c,.9);c.shade(c.fus*c.edge(.004-abs(c.x-c.X(1.42)),.003),.6);c.b(c.fus*c.edge(c.X(1.35)-c.x,.01)*(c.H>.82))
def mktour(K,Q):
    shape(K,[(.30,1.30,.90,.24,2.6,2.6),(.42,1.36,.80,.36,2.8,2.8),(.8,1.44,.68,.47,3,3),(1.4,1.52,.60,.53,3,3),(2.4,1.54,.56,.56,3,3.2),(3.4,1.52,.58,.54,2.8,3.2),(4.4,1.45,.72,.40,2.6,3),(5.4,1.37,.90,.24,2.4,2.6),(6.15,1.32,1.04,.09,2.2,2.4)],[(0,2.02,3.46,.70,.15),(.5,2.02,3.46,.70,.15),(3.96,2.05,3.42,1.07,.13)],[(0,5.45,6.30,1.22,.10),(.12,5.45,6.30,1.22,.10),(1.42,5.62,6.28,1.22,.09)],[(1.20,4.75,6.30,.05),(1.45,5.35,6.42,.09),(2.13,5.88,6.50,.08)],wtip=.18)
    K.body([(1.55,1.50,1.40,.03,2,2),(1.95,1.86,1.42,.40,2.2,3),(2.35,2.03,1.42,.50,2.2,3),(2.9,2.04,1.42,.50,2.2,3),(3.5,1.84,1.42,.40,2.2,3),(4.15,1.50,1.38,.06,2,2)],'glass',role='glass');K.body([(2.40,2.055,1.4,.512,2.2,3),(2.46,2.06,1.4,.514,2.2,3)],'metal',role='trim');K.body([(1.66,1.54,1.38,.20,2.2,3),(1.92,1.55,1.38,.47,2.2,3),(3.7,1.54,1.38,.46,2.2,3),(4.2,1.49,1.36,.12,2,2)],'dark',role='trim')
    K.prop((.24,0,1.12),.89,2,role='prop',turn=.3);K.lathe([(-.24,0),(-.22,.05),(-.12,.11),(.02,.14),(.08,.14)],(.24,0,1.12),'metal',role='prop',sm=3)
    for s in(-1,1):K.body([(.292,1.24,1.04,.09,3,3),(.31,1.24,1.04,.09,3,3)],'dark',y=s*.17,role='trim')
    gear(K,2.98,1.02,.20,.75,rake=.18);gear(K,1.02,0,.18,.75,lr=.035);K.tube([(.95,.2,.72),(.98,.2,.52),(1.12,.2,.5)],.03,'burnt',role='trim')
R['airtourer']=dict(make=mktour,project=1,cull=0,own=('#f7f3e6','#d8901d'),paint=ptour,hubs=[(.24,0,1.12,.89,.14)],parts=lambda c:(cowl(c,.33,1.38,.8),prop(c,3,grow=1.0),c.Q.tips(c.tip,.8),scoop(c,.55,0,.75),legs(c,1.3)))
def pvan(c):
    c.b(line(c,[(0,.40),(.2,.33),(.6,.36),(1,.60)],[(0,.20),(.2,.15),(.6,.12),(1,.10)]));pin(c,[(0,.24),(.2,.22),(.6,.26),(1,.52)],.035);fintop(c,.46,.35);tips(c,.95)
    pan(c,[(1.72,1.98),(2.46,2.52),(2.52,2.52),(2.52,2.0),(2.0,1.93)],[(2.62,1.72),(2.62,2.22),(3.22,2.22),(3.22,1.68)]);[pan(c,[(x,1.70),(x,2.20),(x+.62,2.20),(x+.62,1.70)]) for x in(3.36,4.12,4.88)];pan(c,[(5.62,1.74),(5.62,2.18),(6.0,2.14),(6.12,1.78)])
    d=c.fus&(c.ny<-.3);c.shade(d*c.box(c.X(4.02),c.X(5.56),c.Z(.92),c.Z(2.3),.08,.022),.5);c.shade(c.fus*(abs(c.ny)>.3)*c.box(c.X(2.52),c.X(3.30),c.Z(1.0),c.Z(2.3),.08,.02),.5)
def mkvan(K,Q):
    shape(K,[(.42,1.72,1.22,.30,3,3),(.55,1.78,1.10,.42,3.4,3),(1.0,1.86,.96,.54,3.6,3.4),(1.6,1.95,.84,.64,4,4),(1.8,2.06,.80,.67,4,4.5),(2.5,2.50,.76,.70,4.5,5),(3.2,2.55,.75,.71,5,5),(5.4,2.52,.76,.71,5,5),(6.4,2.42,1.05,.58,4,4.4),(7.6,2.28,1.50,.36,3.4,3.6),(8.6,2.15,1.86,.14,3,3)],[(0,2.80,4.42,2.56,.15),(.7,2.80,4.42,2.56,.15),(5.2,2.84,4.40,2.68,.14),(6.14,3.02,4.34,2.70,.12)],[(0,7.75,8.88,2.06,.10),(.2,7.75,8.88,2.06,.10),(2.35,7.98,8.86,2.06,.09)],[(2.1,6.2,8.70,.03),(2.45,7.25,8.86,.08),(3.89,8.18,9.0,.09)],wtip=.4)
    for s in(-1,1):K.blade([((3.45,s*.68,.98),(.26,0,0),(0,0,.035)),((3.42,s*3.05,2.55),(.24,0,0),(0,0,.035))],'white',role='strut');K.OUT[-1].data.materials.clear();K.body([(.40,1.62,1.40,.10,3,3),(.43,1.62,1.40,.10,3,3)],'dark',y=s*.19,role='trim')
    K.prop((.34,0,1.47),1.05,2,role='prop',turn=.3);K.lathe([(-.30,0),(-.28,.06),(-.15,.13),(.02,.165),(.09,.165)],(.34,0,1.47),'metal',role='prop',sm=3);gear(K,4.55,1.38,.29,1.0,rake=.72,lr=.06);gear(K,1.28,0,.24,1.0,lr=.045);K.tube([(1.1,.25,.98),(1.12,.25,.80),(1.3,.25,.76)],.04,'burnt',role='trim')
R['airvan']=dict(make=mkvan,project=1,cull=0,own=('#fbf9f2','#c4611d'),paint=pvan,hubs=[(.34,0,1.47,1.05,.165)],parts=lambda c:(cowl(c,.44,1.6,1.0),prop(c,3,grow=1.0),c.Q.tips(c.tip,.95),scoop(c,.68,0,1.0),pod(c,2.0,6.0,.54,.30)))
def bon(z=0):return lambda dx:None
def pbon(c):
    sweep(c,(.50,.46,.44,.58),(.16,.15,.12,.06),(.36,.33,.33,.48),.035);fintop(c,.30,.5);tips(c,.94)
    pan(c,[(1.98,1.70),(2.62,2.06),(2.78,2.12),(2.70,1.68),(2.30,1.62)],[(2.82,1.66),(2.90,2.00),(3.52,2.02),(3.54,1.66)],[(3.64,1.66),(3.62,2.02),(4.24,2.0),(4.36,1.68)],[(4.48,1.70),(4.38,1.98),(4.72,1.92),(5.12,1.72)])
    c.shade(c.fus*(abs(c.ny)>.3)*c.box(c.X(2.76),c.X(3.60),c.Z(.92),c.Z(2.07),.1,.016),.5)
BON=[(1.98,1.72,.68,.585,2.8,3.4),(2.35,1.90,.66,.605,2.7,3.6),(2.75,2.10,.65,.62,2.6,3.8),(3.4,2.145,.64,.625,2.6,4),(4.2,2.12,.66,.60,2.5,4),(4.9,1.98,.74,.52,2.4,3.6),(5.6,1.79,.86,.40,2.3,3.2)]
def mkbon(K,Q):
    shape(K,[(.40,1.50,1.04,.28,2.8,2.8),(.52,1.56,.92,.38,3,3),(.95,1.63,.78,.50,3.2,3.2),(1.5,1.68,.70,.56,3,3.4)]+BON+[(6.6,1.58,1.02,.24,2.2,2.6),(7.75,1.46,1.22,.07,2,2.2)],[(0,2.15,4.42,.74,.15),(.55,2.20,4.40,.76,.15),(1.0,2.36,4.36,.82,.145),(5.10,2.78,3.86,1.28,.12)],[(0,6.92,7.96,1.42,.09),(.15,6.92,7.96,1.42,.09),(1.86,7.32,7.90,1.42,.08)],[(1.40,5.6,7.80,.03),(1.62,6.55,7.95,.08),(2.62,7.38,8.20,.08)])
    K.prop((.32,0,1.27),1.0,3,role='prop',turn=.35);K.lathe([(-.32,0),(-.29,.06),(-.16,.14),(.02,.175),(.10,.175)],(.32,0,1.27),'metal',role='prop',sm=3)
    for s in(-1,1):K.body([(.375,1.44,1.18,.10,3,3),(.41,1.44,1.18,.10,3,3)],'dark',y=s*.2,role='trim');K.tube([(1.15,s*.28,.80),(1.18,s*.28,.62),(1.36,s*.28,.58)],.03,'burnt',role='trim')
    gear(K,3.55,1.48,.22,.85,lr=.04);gear(K,1.30,0,.19,.80,lr=.035)
R['bonanza']=dict(make=mkbon,project=1,cull=0,own=('#f9f6ee','#7a1f2b'),paint=pbon,hubs=[(.32,0,1.27,1.0,.175)],parts=lambda c:(cowl(c,.42,1.7,.95),prop(c,4),c.Q.tips(c.tip,1),scoop(c,.68,0,.9),legs(c)))
def pbar(c):
    sweep(c,(.50,.46,.44,.58),(.18,.15,.12,.06),(.34,.33,.33,.48),.035);fintop(c,.36,.5);tips(c,.94);nacpaint(c,.62);D=.42
    pan(c,*[[(x+D,z) for x,z in p] for p in([(1.90,1.66),(2.62,2.06),(2.78,2.12),(2.70,1.68),(2.30,1.60)],[(2.82,1.66),(2.90,2.00),(3.52,2.02),(3.54,1.66)],[(3.64,1.66),(3.62,2.02),(4.24,2.0),(4.36,1.68)],[(4.48,1.70),(4.38,1.98),(4.72,1.92),(5.12,1.72)])])
def mkbar(K,Q):
    D=.42;shape(K,[(.0,1.28,1.28,0),(.12,1.38,1.14,.13,2,2),(.5,1.50,.98,.29,2.2,2.4),(1.2,1.60,.82,.44,2.6,2.8),(1.9,1.68,.72,.54,2.8,3.2)]+[(x+D,)+tuple(q) for x,*q in[(a[0],a[1],a[2],a[3],a[4],a[5]) for a in BON]]+[(7.2,1.60,1.04,.25,2.2,2.6),(8.45,1.50,1.26,.07,2,2.2)],[(0,2.55,4.95,.76,.16),(.55,2.60,4.93,.78,.16),(1.65,2.95,4.88,.90,.15),(5.76,3.48,4.36,1.34,.12)],[(0,7.55,8.75,1.46,.09),(.15,7.55,8.75,1.46,.09),(2.42,8.12,8.68,1.46,.08)],[(1.45,5.9,8.50,.03),(1.72,7.05,8.68,.08),(2.97,8.12,9.0,.08)])
    nac(K,[(1.86,1.42,1.06,.20,2.8,2.8),(1.96,1.49,.98,.31,3,3),(2.4,1.54,.86,.37,3,3),(3.2,1.52,.80,.36,2.8,3),(4.2,1.32,.84,.24,2.4,2.6),(5.05,1.12,1.0,.04,2,2)],1.68)
    for s in(-1,1):K.prop((1.80,s*1.68,1.24),.97,3,role='prop',turn=.35);K.lathe([(-.30,0),(-.27,.06),(-.15,.13),(.02,.16),(.10,.16)],(1.80,s*1.68,1.24),'metal',role='prop',sm=3)
    gear(K,4.02,1.50,.23,.85,lr=.04);gear(K,1.15,0,.19,.86,lr=.035)
R['baron']=dict(make=mkbar,project=1,cull=0,own=('#fbfaf5','#243b73'),paint=pbar,hubs=[(1.80,y,1.24,.97,.16) for y in(-1.68,1.68)],parts=lambda c:(nacs(c,1.88,3.0,.85,.6),prop(c,4),c.Q.tips(c.tip,1),scoops(c,2.08,.8),legs(c)))
def round_win(c,l,z,w,h):
    for x in l:c.win(c.X(x),1,1,c.Z(z),w,h)
def phon(c):
    m=c.fus|c.fin;up=c.edge(c.z-c.Z(np.interp(c.x,[c.X(q) for q in(0,2.2,4.5,8,10.2,13)],[1.45,1.62,1.98,2.06,1.75,1.55])),.012);c.b(m*up);c.a(m*c.edge(.028-abs(c.z-c.Z(np.interp(c.x,[c.X(q) for q in(0,2.2,4.5,8,10.2,13)],[1.45,1.62,1.98,2.06,1.75,1.55]))-.075),.008))
    pan(c,[(1.38,1.80),(2.18,2.26),(2.60,2.44),(2.72,2.20),(2.92,1.86),(2.3,1.72)]);c.a(c.fus*c.edge(.018-abs(c.x-c.X(2.42)-(c.z-c.Z(2))*.12),.006)*(c.z>c.Z(1.72))*(c.z<c.Z(2.42)));round_win(c,(4.15,4.95,5.75),1.94,.42,.36);c.shade(c.fus*(c.ny<-.3)*c.box(c.X(3.10),c.X(3.78),c.Z(1.0),c.Z(2.32),.1,.018),.5);tips(c,.97)
def mkhon(K,Q):
    shape(K,[(0,1.32,1.32,0),(.2,1.45,1.20,.16,2,2),(.7,1.63,1.02,.34,2.1,2.2),(1.35,1.80,.88,.52,2.2,2.4),(2.0,2.14,.80,.66,2.2,2.6),(2.7,2.42,.76,.74,2.2,2.6),(3.6,2.52,.74,.77,2.2,2.5),(8.0,2.52,.76,.77,2.2,2.5),(9.4,2.48,.98,.64,2.2,2.4),(11.0,2.34,1.45,.36,2.1,2.2),(12.45,2.16,1.86,.05,2,2)],[(0,5.75,7.75,.86,.13),(.6,5.85,7.72,.88,.13),(1.9,6.30,7.70,.98,.125),(5.75,7.18,7.86,1.22,.11)],[(0,11.35,12.62,4.42,.10),(.1,11.35,12.62,4.42,.10),(2.45,12.15,12.86,4.42,.09)],[(2.15,8.7,12.0,.03),(2.6,9.95,12.1,.09),(4.42,11.45,12.62,.10)])
    for s in(-1,1):K.blade([((7.18,s*5.75,1.22),(.68,0,0),(0,0,.05)),((7.34,s*5.92,1.30),(.58,0,0),(0,-s*.035,.03)),((7.78,s*6.06,2.0),(.32,0,0),(0,-s*.022,.0))],'white',role='wing');K.OUT[-1].data.materials.clear();K.blade([((6.75,s*1.70,1.0),(1.35,0,0),(0,.075,0)),((6.95,s*1.70,1.75),(1.30,0,0),(0,.06,0))],'white',role='eng');K.OUT[-1].data.materials.clear()
    jetpod(K,6.35,1.70,2.12,.42,2.75);gear(K,7.35,1.45,.24,.95,lr=.05);gear(K,2.05,0,.20,.85,lr=.04)
R['hondajet']=dict(make=mkhon,project=1,cull=0,own=('#f8f9fa','#2e8f6b'),kind='j',paint=phon,engines=[(6.35,y,2.12,.42,2.75) for y in(-1.70,1.70)],parts=lambda c:jparts(c,1.22,1.25,3.9,8.6,3,(5.15,6.2) if 0 else(3.02,4.3),(1.02,2.3),down=-1,yg=.6,m='b'))
def pcj(c):
    sweep(c,(.42,.42,.44,.60),(.07,.08,.07,.04),(.31,.31,.33,.50),.03);c.b((c.fin|(c.fus&(c.x>c.X(10.6))))*c.edge((c.x-c.X(12.9))-(c.z-c.Z(3))*.62,.02));c.a((c.fin|(c.fus&(c.x>c.X(10.6))))*c.edge(.07-abs((c.x-c.X(13.25))-(c.z-c.Z(3))*.62),.015));tips(c,.96)
    pan(c,[(1.98,1.98),(2.75,2.46),(3.12,2.62),(3.20,2.30),(3.30,2.02),(2.6,1.92)]);c.a(c.fus*c.edge(.02-abs(c.x-c.X(2.86)-(c.z-c.Z(2.2))*.1),.006)*(c.z>c.Z(1.92))*(c.z<c.Z(2.6)));round_win(c,(4.75,5.6,6.45,7.3,8.15,9.0),2.12,.36,.40);c.shade(c.fus*(c.ny<-.3)*c.box(c.X(3.45),c.X(4.15),c.Z(1.0),c.Z(2.5),.12,.02),.5)
def mkcj(K,Q):
    shape(K,[(0,1.40,1.40,0),(.25,1.56,1.24,.18,2,2),(.9,1.76,1.02,.40,2.1,2.2),(1.9,1.98,.88,.62,2.2,2.3),(2.6,2.38,.84,.74,2.2,2.3),(3.3,2.64,.82,.80,2.1,2.2),(4.2,2.70,.80,.82,2,2.1),(10.2,2.70,.82,.82,2,2.1),(12,2.66,1.18,.62,2,2.1),(14.0,2.56,1.80,.30,2,2),(15.3,2.44,2.16,.05,2,2)],[(0,6.55,9.35,.92,.14),(.7,6.70,9.32,.94,.14),(7.74,8.52,9.62,1.45,.11)],[(0,14.25,15.75,4.58,.10),(.1,14.25,15.75,4.58,.10),(3.2,15.30,16.26,4.58,.09)],[(2.4,10.9,14.5,.03),(2.9,12.2,14.75,.09),(4.58,14.35,15.80,.10)]);jetpod(K,9.75,1.42,2.32,.50,3.1,(10.3,12.0,.62,2.20));gear(K,9.0,1.95,.27,1.0,lr=.055);gear(K,2.55,0,.21,.9,lr=.045)
R['cj4']=dict(make=mkcj,project=1,cull=0,own=('#fbfbf9','#27496d'),kind='j',paint=pcj,engines=[(9.75,y,2.32,.50,3.1) for y in(-1.42,1.42)],parts=lambda c:jparts(c,1.22,1.5,4.4,9.2,3,(3.38,4.9),(1.02,2.42),down=0,out=.9,yg=.7,m='b'))
def plear(c):
    c.b(line(c,[(0,.42),(.3,.42),(.7,.46),(1,.62)],[(0,.02),(.2,.10),(.6,.11),(1,.06)]));pin(c,[(0,.28),(.3,.30),(.7,.35),(1,.52)],.035);fintop(c,.55,.5);pan(c,[(1.98,1.74),(2.62,2.16),(3.02,2.33),(3.28,2.30),(3.50,1.84),(2.6,1.70)]);c.a(c.fus*c.edge(.02-abs(c.x-c.X(2.82)-(c.z-c.Z(2.0))*.05),.006)*(c.z>c.Z(1.7))*(c.z<c.Z(2.3)));round_win(c,(4.65,),1.95,.52,.42);round_win(c,(5.5,6.2,6.9),1.95,.34,.38);c.b(c.eng*c.edge(c.X(9.2)-c.x,.01)*0);c.shade(c.fus*(c.ny<-.3)*c.box(c.X(3.66),c.X(4.28),c.Z(.92),c.Z(2.26),.1,.018),.5)
def mklear(K,Q):
    shape(K,[(0,1.22,1.22,0),(.3,1.35,1.08,.16,2,2),(1.0,1.52,.92,.36,2.1,2.1),(1.9,1.73,.82,.56,2.2,2.2),(2.6,2.12,.78,.69,2.2,2.2),(3.3,2.35,.76,.77,2.1,2.1),(4.2,2.40,.75,.80,2,2.1),(8.6,2.40,.76,.80,2,2.1),(10.3,2.34,1.02,.62,2,2),(12.2,2.22,1.50,.28,2,2),(13.5,2.10,1.82,.05,2,2)],[(0,5.70,8.55,.86,.10),(.6,5.78,8.52,.87,.10),(5.62,6.78,8.10,1.12,.09)],[(0,12.55,14.0,3.66,.09),(.1,12.55,14.0,3.66,.09),(2.24,13.85,14.72,3.66,.08)],[(2.05,9.6,12.7,.03),(2.45,10.7,12.9,.08),(3.66,12.55,14.05,.09)],wtip=0)
    for s in(-1,1):K.lathe([(0,0),(.05,.07),(.25,.16),(.7,.25),(1.4,.28),(2.6,.27),(3.5,.17),(4.1,.05),(4.2,.0)],(5.35,s*5.80,1.13),'white',role='wing',sm=3);K.OUT[-1].data.materials.clear();K.blade([((8.75,s*6.02,1.13),(.55,0,0),(0,0,.02)),((8.95,s*6.32,1.13),(.35,0,0),(0,0,.015))],'b',role='trim')
    jetpod(K,8.45,1.36,2.02,.47,2.75,(8.9,10.5,.60,1.95));gear(K,7.6,1.28,.23,.9,lr=.05,twin=.11);gear(K,2.75,0,.20,.85,lr=.045)
R['learjet']=dict(make=mklear,project=1,cull=0,own=('#fbfaf6','#8f1d21'),kind='j',paint=plear,tip=dict(x=7.05-7.36,y=5.98,z=1.25,c=1.25),engines=[(8.45,y,2.02,.47,2.75) for y in(-1.36,1.36)],parts=lambda c:jparts(c,1.22,1.1,4.2,8.0,3,(3.56,5.0),(.98,2.2),down=0,out=.9,yg=.7,m='b'))
def pg650(c):
    under(c,[(0,.42),(.12,.34),(.5,.30),(.8,.36),(1,.62)]);pin(c,[(0,.49),(.12,.40),(.5,.36),(.8,.42),(1,.68)],.018);c.b((c.fin|(c.fus&(c.x>c.X(20))))*c.edge((c.x-c.X(24.3))-(c.z-c.Z(4.4))*.72,.03));c.a(c.fin*c.edge(.12-abs((c.x-c.X(24.9))-(c.z-c.Z(4.4))*.72),.02))
    pan(c,[(3.05,3.10),(4.05,3.72),(4.75,4.0),(5.0,3.72),(5.15,3.22),(4.1,3.0)]);c.a(c.fus*c.edge(.03-abs(c.x-c.X(4.35)-(c.z-c.Z(3.4))*.1),.008)*(c.z>c.Z(3.0))*(c.z<c.Z(3.95)));round_win(c,(8.0,9.35,10.7,12.05,13.4,14.75,16.1,17.45),3.12,.70,.52);c.shade(c.fus*(c.ny<-.3)*c.box(c.X(5.5),c.X(6.5),c.Z(1.5),c.Z(3.75),.15,.035),.5)
def mkg(K,Q):
    shape(K,[(0,2.15,2.15,0),(.35,2.42,1.88,.26,2,2),(1.4,2.78,1.52,.66,2,2.1),(2.9,3.10,1.28,1.02,2.1,2.1),(4.0,3.70,1.18,1.20,2.1,2.1),(5.1,4.10,1.12,1.31,2,2),(6.5,4.20,1.08,1.35,2,2),(19.0,4.20,1.10,1.35,2,2),(22.0,4.14,1.70,1.10,2,2),(25.5,3.95,2.70,.52,2,2),(28.2,3.72,3.28,.07,2,2)],[(0,10.6,17.0,1.42,.11),(1.15,11.1,16.9,1.46,.11),(5.4,14.1,17.7,1.78,.105),(14.4,19.3,20.9,2.45,.09)],[(0,25.5,28.7,7.55,.09),(.2,25.5,28.7,7.55,.09),(5.35,28.9,30.41,7.55,.08)],[(3.75,19.4,26.6,.02),(4.35,21.8,27.0,.08),(7.55,25.7,28.8,.095)],wtip=0)
    for s in(-1,1):K.blade([((19.3,s*14.4,2.45),(1.6,0,0),(0,0,.07)),((19.62,s*14.75,2.60),(1.42,0,0),(0,-s*.06,.05)),((20.9,s*15.18,4.05),(.75,0,0),(0,-s*.035,.0))],'white',role='wing');K.OUT[-1].data.materials.clear()
    jetpod(K,19.4,2.42,3.42,.86,5.4,(20.4,23.3,1.0,3.35));gear(K,15.9,2.10,.44,1.5,lr=.10,twin=.24);gear(K,4.0,0,.27,1.35,lr=.075,twin=.15)
R['g650']=dict(make=mkg,project=1,cull=0,own=('#fbfbf9','#1c2f4a'),kind='j',paint=pg650,engines=[(19.4,y,3.42,.86,5.4) for y in(-2.42,2.42)],parts=lambda c:jparts(c,1.2,2.2,7.0,18.5,5,(7.0,9.2),(1.5,3.75),down=0,out=.9,yg=1.2,m='b'))
from src import D
