"""Fetches the free models the planes start from into get/. python get.py [FOLDER ...], or everything in files.txt.
   They're all other people's work. LICENSES.txt, one folder up, says whose and on what terms."""
import sys,os,time,subprocess,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__))+'/';G=HERE+'get/'
# FGAddon as it was on the day. The Cessna 172 is in FlightGear's main data instead
WHERE=lambda p:'fgdata/ci/next/tree/Aircraft/' if p.startswith('c172p/') else 'fgaddon/22023/tree/trunk/Aircraft/'
def get(p):
    f=G+p
    if os.path.exists(f):return
    os.makedirs(os.path.dirname(f),exist_ok=True);u='https://sourceforge.net/p/flightgear/'+WHERE(p)+urllib.parse.quote(p)+'?format=raw'
    for i in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'PlaneModels/1.0'}),timeout=60).read();open(f,'wb').write(d);print(p,len(d));return
        except Exception as e:why=e;time.sleep(3)
    print('DIDN\'T COME',p,why)
if __name__=='__main__':
    l=[p for p in open(HERE+'files.txt').read().split('\n') if p and(not sys.argv[1:] or p.split('/')[0] in sys.argv[1:])]
    with ThreadPoolExecutor(4) as x:list(x.map(get,l))
    # the airliners' shapes
    r=G+'fr24-3d-models'
    if not os.path.exists(r):subprocess.run(['git','clone','-q','https://github.com/Flightradar24/fr24-3d-models',r],check=True);subprocess.run(['git','-C',r,'checkout','-q','dd53267690c6a4ecbb290a3acf0284333a5d68a9'],check=True)
