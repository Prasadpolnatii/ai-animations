# colour-match the layers, extract real clouds, burn border/glow distance fields, write raw arrays for the renderer
import numpy as np,json,cv2,shapefile,zipfile,io,urllib.request,os,math
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
M=json.load(open('data/meta.json')); os.makedirs('raw',exist_ok=True)
rd=lambda k:cv2.imread(f'data/{k}.png')[...,::-1]
lin=lambda a:(a.astype('f4')/255)**2.2
sv=lambda n,a:(cv2.imwrite(f'raw/{n}.check.jpg',cv2.resize(a,(700,700),interpolation=cv2.INTER_AREA)[...,::-1]),a.astype('u1').tofile(f'raw/{n}.rgb'))
def match(a,target_mean,gain_lo=.5,gain_hi=3.0,sat=1.0):
    l=lin(a); m=np.median(l.reshape(-1,3)[::97],0); g=np.clip(target_mean/np.maximum(m,1e-4),gain_lo,gain_hi); l=l*g
    y=l@np.array([.2126,.7152,.0722],'f4'); l=y[...,None]+(l-y[...,None])*sat
    return (np.clip(l,0,1)**(1/2.2)*255+.5).astype('u1')
g=rd('g');r=rd('r8')
def ocean(a):
    l=a.astype('f4'); w=np.clip((l[...,2]-np.maximum(l[...,0],l[...,1])-6)/12,0,1)*np.clip((60-l[...,1])/30,0,1)
    deep=np.array([6,26,58],'f4'); return np.clip(l*(1-w[...,None])+(deep+l*.5)*w[...,None],0,255).astype('u1')
g=ocean(g);r=ocean(r)
c=r[2000:3120,2000:3120]; tgt=np.median(lin(c).reshape(-1,3),0); tgt=tgt*np.array([.95,1.20,1.15]); print('target',tgt)
sv('g',g);sv('r8',r)
e10=rd('e10');e12=rd('e12')
sv('e10',match(e10,tgt,sat=.85));sv('e12',match(e12,tgt,sat=.85))
n1=rd('s_near')
# the photo has a deep blue shadow at the foot of the south wall: fill it with the scrub colour around it
q=n1[904:1144,904:1144].astype('f4'); yy,xx=np.mgrid[0:240,0:240]; bl=((q[...,2]>q[...,1]*.92)&(q.sum(2)<330)&(np.hypot(xx-125,yy-126)<105)).astype('u1'); bl=cv2.dilate(bl,np.ones((5,5)))
ref=q[(bl==0)&(np.hypot(xx-125,yy-126)>75)&(q[...,1]>q[...,0]*.95)]; pick=np.random.default_rng(1).integers(0,len(ref),(240,240)); fl=cv2.GaussianBlur(ref[pick],(0,0),1.6); m=cv2.GaussianBlur(bl.astype('f4'),(0,0),1.5)[...,None]
n0=n1.copy(); n1[904:1144,904:1144]=(q*(1-m)+fl*m).astype('u1')
sv('near',match(n1,tgt*1.0,sat=.80))
# clouds: bright and colourless pixels of a real NASA daily picture, minus desert and ice
v=rd('cloud').astype('f4')/255; mn=v.min(2);mx=v.max(2); a=np.clip((mn-.30)/.5,0,1)*np.clip(1-(mx-mn)/.22,0,1)
gb=cv2.resize(g,(4096,4096),interpolation=cv2.INTER_AREA).astype('f4')/255; a*=np.clip(1-(gb.min(2)-.45)/.2,0,1); a[2700:]=0
a[2660:3360]=a[1960:2660][::-1]; a*=np.clip((3300-np.arange(4096))/400,0,1)[:,None]; a=cv2.GaussianBlur(a,(0,0),1.3); (a*255).astype('u1').tofile('raw/cloud.a'); cv2.imwrite('raw/cloud.check.jpg',cv2.resize((a*255).astype('u1'),(700,700)))
# Mozambique outline -> distance field in the r8 window (mercator)
if not os.path.exists('ne.zip'): open('ne.zip','wb').write(urllib.request.urlopen('https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_0_countries.zip').read())
z=zipfile.ZipFile('ne.zip'); f=lambda e:io.BytesIO(z.read('ne_10m_admin_0_countries.'+e)); sh=shapefile.Reader(shp=f('shp'),dbf=f('dbf'),shx=f('shx'))
x0,y0,w=M['r8']; N=2560
def px(lon,lat): return (((lon+180)/360-x0)/w*N,((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2-y0)/w*N)
S=3; fill=np.zeros((N*S,N*S),'u1')
for s in sh.iterShapeRecords():
    if s.record['ADM0_A3']=='MOZ':
        p=list(s.shape.parts)+[len(s.shape.points)]
        for i in range(len(p)-1): cv2.fillPoly(fill,[(np.array([px(*q) for q in s.shape.points[p[i]:p[i+1]]],'f4')*S).round().astype('i4')],255)
d=cv2.distanceTransform(fill,cv2.DIST_L2,5)-cv2.distanceTransform(255-fill,cv2.DIST_L2,5); d=cv2.resize(cv2.GaussianBlur(d,(0,0),2.5),(N,N),interpolation=cv2.INTER_AREA)/S; d.astype('f4').tofile('raw/moz.f'); print('moz px',(fill>0).sum())
# forest rim: largest dark-green blob near the centre of the 10 m photo -> distance field
l=n0[904:1144,904:1144].astype('f4'); dark=((l.sum(2)<95)&(l[...,1]>=l[...,2]*.9)).astype('u1'); dark=cv2.morphologyEx(dark,cv2.MORPH_OPEN,np.ones((3,3)));
k,lab,st,ce=cv2.connectedComponentsWithStats(dark); print([(i,st[i][:],ce[i].round()) for i in range(1,k) if st[i][4]>800])
for n in('d_near','d_wide'): np.load(f'data/{n}.npy').astype('f4').tofile(f'raw/{n}.f')
Image.fromarray(cv2.resize(n1[904:1144,904:1144],(960,960),interpolation=cv2.INTER_CUBIC)).save('lico_zoom.png'); cv2.imwrite('dark.png',dark*255)
