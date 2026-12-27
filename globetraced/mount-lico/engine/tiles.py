import sys,math,os,subprocess
from PIL import Image
LAT,LON=-15.79083,37.36278
G='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'
SRC={'bm':lambda z,x,y:f'{G}BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
'viirs':lambda z,x,y:f'{G}VIIRS_SNPP_CorrectedReflectance_TrueColor/default/2024-06-14/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
'eox':lambda z,x,y:f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'}
def txy(z): n=2**z; r=math.radians(LAT); return (LON+180)/360*n,(1-math.asinh(math.tan(r))/math.pi)/2*n
# name,src,zoom,tiles across (None=global)
J={'g':('bm',5,None),'cloud':('viirs',4,None),'r8':('bm',8,20),'e10':('eox',10,16),'e12':('eox',12,16)}
def rng(z,n):
    if n is None: return 0,0,2**z
    x,y=txy(z); return round(x-n/2),round(y-n/2),n
if sys.argv[1]=='list':
    for k,(s,z,n) in J.items():
        x0,y0,n=rng(z,n)
        for j in range(n):
            for i in range(n):
                f=f'tiles/{k}_{i}_{j}.jpg'
                if not os.path.exists(f): print(SRC[s](z,x0+i,y0+j),f)
else:
    import json; meta={}
    for k,(s,z,n) in J.items():
        x0,y0,n=rng(z,n); o=Image.new('RGB',(n*256,n*256)); miss=0
        for j in range(n):
            for i in range(n):
                try: o.paste(Image.open(f'tiles/{k}_{i}_{j}.jpg').convert('RGB'),(i*256,j*256))
                except Exception: miss+=1
        o.save(f'data/{k}.png',compress_level=1); N=2**z; meta[k]=[x0/N,y0/N,n/N]; print(k,o.size,'missing',miss)
    json.dump(meta,open('data/meta.json','w'))
