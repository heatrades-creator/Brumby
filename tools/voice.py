"""Records everything said on the radio:  python tools/voice.py MODELS WORK

Reads the words from radio.js and writes radio.bin (all the sound, one clip after another) and radio.json (where each clip starts).
A line that hasn't changed keeps the recording it has. Add --all to record everything again.

The voices are made by a computer, from two free models. No real person was recorded for this app.
  Dot              MeloTTS, English (Australian), by MyShell.ai. MIT licence
  Brumby and ZTQ   VITS, by Jaehyeon Kim (MIT licence), trained on the VCTK corpus (free to use with credit). Speakers p374 and
                   p326, both Australian

Check the licence before swapping a voice. Piper's voices sound good too, but most were tuned from recordings that are only for research.

It speaks each line, has a speech recogniser write down what it heard, and tries again if that doesn't match. Dot's voice is clearer a phrase
at a time, so hers are joined up after. It makes them sound like an aircraft radio and checks each whole line once more.
The recogniser can't judge how nice it sounds, so have a listen as well.

You'll need ffmpeg, node, and:  pip install numpy scipy onnxruntime sherpa-onnx
MODELS is a folder with these three unpacked in it, from the tts-models and asr-models releases of github.com/k2-fsa/sherpa-onnx:
  vits-melo-tts-en, vits-vctk, sherpa-onnx-whisper-small.en
WORK is any empty folder outside this repository. It keeps each phrase, so a second run is quick."""
import sys,os,re,json,subprocess,hashlib,pathlib
from math import gcd
import numpy as np
from scipy.signal import resample_poly,butter,sosfilt
ROOT=pathlib.Path(__file__).resolve().parent.parent
M,WORK=pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]);WORK.mkdir(parents=True,exist_ok=True);RATE=16000
# how Dot says the words her model doesn't know, or gets wrong. ARPAbet, with the stress
SAID={"g'day":'G AH0 D EY1','wattle':'W AO1 T AH0 L','take-off':'T EY1 K AO0 F','ident':'AY1 D EH0 N T','banksia':'B AE1 NG K S IY0 AH0','foxtrot':'F AA1 K S T R AA0 T','recleared':'R IY0 K L IH1 R D','lima':'L IY1 M AH0','quebec':'K EH0 B EH1 K','emu':'IY1 M Y UW0','to':'T UW1','wind':'W IH1 N D','taxi':'T AE1 K S IY2','vacated':'V AH0 K EY1 T AH0 D'}
MEN={'bru':11,'ztq':28}  # p374 and p326
MENSAY={'recleared':'ɹ ˌ i ː k l ˈ ɪ ɹ d','wattle':'w ˈ ɑ ː t ə l'}
TAKES=[(.35,1.),(.5,.95),(.25,.95),(.6,1.),(.4,.88),(.15,.9),(.5,.85),(.7,.92)]  # how lively, how fast
to16=lambda y,r:resample_poly(y,RATE//gcd(RATE,r),r//gcd(RATE,r)).astype(np.float32)

class Dot:
    def __init__(s):
        import onnxruntime as ort
        o=ort.SessionOptions();o.intra_op_num_threads=1;o.log_severity_level=3;d=M/'vits-melo-tts-en'
        s.net=ort.InferenceSession(str(d/'model.onnx'),o);s.lex={};s.tok={}
        for l in (d/'tokens.txt').read_text('utf8').split('\n'):
            if ' ' in l: a,b=l.rsplit(' ',1);s.tok[a]=int(b)
        for l in (d/'lexicon.txt').read_text('utf8').split('\n'):
            p=l.split();k=(len(p)-1)//2
            if p: s.lex.setdefault(p[0],(p[1:1+k],[int(t) for t in p[1+k:]]))
        for w,ph in SAID.items():
            q=[re.match(r'([A-Z]+)(\d?)$',x) for x in ph.split()];s.lex[w]=([x[1].lower() for x in q],[7+(int(x[2])+1 if x[2] else 0) for x in q])
    def __call__(s,text,noise,speed):
        ph,tone=['_'],[7]
        for w in re.findall(r"[a-z'-]+",text.lower()): # the model learnt V, but its own word list says v, which comes out as mush
            a,t=s.lex[w];ph+=['V' if q=='v' else q for q in a];tone+=t
        ph+=['.','_'];tone+=[7,7];P=[0]*(2*len(ph)+1);T=[0]*len(P);P[1::2]=[s.tok[x] for x in ph];T[1::2]=tone;a=lambda x,t:np.array(x,t)
        f={'x':a([P],np.int64),'x_lengths':a([len(P)],np.int64),'tones':a([T],np.int64),'sid':a([3],np.int64),'noise_scale':a([noise],np.float32),'length_scale':a([1/speed],np.float32),'noise_scale_w':a([.6],np.float32)}
        return to16(s.net.run(None,{i.name:f[i.name] for i in s.net.get_inputs()})[0].ravel(),44100)
class Bloke:
    def __init__(s):
        import sherpa_onnx as o
        d=M/'vits-vctk';lex=WORK/f'lexicon-{os.getpid()}.txt';lex.write_text('\n'.join(f'{w} {p}' for w,p in MENSAY.items())+'\n'+'\n'.join(l for l in (d/'lexicon.txt').read_text('utf8').split('\n') if l.split(' ',1)[0] not in MENSAY),'utf8')
        s.v=o.OfflineTts(o.OfflineTtsConfig(model=o.OfflineTtsModelConfig(vits=o.OfflineTtsVitsModelConfig(model=str(d/'vits-vctk.onnx'),lexicon=str(lex),tokens=str(d/'tokens.txt'),noise_scale=.5,noise_scale_w=.6),num_threads=1)));lex.unlink()
    def __call__(s,text,noise,speed,who): a=s.v.generate(text+'.',sid=MEN[who],speed=speed);return to16(np.array(a.samples,np.float32),a.sample_rate)
class Ear:
    def __init__(s):
        import sherpa_onnx
        w=str(M/'sherpa-onnx-whisper-small.en/small.en-');s.r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=w+'encoder.int8.onnx',decoder=w+'decoder.int8.onnx',tokens=w+'tokens.txt',language='en',num_threads=1)
    def __call__(s,y):
        z=np.zeros(RATE//4,np.float32);t=s.r.create_stream();t.set_option('max_tokens_per_second','16');t.accept_waveform(RATE,np.concatenate([z,y,z]));s.r.decode_stream(t);return t.result.text.strip()
# the app's own way of comparing what was said with what was heard: 1 is a perfect match
SCORE="const R=require(process.argv[1]);require('readline').createInterface({input:process.stdin}).on('line',l=>{const[a,b]=JSON.parse(l);let best=0;for(const two of[0,1]){const x=R.boil(a,0),y=R.boil(b,two);let p=[...Array(y.length+1).keys()];for(let i=1;i<=x.length;i++){const q=[i];for(let j=1;j<=y.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(R.near(x[i-1],y[j-1])?0:1));p=q}best=Math.max(best,1-p[y.length]/Math.max(1,x.length))}console.log(best)})"
class Judge:
    def __init__(s): s.p=subprocess.Popen(['node','-e',SCORE,str(ROOT/'radio.js')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def __call__(s,a,b): s.p.stdin.write(json.dumps([a,b])+'\n');s.p.stdin.flush();return float(s.p.stdout.readline())

def trim(y):
    e=np.convolve(np.abs(y),np.ones(160)/160,'same');k=np.where(e>e.max()*.015)[0];y=y[max(0,k[0]-700):k[-1]+480].copy();n=80;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n)
    return y/np.sqrt(np.mean(y[np.abs(y)>.01]**2))*.16
def path(who,p): return WORK/(hashlib.sha1(f'{who}|{p.lower()}|{[SAID.get(w) for w in p.lower().split()] if who=="dot" else MEN[who]}'.encode()).hexdigest()[:16]+'.npz')
pieces=lambda who,say: [m for m in re.findall(r'([^,.?!]+)([,.?!]*)\s*',say) if m[0].strip()] if who=='dot' else [(say.rstrip('.'),'.')]
T={}
def phrase(job):
    who,p=job;f=path(who,p)
    if f.exists(): d=np.load(f);return who,p,float(d['s']),str(d['h'])
    if not T: T.update(dot=Dot(),bloke=Bloke(),ear=Ear(),judge=Judge())
    best=None
    for k,(noise,speed) in enumerate(TAKES):
        y=trim(T['dot'](p,noise,speed) if who=='dot' else T['bloke'](p,noise,speed*.9,who));h=T['ear'](back(mp3(radio(y,k))));s=T['judge'](p,h) # judged through the radio, because that's how it'll be heard
        if best is None or s>best[0]: best=(s,h,y)
        if s>=1: break
    np.savez(f,y=best[2],s=best[0],h=best[1]);return who,p,best[0],best[1]
def radio(y,seed):
    r=np.random.default_rng(seed);n=int(RATE*.09);tail=int(RATE*.13);y=np.concatenate([np.zeros(n),y,np.zeros(n+tail)])
    y=np.tanh(y*1.3)*.87;hiss=r.normal(0,1,len(y));env=np.full(len(y),.006);env[:200]=.10;env[-tail:]=np.linspace(.13,.02,tail);y=y+hiss*env
    y=sosfilt(butter(4,[250,3400],'band',fs=RATE,output='sos'),y);return (y/np.abs(y).max()*.82).astype(np.float32)
def mp3(y): return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(RATE),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','16k','-write_xing','0','-id3v2_version','0','-map_metadata','-1','-f','mp3','-'],input=y.tobytes(),stdout=subprocess.PIPE,check=True).stdout
def back(b): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ar',str(RATE),'-ac','1','-'],input=b,stdout=subprocess.PIPE,check=True).stdout,np.float32)
def line(job):
    k,who,text,say=job;bits=[]
    for p,stop in pieces(who,say): bits+=[np.load(path(who,p.strip()))['y'],np.zeros(int(RATE*(.13 if ',' in stop else .34)),np.float32)]
    b=mp3(radio(np.concatenate(bits[:-1]),int(k,16)))
    if not T.get('ear'): T.update(ear=Ear(),judge=Judge())
    h=T['ear'](back(b));return k,b,T['judge'](say,h),h

if __name__=='__main__':
    from multiprocessing import get_context
    L=json.loads(subprocess.run(['node','-e',"const R=require(process.argv[1]);console.log(JSON.stringify(R.lines().map(([w,t])=>[R.key(w,t),w,t,R.spoken(t)])))",str(ROOT/'radio.js')],stdout=subprocess.PIPE,check=True).stdout)
    J,B=ROOT/'radio.json',ROOT/'radio.bin';old=json.loads(J.read_text()) if J.exists() and '--all' not in sys.argv else {};was=B.read_bytes() if old else b''
    clip={k:was[o:o+n] for k,(o,n) in old.items()};todo=[l for l in L if l[0] not in clip]
    ph=list(dict.fromkeys((w,p.strip()) for _,w,_,s in todo for p,_ in pieces(w,s)));print(f'{len(L)} lines, {len(todo)} to record, from {len(ph)} phrases',flush=True)
    odd=[]
    with get_context('spawn').Pool(min(4,os.cpu_count())) as pool:
        for i,(w,p,s,h) in enumerate(pool.imap_unordered(phrase,ph)):
            if s<1: print(f'  {s:.2f} {w}: "{p}" was heard as "{h}"',flush=True)
            if i%50==49: print(f'{i+1} phrases done',flush=True)
        for k,b,s,h in pool.imap_unordered(line,todo):
            clip[k]=b
            if s<.85: odd.append(f'  {s:.2f} "{next(l[2] for l in L if l[0]==k)}" was heard as "{h}"')
    out,at={},0
    with open(B,'wb') as f:
        for k,*_ in L: f.write(clip[k]);out[k]=[at,len(clip[k])];at+=len(clip[k])
    J.write_text(json.dumps(out,separators=(',',':')));print(f'radio.bin is {at/1e6:.1f} MB. {len(odd)} lines are worth a listen:\n'+'\n'.join(odd))
